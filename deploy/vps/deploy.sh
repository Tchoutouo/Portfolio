#!/usr/bin/env bash
# deploy.sh — déploie un commit du portfolio en production sur le VPS (https://yvaltt.com).
#
#   Par GitHub Actions (clé SSH à commande forcée) :
#     ssh root@VPS "deploy <sha de 40 caractères>"
#   À la main, par root :
#     /opt/portfolio/bin/deploy.sh <sha de 40 caractères>
#
# Calqué sur le déploiement de dlmm-agent, avec un seul environnement et une seule image.
# Une fois la requête validée, le déploiement tourne dans sa propre session (setsid) et
# écrit son journal dans <ROOT>/logs/ ; l'appelant ne fait que suivre ce journal. Une
# coupure de la connexion n'interrompt donc pas un déploiement en cours, et l'appelant
# reçoit le code de sortie s'il est toujours là.
#
# Codes de sortie :
#   0 déployé et en bonne santé
#   2 requête refusée
#   3 commit absent de la branche main (ou branche irrécupérable)
#   4 environnement incomplet ou construction impossible (version en place inchangée)
#   5 santé KO après la mise en ligne (retour arrière tenté)
#   6 verrou non obtenu
#
# ROOT = dossier parent de celui du script (/opt/portfolio/bin → /opt/portfolio).
# Ne jamais afficher de secret : pas de `docker compose config`, pas de `env`, pas de `set -x`.
# Copie de référence versionnée : deploy/vps/deploy.sh ; version active : /opt/portfolio/bin/.

set -euo pipefail
umask 022

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SELF="$HERE/$(basename "${BASH_SOURCE[0]}")"
# shellcheck source-path=SCRIPTDIR source=lib.sh
source "$HERE/lib.sh"

ROOT="$(cd "$HERE/.." && pwd)"
REPO="$ROOT/src.git"
ENVDIR="$ROOT/prod"
LOGDIR="$ROOT/logs"
BRANCH=main
CONTAINER=portfolio-web
HEALTH_TIMEOUT=120        # secondes
LOCK_TIMEOUT=1200         # secondes (le job GitHub dispose de 30 min)
LOG_RETENTION_DAYS=30     # journaux de déploiement conservés
BUILD_CACHE_MAX_AGE=168h  # cache de build Docker conservé une semaine (reconstructions rapides)

log() { printf '[deploy %s] %s\n' "$(date -u +%H:%M:%S)" "$*"; }
die() { local code=$1; shift; log "ERREUR : $*"; exit "$code"; }

# --- 1. Requête : la commande SSH forcée prime ; à défaut, les arguments (usage manuel).
#        Refus AVANT tout accès disque.
if [[ -n "${SSH_ORIGINAL_COMMAND+x}" ]]; then
  request=$SSH_ORIGINAL_COMMAND
else
  request="deploy $*"
fi
if ! sha=$(parse_request "$request"); then
  log "requête refusée (attendu : deploy <sha de 40 caractères hexadécimaux>)"
  exit 2
fi

# --- 2. Détachement : le déploiement réel tourne dans sa propre session et écrit dans
#        un journal ; ce processus-ci ne fait que le suivre puis renvoyer son code.
if [[ -z "${PORTFOLIO_DEPLOY_WORKER-}" ]]; then
  mkdir -p "$LOGDIR"
  logfile="$LOGDIR/deploy-$(date -u +%Y%m%dT%H%M%SZ)-${sha:0:7}-$$.log"
  env -u SSH_ORIGINAL_COMMAND PORTFOLIO_DEPLOY_WORKER=1 \
    setsid -w "$SELF" "$sha" </dev/null >"$logfile" 2>&1 &
  worker=$!
  tail -n +1 -f --pid="$worker" "$logfile" 2>/dev/null || true
  status=0
  wait "$worker" || status=$?
  log "journal complet : $logfile"
  exit "$status"
fi

# --- 3. Un seul déploiement à la fois.
exec 9>"$ROOT/deploy.lock"
if ! flock -n 9; then
  log "attente du verrou… (un autre déploiement est en cours)"
  flock -w "$LOCK_TIMEOUT" 9 || die 6 "verrou non obtenu après ${LOCK_TIMEOUT} s"
fi

# --- 4. Le commit doit appartenir à main (frontière de sécurité : vérifiée avant tout le reste).
log "récupération de la branche $BRANCH"
git -C "$REPO" fetch --quiet --prune origin "+refs/heads/$BRANCH:refs/heads/$BRANCH" \
  || die 3 "récupération de la branche $BRANCH impossible"
git -C "$REPO" merge-base --is-ancestor "$sha" "refs/heads/$BRANCH" 2>/dev/null \
  || die 3 "commit $sha absent de la branche $BRANCH"

[[ -f "$ENVDIR/web.env" ]] || die 4 "environnement incomplet : $ENVDIR/web.env manquant"

# --- 5. Release identifiée par le contenu (tree hash) : un même contenu réutilise son image.
tree=$(git -C "$REPO" rev-parse "$sha^{tree}")
tag=$(tag_for_tree "$tree") || die 4 "tree hash inattendu : $tree"
rel="$ROOT/releases/$tag"
if [[ ! -d "$rel" ]]; then
  log "export du code (release $tag)"
  rm -rf "$rel.tmp"
  mkdir -p "$rel.tmp"
  git -C "$REPO" archive "$sha" | tar -x -C "$rel.tmp" || die 4 "export du commit $sha impossible"
  mv "$rel.tmp" "$rel"
