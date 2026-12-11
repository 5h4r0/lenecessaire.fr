#!/usr/bin/env bash
# Sauvegarde nocturne du VPS, envoyée hors de la machine (espace IONOS de Steph).
#
# - bases : macon, boutique (Le Nécessaire) et zombiezone (sharo.fr) ;
# - médias : volumes des deux démos.
#
# Chiffré pour la clé « Sauvegardes VPS sharo » : seule sa partie publique est
# ici (~/lenecessaire/backup-key.asc), la clé privée reste sur le poste de
# Steph. Ni IONOS, ni le VPS lui-même ne peuvent relire une sauvegarde.
#
# Gardé 7 jours sur le VPS. Côté IONOS, la clé ne peut qu'ajouter des fichiers
# (rrsync -wo -no-del -no-overwrite) : un VPS compromis ne peut ni lire ni
# effacer les sauvegardes déjà envoyées. Voir deploy/README.md.
set -euo pipefail
umask 077

day=$(date -u +%Y-%m-%d)
root="$HOME/backups"
dir="$root/$day"
status="$HOME/proxy/status"
mkdir -p "$dir" "$status"
chmod 700 "$root"

seal() { # fichier final : chiffre l'entrée standard, ne garde rien en clair
  gpg --batch --quiet --recipient-file "$HOME/lenecessaire/backup-key.asc" \
    --encrypt --output "$dir/$1.part"
  mv "$dir/$1.part" "$dir/$1"
}

dump() { # conteneur, utilisateur, base
  docker exec "$1" pg_dump -U "$2" -Fc "$3" | seal "$3.dump.gpg"
}

media() { # site
  docker run --rm -v "lenecessaire_$1-data:/data:ro" alpine tar -C /data -czf - . |
    seal "$1-media.tar.gz.gpg"
}

dump lenecessaire-db-1 lenecessaire macon
dump lenecessaire-db-1 lenecessaire boutique
dump zombiezone-db-1 zombiezone zombiezone
media macon
media boutique
(cd "$dir" && sha256sum -- *.gpg > SHA256SUMS)

rsync -a "$dir" ionos-backup:

find "$root" -mindepth 1 -maxdepth 1 -type d -mtime +7 -exec rm -rf {} +
date -u +%Y-%m-%dT%H:%M:%SZ > "$status/backup.txt"
echo "$(date -u +%FT%TZ) sauvegarde $day envoyée ($(du -sh "$dir" | cut -f1))"
