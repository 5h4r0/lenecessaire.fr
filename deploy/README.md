# Mise en ligne sur le VPS

Le VPS (`ssh vps`, voir le skill `/deploy-vps-sharo`) sert z0mbiez0ne et Le
Nécessaire. Toute écriture sur le VPS s'annonce et se valide avec Steph.

| Pile | Dossier sur le VPS | Fichiers dans ce dépôt |
| --- | --- | --- |
| Proxy Caddy (ports 80 et 443, certificats) | `~/proxy` | `deploy/proxy/` |
| Démonstrations : base, `macon`, `boutique`, tâches nocturnes | `~/lenecessaire` | `deploy/vps/` |
| z0mbiez0ne (sharo.fr) | `/srv/zombiezone` | dépôt z0mbiez0ne |

Les piles se parlent par le réseau Docker externe `proxy`. Il a été créé une
fois avec `docker network create proxy`. `/srv` appartient à root : les
nouvelles piles sont dans le dossier de `steph`.

## Adresses

- `demo-macon.lenecessaire.fr` et `demo-boutique.lenecessaire.fr` : les
  démonstrations, grâce à l'enregistrement DNS `*` vers `82.165.180.54` chez
  GoDaddy. Le compte de visite est affiché sur leur page de connexion.
- `lenecessaire.fr` et `www` : redirigent vers la maçonnerie.
- **Robots refusés** : Caddy répond 403 aux robots connus (Google, Bing, IA…) et
  ajoute `X-Robots-Tag: noindex` partout. L'application, en démonstration, sert
  un `robots.txt` qui ferme tout et des pages en `noindex`.

## Secrets

Ils ne se trouvent que sur le VPS, en mode 600, dans `~/lenecessaire` :
- `.env` : mot de passe PostgreSQL ;
- `macon.env` et `boutique.env` : `DATABASE_URL`, `SITE_URL`, `APP_SECRET` et
  les réglages SMTP.

Ne jamais les afficher. Pour vérifier une valeur, comparer son empreinte.

## Mettre à jour l'application

L'image se construit sur le poste, puisque le VPS manque de mémoire pour
`next build`. Elle part ensuite par `ssh`. `.dockerignore` écarte `.env` et
les médias locaux, que Next.js copie dans `standalone`.

```bash
pnpm build && docker build -t lenecessaire:latest .
```

```bash
ssh vps 'docker tag lenecessaire:latest lenecessaire:previous'
```

```bash
docker save lenecessaire:latest | gzip -1 | ssh vps 'gunzip | docker load'
```

```bash
ssh vps 'cd ~/lenecessaire && docker compose up -d'
```

Pour revenir à l'image d'avant : `TAG=previous docker compose up -d`.

Si une migration Prisma est en attente, il faut la passer avant de relancer.
L'image ne contient pas la CLI Prisma : c'est à outiller quand le cas se
présentera.

## Tâches nocturnes

La `crontab` de `steph` lance deux scripts de `~/lenecessaire/bin`, copiés depuis
`deploy/vps/bin/`, avec leurs journaux dans `~/lenecessaire/logs`. Le VPS est à
l'heure UTC :

| Heure UTC | Script | Effet |
| --- | --- | --- |
| 02:30 | `backup.sh` | Sauvegarde chiffrée, envoyée chez IONOS |
| 03:00 | `reset-demos.sh` | Remet les deux démos à neuf, puis les redémarre |

Chacun écrit l'heure de sa dernière réussite dans `~/proxy/status`. Caddy la
publie sur `https://lenecessaire.fr/status/backup.txt` et `reset.txt`.

### Sauvegardes

- **Contenu** : les bases `macon`, `boutique` et `zombiezone` (sharo.fr), et les
  médias des deux démos. Le tout fait environ 2 Mo par jour.
- **Chiffrement** : chaque fichier est chiffré pour la clé GnuPG « Sauvegardes
  VPS sharo » (`D81430E99BD4D81E13B38FB1AA33BA1E9766A100`). Sa partie publique
  est dans `~/lenecessaire/backup-key.asc`. Sa partie privée n'existe que sur
  le poste de Steph (`~/.gnupg`) et doit être gardée dans Bitwarden : **sans
  elle, aucune sauvegarde ne se relit.**
