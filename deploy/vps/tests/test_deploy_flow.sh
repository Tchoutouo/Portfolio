#!/usr/bin/env bash
# Tests de bout en bout de deploy.sh, sans Docker, sans réseau et sans /opt/portfolio :
#  - le vrai deploy.sh tourne dans un bac à sable (ROOT = dossier parent de son bin/) ;
#  - Git est réel : un dépôt local sert d'« origin » (branches main et autre) ;
#  - `docker` est remplacé par un faux binaire qui garde son état dans des fichiers.
# Chaque commit du dépôt de test contient un fichier BEHAVIOR qui dicte au faux Docker
# le comportement de sa version : ok | unhealthy (santé Docker en échec) |
# brokenpage (une page répond 500) | buildfail (construction impossible).
# Usage : bash deploy/vps/tests/test_deploy_flow.sh
#         DEPLOY_SRC=<dossier contenant deploy.sh et lib.sh> pour tester une variante.

set -u
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SRC="${DEPLOY_SRC:-$(cd "$HERE/.." && pwd)}"
PASS=0
FAIL=0

ok() { PASS=$((PASS + 1)); }
ko() { FAIL=$((FAIL + 1)); printf 'ÉCHEC : %s\n' "$*"; }
expect_eq() { if [[ "$1" == "$2" ]]; then ok; else ko "$3 — attendu «$2», obtenu «$1»"; fi; }
expect_in() { if grep -qF -- "$2" "$1" 2>/dev/null; then ok; else ko "$3 — «$2» absent"; fi; }
expect_not_in() { if grep -qF -- "$2" "$1" 2>/dev/null; then ko "$3 — «$2» présent"; else ok; fi; }

T=$(mktemp -d)
trap 'wait 2>/dev/null; rm -rf "$T"' EXIT
ROOT="$T/root"
STATE="$T/state"
mkdir -p "$ROOT/bin" "$ROOT/releases" "$ROOT/prod" "$STATE" "$T/stubs"
touch "$ROOT/prod/web.env"
install -m 755 "$SRC/deploy.sh" "$ROOT/bin/deploy.sh"
install -m 644 "$SRC/lib.sh" "$ROOT/bin/lib.sh"
: >"$STATE/images"
: >"$STATE/calls"

# --- Faux Docker (état : $DOCKER_STUB_STATE ; code des releases : $DOCKER_STUB_RELEASES)
cat >"$T/stubs/docker" <<'STUB'
#!/usr/bin/env bash
S=$DOCKER_STUB_STATE
printf '%s\n' "$*" >>"$S/calls"
behavior() { cat "$DOCKER_STUB_RELEASES/$1/BEHAVIOR" 2>/dev/null || echo ok; }
running() { cat "$S/running" 2>/dev/null; }
case "$1" in
  image)
    case "$2" in
      inspect) grep -qxF "$3" "$S/images" ;;
      ls) cat "$S/images" ;;
      rm)
        if [[ "${3##*:}" == "$(running)" ]]; then echo "image utilisée" >&2; exit 1; fi
        grep -vxF "$3" "$S/images" >"$S/images.new"
        mv "$S/images.new" "$S/images" ;;
      prune) ;;
    esac ;;
  builder) ;;
  compose)
    shift
    while [[ $# -gt 0 ]]; do
      case "$1" in -p) shift 2 ;; -f) shift 2 ;; *) break ;; esac
    done
    case "$1" in
      build)
        sleep "${DOCKER_STUB_SLOW_BUILD:-0}"
        if [[ "$(behavior "$IMAGE_TAG")" == buildfail ]]; then echo "erreur de build simulée" >&2; exit 1; fi
        echo "portfolio-web:$IMAGE_TAG" >>"$S/images" ;;
      up)
        sleep "${DOCKER_STUB_SLOW_UP:-0}"
        echo "$IMAGE_TAG" >"$S/running" ;;
    esac ;;
  inspect)
    tag=$(running) || exit 1
    if [[ "$(behavior "$tag")" == unhealthy ]]; then echo unhealthy; else echo healthy; fi ;;
  exec)
    tag=$(running) || exit 1
    if [[ "$(behavior "$tag")" == brokenpage ]]; then echo "500 200"; else echo "200 200"; fi ;;
  *) echo "faux docker : commande non prévue : $*" >&2; exit 1 ;;
