#!/usr/bin/env bash
# Fonctions pures du déploiement, sourcées par deploy.sh et par tests/test_lib.sh.
# Aucun effet de bord : ni `set -e`, ni `exit`, ni accès disque ou réseau.
#
# Les classes de caractères sont écrites en toutes lettres ([0123456789abcdef])
# plutôt qu'en intervalles ([0-9a-f]) : selon la locale, un intervalle peut
# accepter des majuscules ou d'autres caractères.

HEX40='^[0123456789abcdef]{40}$'

# parse_request "<commande SSH>" → affiche le sha ; échoue si la commande n'est pas
# exactement « deploy <sha de 40 caractères hexadécimaux> ».
parse_request() {
  local re='^deploy ([0123456789abcdef]{40})$'
  [[ "${1-}" =~ $re ]] || return 1
  printf '%s\n' "${BASH_REMATCH[1]}"
}

# tag_for_tree <tree hash> → tag d'image (12 premiers caractères).
tag_for_tree() {
  [[ "${1-}" =~ $HEX40 ]] || return 1
  printf '%s\n' "${1:0:12}"
}

# should_rotate <tag courant> <nouveau tag> → vrai s'il faut écrire le tag
# courant dans `previous` (il existe et la version change).
should_rotate() {
  [[ -n "${1-}" && "${1-}" != "${2-}" ]]
}

# health_verdict <état de santé Docker> → « ok » (healthy), « fatal » (unhealthy : inutile
# d'attendre) ou « wait » (starting, conteneur absent…).
health_verdict() {
  case "${1-}" in
    healthy) printf 'ok\n' ;;
    unhealthy) printf 'fatal\n' ;;
    *) printf 'wait\n' ;;
  esac
}

# pages_verdict <code HTTP>… → « ok » si toutes les pages contrôlées répondent 200,
# « wait » si l'une ne répond pas encore (0, rien, sortie illisible), « fatal » sinon :
# une erreur, une page absente ou une redirection (réécriture des adresses cassée).
pages_verdict() {
  local code
  (( $# > 0 )) || { printf 'wait\n'; return 0; }
  for code in "$@"; do
    if [[ ! "$code" =~ ^[0123456789]{1,3}$ ]] || (( 10#$code == 0 )); then
      printf 'wait\n'
      return 0
    fi
  done
  for code in "$@"; do
    if (( 10#$code != 200 )); then
      printf 'fatal\n'
      return 0
    fi
  done
  printf 'ok\n'
}