- **Copies** : 7 jours sur le VPS dans `~/backups`. Chez IONOS, dans
  `~/lenecessaire-backup/AAAA-MM-JJ/`, avec un fichier `SHA256SUMS`.
- **Clé d'envoi** : `~/.ssh/ionos_backup` sur le VPS, hôte `ionos-backup` de
  `~/.ssh/config`. Côté IONOS, `authorized_keys` la restreint à
  `rrsync -wo -no-del -no-overwrite` dans le dossier des sauvegardes. Cette clé
  ne peut qu'ajouter des fichiers : elle ne lit rien, n'efface rien, n'écrase
  rien et n'ouvre pas de terminal. Un même jour n'est donc envoyé qu'une fois.
- **Ménage chez IONOS** : rien n'est supprimé automatiquement. Il se fait depuis
  le poste, avec la clé de Steph :

```bash
ssh ionos 'find ~/lenecessaire-backup -mindepth 1 -maxdepth 1 -type d -mtime +90 -exec rm -r {} +'
```

Restaurer, depuis le poste. La restauration a été testée le 11/12/2026, dans un
PostgreSQL jetable.

```bash
rsync -a ionos:lenecessaire-backup/AAAA-MM-JJ/ restore/ && cd restore && sha256sum -c SHA256SUMS
```

```bash
for f in *.gpg; do gpg --decrypt --output "${f%.gpg}" "$f"; done
```

Ensuite, `pg_restore --clean -d <base>` pour une base, et `tar -xzf` dans le
volume des médias.

### Remise à zéro des démos

`reset-demos.sh` lance `node demo-seed.mjs <site>` dans un conteneur jetable de
l'image, puis redémarre le site : il garde ses pages en mémoire. Les comptes
sont conservés, et le compte de visite reprend son mot de passe affiché. Le
site est coupé quelques secondes.

### Surveillance

`.github/workflows/watch.yml` tourne chaque heure sur GitHub, hors du VPS. Il
échoue si :
- un site ne répond pas 200 (sharo.fr, les deux démos, la boutique) ;
- un certificat expire dans moins de 14 jours ;
- la sauvegarde ou la remise à zéro date de plus de 26 heures.

GitHub envoie alors un e-mail, si les notifications des Actions sont activées.
Cela fait environ 720 minutes d'Actions par mois, sur les 2 000 gratuites d'un
dépôt privé. Pour un essai à la main : `gh workflow run watch.yml`.

## Modifier le proxy

```bash
scp deploy/proxy/Caddyfile vps:proxy/Caddyfile
```

```bash
ssh vps 'cd ~/proxy && docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile'
```

Après toute intervention, vérifier que sharo.fr répond toujours (200) :

```bash
curl -sL -o /dev/null -w '%{http_code}\n' -A 'Mozilla/5.0' https://sharo.fr/
```

## Revenir en arrière (z0mbiez0ne sans Caddy)

1. Arrêter Caddy : `ssh vps 'cd ~/proxy && docker compose down'`.
2. Annuler le commit « sharo.fr passe derrière le proxy commun Caddy » du dépôt
   z0mbiez0ne, puis pousser : la CI redéploie nginx sur les ports 80 et 443.

Attention : le certificat certbot de sharo.fr a été supprimé le 11/12/2026.
Revenir à nginx demande donc d'en obtenir un nouveau avec `certbot certonly`
(voir `DEPLOY.md` de z0mbiez0ne).

## Mises à jour du système

`unattended-upgrades` installe seul les correctifs de sécurité d'Ubuntu. Un
redémarrage est en attente depuis le 11/12/2026 (62 jours de fonctionnement).
Il demande `sudo`, donc c'est à Steph de le lancer : `sudo reboot`. Docker
démarre avec la machine, et tous les conteneurs sont en
`restart: unless-stopped`.
