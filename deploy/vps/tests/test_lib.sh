#!/usr/bin/env bash
# Tests des fonctions pures de deploy/vps/lib.sh (sans dépendance : bash seul).
# Usage : bash deploy/vps/tests/test_lib.sh   → "OK : N tests", sortie 0 ; sinon liste des échecs, sortie 1.

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source-path=SCRIPTDIR source=../lib.sh
source "$HERE/../lib.sh"

PASS=0
FAIL=0

ok() { PASS=$((PASS + 1)); }
ko() { FAIL=$((FAIL + 1)); printf 'ÉCHEC : %s\n' "$*"; }

# expect_out <obtenu> <attendu>
expect_out() {
  if [[ "$1" == "$2" ]]; then ok; else ko "attendu «$2», obtenu «$1»"; fi
}
# expect_ok <commande…> : la commande doit réussir (code 0)
expect_ok() {
  if "$@" >/dev/null 2>&1; then ok; else ko "devait réussir : $*"; fi
}
# expect_fail <commande…> : la commande doit échouer (code ≠ 0)
expect_fail() {
  if "$@" >/dev/null 2>&1; then ko "devait échouer : $*"; else ok; fi
}

S=0123456789abcdef0123456789abcdef01234567

# --- parse_request : seule la forme exacte « deploy <sha de 40 caractères> » est acceptée
expect_out "$(parse_request "deploy $S")" "$S"
expect_fail parse_request "deploy prod $S"              # un seul environnement : pas de nom
expect_fail parse_request "deploy ${S:0:39}"
expect_fail parse_request "deploy ${S^^}"               # majuscules refusées
expect_fail parse_request "deploy $S; rm -rf /"
expect_fail parse_request "deploy $S extra"
expect_fail parse_request "deploy  $S"                  # double espace
expect_fail parse_request ""
expect_fail parse_request $'deploy '"$S"$'\nrm -rf /'   # injection par retour à la ligne
expect_fail parse_request " deploy $S"                  # espace en tête

# --- tag_for_tree : 12 premiers caractères d'un tree hash valide
expect_out "$(tag_for_tree "$S")" "${S:0:12}"
expect_fail tag_for_tree "${S:0:12}"
expect_fail tag_for_tree "${S^^}"
expect_fail tag_for_tree ""

# --- should_rotate : la version en place passe dans `previous` seulement si elle change
expect_fail should_rotate "" "abc"
expect_fail should_rotate "abc" "abc"
expect_ok should_rotate "abc" "def"

# --- health_verdict : état de santé Docker du conteneur
expect_out "$(health_verdict healthy)" "ok"
expect_out "$(health_verdict unhealthy)" "fatal"
expect_out "$(health_verdict starting)" "wait"
expect_out "$(health_verdict "")" "wait"

# --- pages_verdict : codes HTTP des pages contrôlées (0 = pas de réponse)
expect_out "$(pages_verdict 200 200)" "ok"
expect_out "$(pages_verdict)" "wait"                    # conteneur pas encore joignable
expect_out "$(pages_verdict 0 200)" "wait"              # serveur pas encore prêt
expect_out "$(pages_verdict 200 x)" "wait"              # sortie illisible : on réessaie
expect_out "$(pages_verdict 500 200)" "fatal"           # erreur serveur
expect_out "$(pages_verdict 200 307)" "fatal"           # redirection : réécriture des adresses cassée
expect_out "$(pages_verdict 404 200)" "fatal"

if (( FAIL > 0 )); then
  printf '%d échec(s) sur %d tests\n' "$FAIL" "$((PASS + FAIL))"
  exit 1
fi
printf 'OK : %d tests\n' "$PASS"
