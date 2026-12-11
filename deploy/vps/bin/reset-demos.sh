#!/usr/bin/env bash
# Remise à zéro nocturne des démonstrations : chaque site est rempli de nouveau
# par le script embarqué dans l'image (`pnpm demo:seed`), qui garde les comptes
# et remet le compte de visite à son mot de passe affiché.
#
# Le site est redémarré ensuite : il garde ses pages en mémoire, et le
# remplissage, fait par un autre processus, ne peut pas les lui faire oublier.
set -euo pipefail

cd "$HOME/lenecessaire"
status="$HOME/proxy/status"
mkdir -p "$status"

for site in macon boutique; do
  docker compose run --rm --no-deps -T "$site" node demo-seed.mjs "$site"
  docker compose restart "$site"
done

date -u +%Y-%m-%dT%H:%M:%SZ > "$status/reset.txt"
echo "$(date -u +%FT%TZ) démonstrations remises à zéro"
