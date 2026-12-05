#!/usr/bin/env bash
# install-ci-key.sh — donne à GitHub Actions le droit de lancer le déploiement, et rien d'autre.
#
# À lancer depuis ton PC, à la racine du dépôt, avec ta clé SSH chargée (ssh-add) et `gh` connecté :
#   bash deploy/install-ci-key.sh
# Le relancer remplace la clé (rotation) : l'ancienne cesse de fonctionner.
#
#   1. crée une paire de clés ed25519 dans un dossier temporaire privé ;
#   2. ajoute la clé publique à /root/.ssh/authorized_keys sur le VPS (après sauvegarde du fichier),
#      bridée par command="/opt/portfolio/bin/deploy.sh",restrict : elle ne peut que demander
#      « deploy <sha> », et deploy.sh refuse tout commit absent de main ;
#   3. lit les clés d'hôte du VPS par ta connexion SSH, déjà authentifiée ;
#   4. vérifie que la nouvelle clé est acceptée et bridée (une requête invalide doit être refusée) ;
#   5. enregistre la clé privée, les clés d'hôte et l'adresse du VPS dans les secrets du dépôt
#      (VPS_SSH_KEY, VPS_KNOWN_HOSTS, VPS_HOST) ;
#   6. efface la clé privée locale à la sortie. Elle n'est jamais affichée.
set -euo pipefail

VPS_IP=77.216.174.139
VPS="root@$VPS_IP"
REPO=Tchoutouo/Portfolio
COMMENT=github-actions-deploy-portfolio   # repéré tel quel côté VPS (voir l'étape 2)

die() { printf 'ERREUR : %s\n' "$*" >&2; exit 1; }

command -v gh >/dev/null || die "gh introuvable"
gh auth status >/dev/null 2>&1 || die "gh n'est pas connecté (gh auth login)"
ssh -o BatchMode=yes -o ConnectTimeout=15 "$VPS" 'test -x /opt/portfolio/bin/deploy.sh' </dev/null \
  || die "connexion au VPS impossible (clé chargée ? ssh-add) ou /opt/portfolio/bin/deploy.sh absent"

tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
chmod 700 "$tmp"

echo "1/5 nouvelle clé"
ssh-keygen -q -t ed25519 -N '' -C "$COMMENT" -f "$tmp/key"
printf 'command="/opt/portfolio/bin/deploy.sh",restrict %s\n' "$(cat "$tmp/key.pub")" >"$tmp/authorized_line"

echo "2/5 clé publique ajoutée au VPS (l'ancienne clé du portfolio, s'il y en a une, est retirée)"
# shellcheck disable=SC2016 # variables développées sur le VPS, pas ici
ssh -o BatchMode=yes "$VPS" 'set -euo pipefail
f=/root/.ssh/authorized_keys
cp -p "$f" "$f.bak-$(date -u +%Y%m%dT%H%M%SZ)"
sed -i "/ github-actions-deploy-portfolio\$/d" "$f"
cat >>"$f"' <"$tmp/authorized_line"

echo "3/5 clés d'hôte du VPS"
# shellcheck disable=SC2016 # variables développées sur le VPS, pas ici
ssh -o BatchMode=yes "$VPS" 'for f in /etc/ssh/ssh_host_ed25519_key.pub /etc/ssh/ssh_host_ecdsa_key.pub /etc/ssh/ssh_host_rsa_key.pub; do
  if [ -f "$f" ]; then cut -d" " -f1,2 "$f"; fi
done' </dev/null | sed "s/^/$VPS_IP /" >"$tmp/known_hosts"
[[ -s "$tmp/known_hosts" ]] || die "aucune clé d'hôte lue sur le VPS"

echo "4/5 essai de la clé (une requête invalide doit être refusée par deploy.sh, code 2)"
rc=0
ssh -i "$tmp/key" -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes \
  -o UserKnownHostsFile="$tmp/known_hosts" "$VPS" "deploy essai" </dev/null >/dev/null 2>&1 || rc=$?
[[ $rc -eq 2 ]] || die "essai en échec (code $rc au lieu de 2) : secrets GitHub non modifiés"

echo "5/5 secrets du dépôt $REPO"
gh secret set VPS_SSH_KEY --repo "$REPO" <"$tmp/key"
gh secret set VPS_KNOWN_HOSTS --repo "$REPO" <"$tmp/known_hosts"
gh secret set VPS_HOST --repo "$REPO" --body "$VPS_IP"

echo "Terminé : un push sur main déploie désormais yvaltt.com. La clé privée locale est effacée."
echo "Pour redéployer main tout de suite : gh workflow run ci-deploy.yml --repo $REPO --ref main"
