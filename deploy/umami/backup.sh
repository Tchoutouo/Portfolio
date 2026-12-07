#!/usr/bin/env bash
# Sauvegarde quotidienne de la base d'Umami, lancée par umami-backup.timer (spec § 5.11).
#
# - Un dump SQL compressé par lancement : $UMAMI_ROOT/backups/umami-AAAAMMJJTHHMMSSZ.sql.gz
#   (heure UTC), lisible par root seul.
# - Les 14 plus récents sont gardés. On compte des fichiers, pas des jours : si des sauvegardes
#   manquent, les dernières bonnes restent.
# - Un dump incomplet (Postgres arrêté, coupure) échoue sans rien garder ni rien supprimer.
#
# Restauration : voir deploy/README.md, « Mesure d'audience (Umami) ».
set -euo pipefail

ROOT="${UMAMI_ROOT:-/opt/umami}"
KEEP=14
DIR="$ROOT/backups"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
FINAL="$DIR/umami-$STAMP.sql.gz"
PART="$DIR/.umami-$STAMP.sql.gz.part"

umask 077
mkdir -p "$DIR"
trap 'rm -f "$PART"' EXIT

docker exec umami-db pg_dump -U umami -d umami --no-owner --no-privileges | gzip > "$PART"

# pg_dump écrit cette ligne quand le dump est complet (suivie, depuis 16.10, de \unrestrict).
# grep -c lit tout le flux : pas d'arrêt précoce qui casserait le tube sous pipefail.
complete=$(gzip -dc "$PART" | grep -c '^-- PostgreSQL database dump complete$' || true)
if [[ "$complete" != 1 ]]; then
  echo "backup: dump incomplet, rien n'est gardé ni supprimé" >&2
  exit 1
fi
mv "$PART" "$FINAL"

# Les noms portent la date UTC : l'ordre alphabétique est l'ordre chronologique.
mapfile -t old < <(find "$DIR" -maxdepth 1 -type f -name 'umami-*.sql.gz' -printf '%f\n' | sort -r | tail -n +$((KEEP + 1)))
for name in "${old[@]}"; do
  rm -f -- "${DIR:?}/$name"
done

echo "backup: $(basename "$FINAL") ($(du -h "$FINAL" | cut -f1)) ; ${#old[@]} ancien(s) supprimé(s), ${KEEP} gardés au plus"
