#!/usr/bin/env bash
# Tests de deploy/umami/backup.sh, sans Docker ni Postgres : un faux « docker », placé en tête du
# PATH, joue pg_dump. FAKE_DUMP choisit sa réponse :
#   ok        dump complet (avec la ligne de fin de pg_dump, suivie de \unrestrict comme en 16.10+) ;
#   truncated dump sans la ligne de fin (coupure) ;
#   fail      sortie 1 (Postgres arrêté).
# Usage : bash deploy/umami/tests/test_backup.sh → "OK : N tests", sortie 0 ; sinon les échecs, sortie 1.

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKUP="$HERE/../backup.sh"
PASS=0
FAIL=0

ok() { PASS=$((PASS + 1)); }
ko() { FAIL=$((FAIL + 1)); printf 'ÉCHEC : %s\n' "$*"; }
# check <description> <commande…> : la commande doit réussir
check() {
  local desc=$1
  shift
  if "$@"; then ok; else ko "$desc"; fi
}

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK/bin"
cat > "$WORK/bin/docker" <<'EOF'
#!/usr/bin/env bash
# Faux docker : seul « docker exec umami-db pg_dump … » est attendu.
[[ "$1 $2 $3" == "exec umami-db pg_dump" ]] || { echo "docker inattendu : $*" >&2; exit 99; }
case "${FAKE_DUMP:-ok}" in
  ok) printf -- '--\n-- PostgreSQL database dump\n--\n\nCREATE TABLE website (id uuid);\n\n--\n-- PostgreSQL database dump complete\n--\n\n\\unrestrict cle\n\n' ;;
  truncated) printf -- '--\n-- PostgreSQL database dump\n--\n\nCREATE TABLE website (id uuid);\n' ;;
  fail) echo 'pg_dump: error: connection to server failed' >&2; exit 1 ;;
esac
EOF
chmod +x "$WORK/bin/docker"

# run <mode> <racine> : lance backup.sh comme le fait systemd (exécution directe) ; renvoie son code.
run() {
  FAKE_DUMP=$1 UMAMI_ROOT=$2 PATH="$WORK/bin:$PATH" "$BACKUP" > "$WORK/out.log" 2>&1
}
# dated <nom> : nom d'un dump daté en UTC ; newest <nom> : daté et plus récent que les anciens dumps
dated() { [[ $1 =~ ^umami-[0-9]{8}T[0-9]{6}Z\.sql\.gz$ ]]; }
newest() { dated "$1" && [[ $1 > umami-20261115T033000Z.sql.gz ]]; }
dumps() { find "$1/backups" -maxdepth 1 -type f -name 'umami-*.sql.gz' | sort; }
leftovers() { find "$1/backups" -name '*.part'; }
# old <racine> <n> : n dumps anciens, datés du 1er au n novembre 2026
old() {
  mkdir -p "$1/backups"
  for day in $(seq -w 1 "$2"); do : > "$1/backups/umami-202611${day}T033000Z.sql.gz"; done
}

check "backup.sh est exécutable (lancé tel quel par systemd)" test -x "$BACKUP"

# --- Succès : un dump daté, privé, complet
R="$WORK/succes"
mkdir -p "$R"
run ok "$R"
rc=$?
check "succès : code 0 (code $rc, sortie : $(cat "$WORK/out.log"))" test "$rc" -eq 0
mapfile -t files < <(dumps "$R")
check "succès : un seul dump (${#files[@]})" test "${#files[@]}" -eq 1
file=${files[0]:-absent}
name=$(basename "$file")
check "succès : nom daté en UTC ($name)" dated "$name"
check "succès : dump en droits 600" test "$(stat -c %a "$file" 2>/dev/null)" = 600
check "succès : dossier des sauvegardes en droits 700" test "$(stat -c %a "$R/backups" 2>/dev/null)" = 700
check "succès : gzip valide" gzip -t "$file"
check "succès : contenu = le dump" grep -q 'CREATE TABLE website' <(gzip -dc "$file" 2>/dev/null)
check "succès : aucun fichier partiel" test -z "$(leftovers "$R")"
check "succès : la sortie cite le dump" grep -q "$name" "$WORK/out.log"

# --- Rétention : les 14 plus récents, triés par nom (donc par date)
R="$WORK/retention"
old "$R" 15
: > "$R/backups/a-garder.txt"
run ok "$R"
rc=$?
check "rétention : code 0 (code $rc)" test "$rc" -eq 0
mapfile -t files < <(dumps "$R")
check "rétention : 14 dumps gardés (${#files[@]})" test "${#files[@]}" -eq 14
check "rétention : les deux plus anciens supprimés" test ! -e "$R/backups/umami-20261101T033000Z.sql.gz" -a ! -e "$R/backups/umami-20261102T033000Z.sql.gz"
check "rétention : le 3 novembre et le 15 novembre gardés" test -e "$R/backups/umami-20261103T033000Z.sql.gz" -a -e "$R/backups/umami-20261115T033000Z.sql.gz"
newest=$(basename "${files[13]:-}")
check "rétention : le nouveau dump gardé, le plus récent ($newest)" newest "$newest"
check "rétention : un autre fichier n'est pas touché" test -e "$R/backups/a-garder.txt"

# --- Échecs : rien de nouveau, rien de partiel, aucune ancienne sauvegarde supprimée
for mode in fail truncated; do
  R="$WORK/$mode"
  old "$R" 15
  run "$mode" "$R"
  rc=$?
  check "$mode : code ≠ 0 (code $rc)" test "$rc" -ne 0
  mapfile -t files < <(dumps "$R")
  check "$mode : les 15 anciens dumps intacts, aucun nouveau (${#files[@]})" test "${#files[@]}" -eq 15
  check "$mode : aucun fichier partiel" test -z "$(leftovers "$R")"
done

if (( FAIL > 0 )); then
  printf '%d échec(s) sur %d tests\n' "$FAIL" "$((PASS + FAIL))"
  exit 1
fi
printf 'OK : %d tests\n' "$PASS"
