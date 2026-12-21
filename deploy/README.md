# Mise en ligne sur le VPS

Le VPS (`ssh vps`, voir le skill `/deploy-vps-sharo`) sert z0mbiez0ne et Le
Nécessaire. Toute écriture sur le VPS s'annonce et se valide avec Steph.
**Pousser sur GitHub ne met rien en ligne** : cela lance seulement les tests.

| Je veux… | Section |
| --- | --- |
| mettre en ligne une nouvelle version | [Mettre à jour l'application](#mettre-à-jour-lapplication) |
| changer la structure de la base | [Migrer la base](#migrer-la-base) |
| annuler une mise en ligne | [Revenir à la version précédente](#revenir-à-la-version-précédente) |
| changer une adresse ou un en-tête | [Modifier le proxy](#modifier-le-proxy) |
| changer `compose.yaml` ou un script de nuit | [Modifier la configuration](#modifier-la-configuration-du-vps) |
| comprendre une panne | [Diagnostiquer](#diagnostiquer) |
| retrouver des données perdues | [Restaurer une sauvegarde](#restaurer-une-sauvegarde) |
| ouvrir le site d'un client | [Ajouter un site](#ajouter-un-site-client) |
| repartir d'un VPS vide | [Installer depuis zéro](#installer-depuis-zéro) |

Les commandes se lancent **depuis le poste**, dans le dossier du projet. Celles
qui commencent par `ssh vps` agissent sur le VPS.

## Ce qui tourne où

| Pile | Dossier sur le VPS | Fichiers dans ce dépôt |
| --- | --- | --- |
| Proxy Caddy (ports 80 et 443, certificats) | `~/proxy` | `deploy/proxy/` |
| Démonstrations : base, `macon`, `boutique`, tâches nocturnes | `~/lenecessaire` | `deploy/vps/` |
| z0mbiez0ne (sharo.fr) | `/srv/zombiezone` | dépôt z0mbiez0ne |

Les piles se parlent par le réseau Docker externe `proxy`. Il a été créé une
fois avec `docker network create proxy`. `/srv` appartient à root : les
nouvelles piles sont dans le dossier de `steph`.

Le code source n'est pas sur le VPS. Il reçoit deux images Docker, construites
sur le poste parce qu'il manque de mémoire pour `next build` :

| Image | Contenu | Construite par |
| --- | --- | --- |
| `lenecessaire` | Le site, et les commandes `demo-seed.mjs`, `create-site.mjs`, `create-user.mjs` | `Dockerfile` |
| `lenecessaire-migrate` | Prisma et `prisma/migrations`, pour les migrations seulement | `Dockerfile.migrate` |

## Adresses

- `demo-macon.lenecessaire.fr` et `demo-boutique.lenecessaire.fr` : les
  démonstrations, grâce à l'enregistrement DNS `*` vers `82.165.180.54` chez
  GoDaddy. Le compte de visite est affiché sur leur page de connexion.
- `lenecessaire.fr` et `www` : redirigent vers la maçonnerie.
- **Sondes coupées** : les adresses que visent les attaques automatiques (`/.env`,
  `*.php`, `/wp-admin`…) sont coupées sans réponse, sur tous les sites, sharo.fr
  compris (`no_probes` dans le `Caddyfile`). Un site PHP hébergé ici ne devrait
  pas importer ce filtre.
- **Robots refusés** : Caddy répond 403 aux robots connus (Google, Bing, IA…) et
  ajoute `X-Robots-Tag: noindex` partout. L'application, en démonstration, sert
  un `robots.txt` qui ferme tout et des pages en `noindex`.

## Secrets

Ils ne se trouvent que sur le VPS, en mode 600, dans `~/lenecessaire` :
- `.env` : mot de passe PostgreSQL ;
- `macon.env` et `boutique.env` : `DATABASE_URL`, `SITE_URL`, `APP_SECRET` et
  les réglages SMTP.

Ne jamais les afficher. Pour vérifier une valeur, comparer son empreinte. Pour
ne voir que les noms des réglages présents :

```bash
ssh vps 'cd ~/lenecessaire && cut -d= -f1 macon.env'
```

`.dockerignore` n'autorise que les fichiers utiles : `.env` et les médias locaux,
que Next.js copie dans `standalone`, n'entrent dans aucune image.

## Mettre à jour l'application

Compter quelques secondes de coupure, à l'étape 5.

**1. Vérifier que les tests GitHub ont réussi** sur le dernier commit. La
première ligne doit être en succès ; sinon, corriger avant de continuer.

```bash
gh run list --workflow test.yml --limit 1
```

**2. Construire l'image.** `pnpm build` produit l'application dans
`.next/standalone`, `docker build` la met dans une image nommée
`lenecessaire:latest`. Le `&&` arrête tout si la construction échoue.

```bash
pnpm build && docker build -t lenecessaire:latest .
```

Les démos locales demandent ensuite `bash data/demos.sh` (voir `CLAUDE.md`).

**3. Garder la version en ligne sous le nom `previous`**, pour pouvoir y
revenir. La commande nomme l'image du conteneur **qui tourne**, pas celle qui
s'appelle `latest` : elle reste donc juste même lancée après l'étape 4. Il faut
seulement la passer **avant l'étape 5**.

```bash
ssh vps 'docker tag $(docker inspect -f "{{.Image}}" lenecessaire-macon-1) lenecessaire:previous'
```

Contrôle : les deux identifiants affichés doivent être les mêmes.

```bash
ssh vps 'docker inspect -f "{{.Image}}" lenecessaire-macon-1; docker image inspect -f "{{.Id}}" lenecessaire:previous'
```

**4. Envoyer la nouvelle image.** `docker save` la transforme en fichier, `gzip`
la compresse, `docker load` l'installe à l'arrivée. Rien ne change encore en
ligne, mais ne pas en rester là jusqu'au lendemain : la remise à zéro de la nuit
remplirait les démos avec la nouvelle image alors que l'ancienne tourne encore.
Attendu : `Loaded image: lenecessaire:latest`. Si l'envoi est coupé,
relancer la commande.

```bash
docker save lenecessaire:latest | gzip -1 | ssh vps 'gunzip | docker load'
```

**Si la version contient une migration**, la passer maintenant :
[Migrer la base](#migrer-la-base). Pour le savoir, la commande suivante liste les
migrations ajoutées depuis un commit donné (celui de la version en ligne). Rien
d'affiché : rien à migrer.

```bash
git diff --stat <commit en ligne> HEAD -- prisma/migrations
```

**5. Passer sur la nouvelle version.** Docker ne recrée que les conteneurs dont
l'image a changé ; la base n'est pas touchée.

```bash
ssh vps 'cd ~/lenecessaire && docker compose up -d'
```

**6. Remplir les démos de nouveau**, si leur contenu a changé (`src/demo/`,
`demo/photos/`). Sans cela, il n'apparaît qu'après la nuit suivante. Ce que des
visiteurs ont modifié est effacé, les comptes sont gardés. Attendu :
`démonstrations remises à zéro`.

```bash
ssh vps '~/lenecessaire/bin/reset-demos.sh'
```

**7. Vérifier.** Chaque ligne doit afficher 200. Le navigateur annoncé par `-A`
est nécessaire : Caddy refuse les robots connus.

```bash
for u in https://demo-macon.lenecessaire.fr/ https://demo-boutique.lenecessaire.fr/boutique https://sharo.fr/; do curl -sL -o /dev/null -w '%{http_code} %{url_effective}\n' -A 'Mozilla/5.0' $u; done
```

Puis regarder les deux démos dans un navigateur. Une page blanche ou « Un
problème est survenu » : voir [Diagnostiquer](#diagnostiquer).

**8. Faire le ménage**, une fois la version validée. Seules les images qui n'ont
plus de nom sont supprimées ; `latest` et `previous` restent.

```bash
ssh vps 'docker image prune -f'
```

## Revenir à la version précédente

Relance les sites avec l'image gardée à l'étape 3.

```bash
ssh vps 'cd ~/lenecessaire && TAG=previous docker compose up -d'
```

`TAG` ne vaut que pour cette commande : le prochain `docker compose up -d`
remettrait `latest`, et la remise à zéro de la nuit remplirait les démos avec
elle. Si le retour doit durer, redonner le nom `latest` à l'ancienne image :

```bash
ssh vps 'docker tag lenecessaire:previous lenecessaire:latest && cd ~/lenecessaire && docker compose up -d'
```

**La base, elle, ne revient pas en arrière.** Après une migration qui n'a fait
qu'ajouter, l'ancienne version continue de fonctionner. Après une migration qui
supprime ou renomme, il faut aussi remettre la base d'avant :
[Annuler une migration](#annuler-une-migration).

## Migrer la base

Une migration change la structure de la base : une colonne en plus, une nouvelle
table. Prisma note celles déjà passées dans la table `_prisma_migrations` de
chaque base et n'applique que les manquantes : relancer est sans danger.
**Chaque site a sa base, donc chaque site se migre.**

### Préparer la migration, sur le poste

Après avoir modifié `prisma/schema.prisma`, cette commande écrit le SQL dans
`prisma/migrations/` et l'applique à la base locale. Elle est réservée au poste :
sur une base en ligne, elle pourrait proposer de tout effacer.

```bash
pnpm exec prisma migrate dev --name ajout_telephone
```

Relire le fichier SQL, puis le commiter avec le code. **Faire deux mises en
ligne pour supprimer ou renommer** : d'abord ajouter et ne plus utiliser
l'ancien, puis supprimer la fois suivante. Pendant la mise en ligne, l'ancienne
version tourne quelques instants sur la nouvelle structure.

### Passer la migration, sur le VPS

Entre les étapes 4 et 5 de la mise à jour.

**1. Construire et envoyer l'image de migration** (environ 145 Mo à envoyer).
Elle contient les migrations : la refaire à chaque nouvelle migration.

```bash
docker build -f Dockerfile.migrate -t lenecessaire-migrate:latest .
```

```bash
docker save lenecessaire-migrate:latest | gzip -1 | ssh vps 'gunzip | docker load'
```

La toute première fois, envoyer aussi `compose.yaml`, qui déclare
`migrate-macon` et `migrate-boutique` :
[Modifier la configuration](#modifier-la-configuration-du-vps).

**2. Sauvegarder chaque base juste avant.** `pg_dump` en fait une copie complète.
Le fichier n'est pas chiffré : il reste dans un dossier fermé aux autres comptes
et se supprime à l'étape 5.

```bash
ssh vps 'umask 077; mkdir -p ~/backups/migration && cd ~/lenecessaire && for s in macon boutique; do docker compose exec -T db pg_dump -U lenecessaire -Fc $s > ~/backups/migration/$s.dump || echo ECHEC $s; done; ls -l ~/backups/migration'
```

Deux fichiers de plusieurs dizaines de Ko doivent apparaître, sans `ECHEC`.

**3. Voir ce qui manque**, sans rien changer. « Following migration have not yet
been applied » liste les migrations à passer ; « Database schema is up to date! »
signifie qu'il n'y a rien à faire.

```bash
ssh vps 'cd ~/lenecessaire && docker compose run --rm migrate-macon status'
```

**4. Appliquer**, site par site. `run --rm` crée un conteneur qui disparaît une
fois fini. Attendu : « All migrations have been successfully applied. »

```bash
ssh vps 'cd ~/lenecessaire && docker compose run --rm migrate-macon'
```

```bash
ssh vps 'cd ~/lenecessaire && docker compose run --rm migrate-boutique'
```

Reprendre ensuite à l'étape 5 de la mise à jour.

**5. Supprimer les copies**, une fois la version validée :

```bash
ssh vps 'rm -r ~/backups/migration'
```

### Si une migration échoue

Le message donne le nom de la migration et l'erreur SQL. **Ne pas passer à
l'étape 5** : l'ancienne version du site tourne toujours. Prisma refuse ensuite
toute migration (« found failed migrations ») tant que l'échec n'est pas réglé.

1. Corriger le fichier SQL sur le poste, reconstruire et renvoyer l'image.
2. Dire à Prisma que la migration en échec est annulée, avec son nom exact :

```bash
ssh vps 'cd ~/lenecessaire && docker compose run --rm migrate-macon resolve --rolled-back <nom_de_la_migration>'
```

3. Relancer l'étape 4.

PostgreSQL annule d'ordinaire tout le fichier en échec. En cas de doute sur ce
qui a été appliqué, revenir plutôt à la copie d'avant.

### Annuler une migration

Remet la base telle qu'elle était à l'étape 2. **Ce qui a été enregistré depuis
(messages, commandes, modifications) est perdu.** Dans l'ordre : arrêter le site,
supprimer la base, la recréer vide, la remplir, redémarrer sur l'ancienne version.

La première commande vérifie que la copie est lisible. Ne continuer que si elle
affiche une liste de tables :

```bash
ssh vps 'cd ~/lenecessaire && docker compose exec -T db pg_restore --list < ~/backups/migration/macon.dump | grep TABLE | head'
```

```bash
ssh vps 'cd ~/lenecessaire && docker compose stop macon && docker compose exec -T db dropdb -U lenecessaire macon && docker compose exec -T db createdb -U lenecessaire macon && docker compose exec -T db pg_restore -U lenecessaire --exit-on-error -d macon < ~/backups/migration/macon.dump'
```

```bash
ssh vps 'cd ~/lenecessaire && TAG=previous docker compose up -d macon'
```

## Modifier le proxy

**1. Vérifier le fichier** sur le poste. Attendu : `Valid configuration`.

```bash
docker run --rm -v "$PWD/deploy/proxy/Caddyfile:/etc/caddy/Caddyfile:ro" caddy:2-alpine caddy validate --config /etc/caddy/Caddyfile
```

**2. L'envoyer.** Rien ne change encore en ligne.

```bash
scp deploy/proxy/Caddyfile vps:proxy/Caddyfile
```

**3. Le faire relire par Caddy**, sans coupure. Si le fichier est refusé,
l'ancienne configuration reste en service.

```bash
ssh vps 'cd ~/proxy && docker compose exec -T caddy caddy reload --config /etc/caddy/Caddyfile'
```

**4. Vérifier sharo.fr**, qui dépend du même proxy (200 attendu) :

```bash
curl -sL -o /dev/null -w '%{http_code}\n' -A 'Mozilla/5.0' https://sharo.fr/
```

**HTTPS imposé (HSTS)** : les adresses de Le Nécessaire demandent aux navigateurs
de n'utiliser que HTTPS pendant un an. Retirer la ligne ne suffit pas à
l'annuler : il faudrait envoyer `max-age=0` et attendre que chaque visiteur
revienne. Contrôle, après la mise en ligne de ce réglage :

```bash
curl -sI -A 'Mozilla/5.0' https://demo-macon.lenecessaire.fr/ | grep -i strict-transport
```

## Modifier la configuration du VPS

`compose.yaml` décrit les conteneurs. Après l'envoi, `config --quiet` ne dit rien
si le fichier est correct, et `up -d` applique les différences.

```bash
scp deploy/vps/compose.yaml vps:lenecessaire/compose.yaml
```

```bash
ssh vps 'cd ~/lenecessaire && docker compose config --quiet && docker compose up -d'
```

Les scripts de nuit sont pris en compte au passage suivant :

```bash
scp deploy/vps/bin/*.sh vps:lenecessaire/bin/ && ssh vps 'chmod 700 ~/lenecessaire/bin/*.sh'
```

Pour savoir si le VPS et le dépôt sont identiques, comparer leurs empreintes :

```bash
sha256sum deploy/vps/compose.yaml deploy/vps/bin/*.sh deploy/proxy/*; ssh vps 'sha256sum ~/lenecessaire/compose.yaml ~/lenecessaire/bin/*.sh ~/proxy/Caddyfile ~/proxy/compose.yaml'
```

## Diagnostiquer

Ces commandes lisent seulement, elles ne changent rien.

État des conteneurs. Tous doivent être `Up` ; `Restarting` signale un site qui
s'arrête en boucle :

```bash
ssh vps 'cd ~/lenecessaire && docker compose ps'
```

Journal d'un site, où se trouve le détail d'une page d'erreur :

```bash
ssh vps 'cd ~/lenecessaire && docker compose logs --tail 80 macon'
```

Journal du proxy, pour une erreur 502 ou un certificat :

```bash
ssh vps 'cd ~/proxy && docker compose logs --tail 50 caddy'
```

Mémoire et disque :

```bash
ssh vps 'free -m; df -h /; docker stats --no-stream'
```

Journaux des tâches de nuit :

```bash
ssh vps 'tail -5 ~/lenecessaire/logs/backup.log ~/lenecessaire/logs/reset.log'
```

Redémarrer un site, ce qui vide aussi ses pages gardées en mémoire :

```bash
ssh vps 'cd ~/lenecessaire && docker compose restart macon'
```

| Symptôme | Piste |
| --- | --- |
| 502 | Le site est arrêté ou redémarre : `docker compose ps`, puis son journal |
| 000 dans `curl`, connexion coupée dans le navigateur | L'adresse ressemble à une sonde : voir `no_probes` dans le `Caddyfile` |
| 403 | Caddy a pris la visite pour un robot : ajouter `-A 'Mozilla/5.0'` à `curl` |
| « Site momentanément indisponible » | La base ne répond pas : `docker compose ps db` |
| « column … does not exist » dans le journal | Une migration n'a pas été passée |
| Ancien contenu affiché | Le site garde ses pages en mémoire : le redémarrer |

## Tâches nocturnes

La `crontab` de `steph` lance deux scripts de `~/lenecessaire/bin`, copiés depuis
`deploy/vps/bin/`, et une commande Docker, avec leurs journaux dans `~/lenecessaire/logs`. Le VPS est à
l'heure UTC :

| Heure UTC | Script | Effet |
| --- | --- | --- |
| 02:30 | `backup.sh` | Sauvegarde chiffrée, envoyée chez IONOS |
| 03:00 | `reset-demos.sh` | Remet les deux démos à neuf, puis les redémarre |
| 03:30 | `docker builder prune` | Ramène le cache de construction Docker à 3 Go |

Le dernier concerne z0mbiez0ne, seul projet construit sur le VPS : son cache
avait atteint 35 Go. `docker system df` affiche un peu plus que 3 Go, car il
compte aussi les couches partagées avec les images en service.

Les deux scripts écrivent chacun l'heure de sa dernière réussite dans `~/proxy/status`. Caddy la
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

Pour s'en servir : [Restaurer une sauvegarde](#restaurer-une-sauvegarde).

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

## Restaurer une sauvegarde

La restauration a été testée le 11/12/2026, dans un PostgreSQL jetable. Tout part
du poste, seul à avoir la clé qui déchiffre.

**1. Choisir le jour.** Cette commande liste les sauvegardes présentes chez IONOS :

```bash
ssh ionos 'ls ~/lenecessaire-backup'
```

**2. La télécharger et la contrôler.** Chaque fichier doit afficher `OK` (ou
`Réussi`) :

```bash
rsync -a ionos:lenecessaire-backup/AAAA-MM-JJ/ restore/ && (cd restore && sha256sum -c SHA256SUMS)
```

**3. Remettre une base.** `gpg` déchiffre sur le poste et le résultat part
directement dans la base, sans fichier en clair. `--clean --if-exists` remplace
les tables existantes : **le contenu actuel de la base est perdu.**

```bash
ssh vps 'cd ~/lenecessaire && docker compose stop macon'
```

```bash
gpg --decrypt restore/macon.dump.gpg | ssh vps 'cd ~/lenecessaire && docker compose exec -T db pg_restore -U lenecessaire --clean --if-exists -d macon'
```

**4. Remettre les médias.** Les fichiers du même nom sont remplacés, les autres
restent :

```bash
gpg --decrypt restore/macon-media.tar.gz.gpg | ssh vps 'docker run --rm -i -v lenecessaire_macon-data:/data alpine tar -C /data -xzf -'
```

**5. Redémarrer, puis effacer la copie locale.** Si la sauvegarde date d'avant une
migration, la repasser avant de redémarrer ([Migrer la base](#migrer-la-base)).

```bash
ssh vps 'cd ~/lenecessaire && docker compose start macon' && rm -r restore
```

sharo.fr se restaure de la même façon depuis `zombiezone.dump.gpg`, avec le
conteneur `zombiezone-db-1` et l'utilisateur `zombiezone`.

## Ajouter un site client

> **Pas encore fait en vrai.** Les commandes de base, de migration et de création
> du site ont été essayées le 19/12/2026 dans une copie locale du VPS. Le domaine,
> le certificat et les e-mails d'un vrai client restent à éprouver.

Exemple avec un client nommé `durand`, sur `durand.fr`. Un site de plus peut
occuper jusqu'à 320 Mo : vérifier la mémoire du VPS avant (2 Go en tout).

**1. DNS** : chez le vendeur du domaine, un enregistrement `A` pour `durand.fr` et
un autre pour `www`, vers `82.165.180.54`. La commande doit renvoyer cette adresse :

```bash
dig +short durand.fr www.durand.fr
```

**2. Dans ce dépôt**, ajouter :
- dans `deploy/vps/compose.yaml`, un service `durand` (copie de `macon`, avec
  `durand.env` et `durand-data:/data`), un service `migrate-durand` (copie de
  `migrate-boutique`) et le volume `durand-data:` ;
- dans `deploy/vps/bin/backup.sh`, les lignes `dump lenecessaire-db-1 lenecessaire
  durand` et `media durand`. **Sans elles, le client n'est pas sauvegardé.** Ne pas
  l'ajouter à `reset-demos.sh`, qui effacerait son site chaque nuit ;
- dans `.github/workflows/watch.yml`, son adresse, parmi les sites et les
  certificats surveillés ;
- dans `deploy/proxy/Caddyfile`, le bloc suivant. Il n'utilise pas `(lenecessaire)`,
  qui refuse Google :

```caddyfile
www.durand.fr {
	redir https://durand.fr{uri} permanent
}

durand.fr {
	import https_only
	reverse_proxy lenecessaire-durand-1:3000 {
		header_up X-Real-IP {remote_host}
	}
}
```

**3. Créer ses réglages et sa base.** Le mot de passe PostgreSQL est relu sur
place, jamais affiché, et `APP_SECRET` est tiré au hasard :

```bash
ssh vps 'umask 077; cd ~/lenecessaire && . ./.env && printf "DATABASE_URL=postgresql://lenecessaire:%s@db:5432/durand\nSITE_URL=https://durand.fr\nAPP_SECRET=%s\n" "$POSTGRES_PASSWORD" "$(openssl rand -hex 32)" > durand.env'
```

```bash
ssh vps 'cd ~/lenecessaire && docker compose exec -T db createdb -U lenecessaire durand'
```

Les réglages SMTP s'ajoutent à la main dans `durand.env` (noms dans `.env.example`).

**4. Envoyer la configuration**, puis créer les tables. Les deux images doivent
déjà être sur le VPS.

```bash
scp deploy/vps/compose.yaml vps:lenecessaire/compose.yaml && scp deploy/vps/bin/*.sh vps:lenecessaire/bin/
```

```bash
ssh vps 'cd ~/lenecessaire && docker compose run --rm migrate-durand'
```

**5. Créer le site et le compte du client.** Sans métier, `create-site.mjs` affiche
la liste des métiers. Le site naît en brouillon, sans faux contenu. Le mot de passe
provisoire s'affiche une seule fois : le transmettre par un moyen sûr.

```bash
ssh vps 'cd ~/lenecessaire && docker compose run --rm --no-deps durand node create-site.mjs plombier "Durand Plomberie"'
```

```bash
ssh vps 'cd ~/lenecessaire && docker compose run --rm --no-deps durand node create-user.mjs client@durand.fr "Camille Durand"'
```

**6. Démarrer**, puis [mettre à jour le proxy](#modifier-le-proxy) : Caddy obtient
le certificat à ce moment-là, donc le DNS doit déjà répondre.

```bash
ssh vps 'cd ~/lenecessaire && docker compose up -d'
```

## Installer depuis zéro

> **Pas encore fait en vrai.** La base, les migrations, les démos et la
> restauration ont été essayées le 19/12/2026 dans une copie locale. La préparation
> d'Ubuntu et de Docker n'a pas été rejouée.

Si le VPS est perdu, les données sont chez IONOS et la clé qui les déchiffre est
sur le poste et dans Bitwarden.

1. **Système** : Ubuntu, utilisateur `steph` avec sa clé SSH, Docker et Compose.
   La procédure est dans `DEPLOY.md` du dépôt z0mbiez0ne. Mettre la nouvelle
   adresse IP dans `~/.ssh/config` et dans les DNS.
2. **Dossiers et réseau commun** :

```bash
ssh vps 'mkdir -p ~/proxy/status && mkdir -p -m 700 ~/lenecessaire/bin ~/lenecessaire/logs && docker network create proxy'
```

3. **Fichiers** :

```bash
scp deploy/proxy/Caddyfile deploy/proxy/compose.yaml vps:proxy/ && scp deploy/vps/compose.yaml vps:lenecessaire/ && scp deploy/vps/bin/*.sh vps:lenecessaire/bin/ && ssh vps 'chmod 700 ~/lenecessaire/bin/*.sh'
```

4. **Secrets**. Ils ne sont pas dans les sauvegardes : on en crée de nouveaux.
   Avec un nouvel `APP_SECRET`, les codes de secours et les codes de mot de passe
   oublié déjà émis ne valent plus rien ; les mots de passe, eux, restent bons.
   Remettre ensuite les réglages SMTP à la main dans chaque fichier.

```bash
ssh vps 'umask 077; cd ~/lenecessaire && P=$(openssl rand -hex 24) && echo "POSTGRES_PASSWORD=$P" > .env && for s in macon boutique; do printf "DATABASE_URL=postgresql://lenecessaire:%s@db:5432/%s\nSITE_URL=https://demo-%s.lenecessaire.fr\nAPP_SECRET=%s\n" "$P" $s $s "$(openssl rand -hex 32)" > $s.env; done'
```

5. **Images** : étapes 2 et 4 de [la mise à jour](#mettre-à-jour-lapplication), et
   étape 1 de [la migration](#passer-la-migration-sur-le-vps).
6. **Bases et volumes** :

```bash
ssh vps 'cd ~/lenecessaire && docker compose up -d --wait db && for s in macon boutique; do docker compose exec -T db createdb -U lenecessaire $s; done && docker compose create'
```

   `create` prépare les sites et leurs volumes de médias sans les démarrer.


7. **Contenu** : [restaurer la dernière sauvegarde](#restaurer-une-sauvegarde), ou
   repartir de démos neuves en passant les migrations, puis `reset-demos.sh`.
8. **Sites, puis proxy** :

```bash
ssh vps 'cd ~/lenecessaire && docker compose up -d && cd ~/proxy && docker compose up -d'
```

9. **Sauvegardes** : envoyer la clé publique, puis recréer l'accès limité à IONOS
   décrit dans [Sauvegardes](#sauvegardes) (clé `~/.ssh/ionos_backup`, hôte
   `ionos-backup`).

```bash
gpg --export --armor D81430E99BD4D81E13B38FB1AA33BA1E9766A100 | ssh vps 'cat > ~/lenecessaire/backup-key.asc'
```

10. **Tâches de nuit** : `ssh vps`, puis `crontab -e`, et coller :

```cron
30 2 * * * $HOME/lenecessaire/bin/backup.sh >> $HOME/lenecessaire/logs/backup.log 2>&1
0 3 * * * $HOME/lenecessaire/bin/reset-demos.sh >> $HOME/lenecessaire/logs/reset.log 2>&1
30 3 * * * docker builder prune -f --max-used-space 3GB >> $HOME/lenecessaire/logs/docker-cache.log 2>&1
```

11. **z0mbiez0ne** : suivre son `DEPLOY.md`, puis restaurer sa base. La sauvegarde
    de nuit échoue tant que son conteneur n'existe pas.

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