esac
STUB
chmod 755 "$T/stubs/docker"
export DOCKER_STUB_STATE="$STATE" DOCKER_STUB_RELEASES="$ROOT/releases"
export PATH="$T/stubs:$PATH"

# --- Dépôt Git de test : main (v1 à v5, v7) et autre (v6, hors de main)
W="$T/work"
g() { git -C "$W" -c user.name=test -c user.email=test@example.invalid "$@"; }
git init -q -b main "$W"
mkcommit() {   # mkcommit <comportement> <libellé> → affiche le sha du commit créé
  mkdir -p "$W/deploy"
  printf 'services: {}\n# %s\n' "$2" >"$W/deploy/compose.yml"
  printf '%s\n' "$1" >"$W/BEHAVIOR"
  g add -A && g commit -q -m "$2" && g rev-parse HEAD
}
C1=$(mkcommit ok v1)
C2=$(mkcommit ok v2)
C3=$(mkcommit unhealthy v3)
C4=$(mkcommit brokenpage v4)
C5=$(mkcommit buildfail v5)
C7=$(mkcommit ok v7)
g checkout -q -b autre "$C1"
C6=$(mkcommit ok v6)
git clone -q --bare "$W" "$T/origin.git"
git clone -q --bare "$T/origin.git" "$ROOT/src.git"
tag_of() { git -C "$W" rev-parse "$1^{tree}" | cut -c1-12; }
T1=$(tag_of "$C1"); T2=$(tag_of "$C2"); T6=$(tag_of "$C6"); T7=$(tag_of "$C7")

RUN=0
deploy() {   # deploy <sha> → sortie dans $OUT, code de sortie dans $RC
  RUN=$((RUN + 1))
  OUT="$T/out-$RUN"
  : >"$STATE/calls"
  env -u SSH_ORIGINAL_COMMAND timeout 60 "$ROOT/bin/deploy.sh" "$1" >"$OUT" 2>&1
  RC=$?
}
current() { cat "$ROOT/prod/current" 2>/dev/null; }
previous() { cat "$ROOT/prod/previous" 2>/dev/null; }
running() { cat "$STATE/running" 2>/dev/null; }
# Journal le plus récent d'un commit : un même commit peut en avoir plusieurs (un refus, puis un
# déploiement), et find les rend dans l'ordre du répertoire, qui est arbitraire.
logfile_of() {
  find "$ROOT/logs" -name "deploy-*-${1:0:7}-*.log" -printf '%T@ %p\n' 2>/dev/null | sort -n | tail -1 | cut -d' ' -f2-
}

# 1. Premier déploiement : construction, mise en ligne, santé, nettoyage
deploy "$C1"
expect_eq "$RC" 0 "1er déploiement : code"
expect_eq "$(current)" "$T1" "1er déploiement : current"
expect_eq "$(previous)" "" "1er déploiement : pas de previous"
expect_eq "$(running)" "$T1" "1er déploiement : version en service"
expect_in "$STATE/calls" "$T1/deploy/compose.yml build" "1er déploiement : construction"
expect_in "$STATE/calls" "builder prune -f --filter until=168h" "1er déploiement : purge du cache de build"
expect_in "$OUT" "déployé : $T1" "1er déploiement : journal suivi par l'appelant"
expect_in "$(logfile_of "$C1")" "déployé : $T1" "1er déploiement : journal sur disque"

# 2. Nouvelle version : rotation current → previous
deploy "$C2"
expect_eq "$RC" 0 "nouvelle version : code"
expect_eq "$(current)" "$T2" "nouvelle version : current"
expect_eq "$(previous)" "$T1" "nouvelle version : previous"

# 3. Même version redéployée : succès, sans reconstruction ni rotation
deploy "$C2"
expect_eq "$RC" 0 "même version : code"
expect_not_in "$STATE/calls" " build" "même version : pas de reconstruction"
expect_eq "$(previous)" "$T1" "même version : previous conservé"

# 4. Version en mauvaise santé : échec immédiat et retour arrière automatique
deploy "$C3"
expect_eq "$RC" 5 "santé KO : code"
expect_in "$OUT" "santé KO — conteneur : unhealthy" "santé KO : diagnostic"
expect_in "$OUT" "RETOUR ARRIÈRE vers $T2 (ok)" "santé KO : retour arrière"
expect_eq "$(running)" "$T2" "santé KO : ancienne version en service"
expect_eq "$(current)" "$T2" "santé KO : current inchangé"

