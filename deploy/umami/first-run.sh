#!/usr/bin/env bash
# Premier lancement d'Umami, sur le VPS, une fois le conteneur « umami » en bonne santé :
# remplace le mot de passe d'origine du compte admin, puis crée le site yvaltt.com.
# Relançable : ne refait que ce qui manque. Seul l'identifiant du site (une valeur publique, à
# mettre dans .env.production) est écrit sur la sortie standard.
#
# Le mot de passe est tiré au hasard dans $UMAMI_ROOT/admin-password (root, droits 600). Il n'est
# jamais affiché : il passe au conteneur par l'entrée standard, pas par la ligne de commande,
# que tout le monde voit dans la liste des processus.
# Usage : bash /opt/umami/bin/first-run.sh
set -euo pipefail

ROOT="${UMAMI_ROOT:-/opt/umami}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SECRET="$ROOT/admin-password"

umask 077
if [[ ! -s "$SECRET" ]]; then
  openssl rand -hex 24 > "$SECRET"
fi
docker exec -i umami node --input-type=module -e "$(< "$HERE/first-run.mjs")" < "$SECRET"