fi
[[ -f "$rel/deploy/compose.yml" ]] || die 4 "ce commit ne contient pas deploy/compose.yml"

# --- 6. Compose de la production, pour une release donnée.
compose() {
  local t=$1
  shift
  IMAGE_TAG="$t" ENV_DIR="$ENVDIR" \
    docker compose -p portfolio -f "$ROOT/releases/$t/deploy/compose.yml" "$@"
}

# --- 7. Construction, seulement si l'image de ce contenu n'existe pas encore.
if docker image inspect "portfolio-web:$tag" >/dev/null 2>&1; then
  log "image $tag déjà construite : réutilisation"
else
  log "construction de l'image $tag"
  compose "$tag" build || die 4 "échec de la construction — la version en place n'a pas été touchée"
fi

# --- 8. Bascule.
cur=$(cat "$ENVDIR/current" 2>/dev/null || true)
log "mise en ligne : $tag (commit ${sha:0:7} ; version en place : ${cur:-aucune})"
up_ok=1
compose "$tag" up -d --remove-orphans || up_ok=0

# --- 9. Santé : conteneur « healthy » (GET /api/health, HEALTHCHECK de l'image), puis
#        l'accueil et une adresse anglaise réécrite (/en/projects → /en/projets) en 200,
#        demandées depuis le conteneur sur son nom d'hôte, donc par l'interface réseau comme
#        Caddy : le contrôle ne dépend pas du conteneur Caddy.
page_codes() {
  docker exec "$CONTAINER" node -e '
    const base = "http://" + require("os").hostname() + ":3000";
    Promise.all(["/fr", "/en/projects"].map((p) =>
      fetch(base + p, { redirect: "manual", signal: AbortSignal.timeout(5000) }).then((r) => r.status, () => 0),
    )).then((codes) => console.log(codes.join(" ")));' 2>/dev/null || true
}

wait_healthy() {
  local deadline reason health codes
  deadline=$(( $(date +%s) + HEALTH_TIMEOUT ))
  while :; do
    reason=""
    health=$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{end}}' "$CONTAINER" 2>/dev/null || true)
    case "$(health_verdict "$health")" in
      ok) ;;
      fatal) log "santé KO — conteneur : unhealthy"; return 1 ;;
      *) reason="conteneur : ${health:-absent}" ;;
    esac
    if [[ -z "$reason" ]]; then
      codes=$(page_codes)
      # shellcheck disable=SC2086 # un mot par code HTTP
      case "$(pages_verdict $codes)" in
        ok) ;;
        fatal) log "santé KO — pages /fr et /en/projects : HTTP $codes (200 attendu)"; return 1 ;;
        *) reason="pages : HTTP ${codes:-sans réponse} (200 attendu)" ;;
      esac
    fi
    if [[ -z "$reason" ]]; then
      log "santé OK"
      return 0
    fi
    if (( $(date +%s) >= deadline )); then
      log "santé KO après ${HEALTH_TIMEOUT} s — $reason"
      return 1
    fi
    sleep 2
  done
}

in_list() {
  local needle=$1 k
  shift
  for k in "$@"; do [[ "$k" == "$needle" ]] && return 0; done
  return 1
}

# Garde les releases et images référencées par current/previous, purge le cache de build
# ancien et les vieux journaux.
cleanup() {
  local keep=() f d t img
  for f in "$ENVDIR"/{current,previous}; do
    if [[ -s "$f" ]]; then keep+=("$(<"$f")"); fi
  done
  for d in "$ROOT"/releases/*/; do
    [[ -d "$d" ]] || continue
    t=$(basename "$d")
    if ! in_list "$t" "${keep[@]}"; then
      log "nettoyage : release $t"
      rm -rf "$d"
    fi
  done
  while read -r img; do
    t=${img##*:}
    if ! in_list "$t" "${keep[@]}" && docker image rm "$img" >/dev/null 2>&1; then
      log "nettoyage : image $img"
    fi
  done < <(docker image ls --format '{{.Repository}}:{{.Tag}}' | grep -E '^portfolio-web:' || true)
  docker image prune -f >/dev/null 2>&1 || true
  docker builder prune -f --filter "until=$BUILD_CACHE_MAX_AGE" >/dev/null 2>&1 || true
  find "$LOGDIR" -name 'deploy-*.log' -type f -mtime +"$LOG_RETENTION_DAYS" -delete 2>/dev/null || true
}

# --- 10. Succès : on enregistre la version et on nettoie.
if (( up_ok )) && wait_healthy; then
  if should_rotate "$cur" "$tag"; then
    printf '%s\n' "$cur" >"$ENVDIR/previous"
  fi
  printf '%s\n' "$tag" >"$ENVDIR/current"
  cleanup
  log "déployé : $tag (commit ${sha:0:7})"
  exit 0
fi

# --- 11. Échec : retour à la version qui tournait avant ce déploiement.
log "ÉCHEC de la mise en ligne de $tag"
if [[ -n "$cur" && "$cur" != "$tag" ]]; then
  log "retour arrière vers $cur…"
  if compose "$cur" up -d --remove-orphans && wait_healthy; then
    log "RETOUR ARRIÈRE vers $cur (ok)"
  else
    log "RETOUR ARRIÈRE vers $cur (échec)"
  fi
else
  log "aucune version précédente différente vers laquelle revenir"
fi
exit 5