# 5. Une page en erreur alors que le conteneur se dit sain : échec et retour arrière
deploy "$C4"
expect_eq "$RC" 5 "page en erreur : code"
expect_in "$OUT" "HTTP 500 200" "page en erreur : diagnostic"
expect_in "$OUT" "RETOUR ARRIÈRE vers $T2 (ok)" "page en erreur : retour arrière"
expect_eq "$(running)" "$T2" "page en erreur : ancienne version en service"

# 6. Construction impossible : la version en place n'est pas touchée
deploy "$C5"
expect_eq "$RC" 4 "build cassé : code"
expect_not_in "$STATE/calls" " up -d" "build cassé : aucune mise en ligne"
expect_eq "$(running)" "$T2" "build cassé : version en service"
expect_eq "$(current)" "$T2" "build cassé : current"

# 7. Commit absent de main : refusé avant tout
deploy "$C6"
expect_eq "$RC" 3 "hors de main : code"
if [[ -e "$ROOT/releases/$T6" ]]; then ko "hors de main : release exportée"; else ok; fi
expect_eq "$(running)" "$T2" "hors de main : version en service"

# 8. Fichier d'environnement absent : refusé, rien n'est construit ni lancé
mv "$ROOT/prod/web.env" "$T/web.env"
deploy "$C7"
expect_eq "$RC" 4 "sans web.env : code"
expect_in "$OUT" "web.env manquant" "sans web.env : diagnostic"
expect_not_in "$STATE/calls" " build" "sans web.env : aucune construction"
expect_eq "$(running)" "$T2" "sans web.env : version en service"
mv "$T/web.env" "$ROOT/prod/web.env"

# 9. Coupure de la connexion pendant le déploiement : il va quand même au bout
DOCKER_STUB_SLOW_BUILD=3 env -u SSH_ORIGINAL_COMMAND "$ROOT/bin/deploy.sh" "$C7" >"$T/out-hup" 2>&1 &
fg=$!
sleep 1
kill -HUP "$fg" 2>/dev/null
wait "$fg" 2>/dev/null
for _ in $(seq 1 40); do
  grep -qF "déployé : $T7" "$(logfile_of "$C7")" 2>/dev/null && break
  sleep 0.5
done
expect_eq "$(current)" "$T7" "coupure SSH : déploiement allé au bout"
expect_eq "$(previous)" "$T2" "coupure SSH : previous"
expect_in "$(logfile_of "$C7")" "déployé : $T7" "coupure SSH : journal complet"

# 10. Nettoyage après un succès : seules les versions current et previous restent
expect_eq "$(sort "$STATE/images" | tr '\n' ' ')" \
  "$(printf '%s\n' "portfolio-web:$T2" "portfolio-web:$T7" | sort | tr '\n' ' ')" \
  "nettoyage : images"
expect_eq "$(find "$ROOT/releases" -mindepth 1 -maxdepth 1 -printf '%f\n' | sort | tr '\n' ' ')" \
  "$(printf '%s\n' "$T2" "$T7" | sort | tr '\n' ' ')" \
  "nettoyage : releases"

# 11. Deux déploiements simultanés : le verrou les enchaîne, les deux réussissent
DOCKER_STUB_SLOW_UP=2 env -u SSH_ORIGINAL_COMMAND "$ROOT/bin/deploy.sh" "$C7" >"$T/out-a" 2>&1 &
a=$!
sleep 0.5
DOCKER_STUB_SLOW_UP=2 env -u SSH_ORIGINAL_COMMAND "$ROOT/bin/deploy.sh" "$C7" >"$T/out-b" 2>&1 &
b=$!
wait "$a"; rca=$?
wait "$b"; rcb=$?
expect_eq "$rca $rcb" "0 0" "verrou : codes"
expect_in "$T/out-b" "attente du verrou" "verrou : le second attend"

if (( FAIL > 0 )); then
  printf '%d échec(s) sur %d tests\n' "$FAIL" "$((PASS + FAIL))"
  exit 1
fi
printf 'OK : %d tests\n' "$PASS"
