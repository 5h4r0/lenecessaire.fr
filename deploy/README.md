# Mise en ligne sur le VPS

Le VPS (`ssh vps`, voir le skill `/deploy-vps-sharo`) sert z0mbiez0ne et Le
Nécessaire. Toute écriture sur le VPS s'annonce et se valide avec Steph.

| Pile | Dossier sur le VPS | Fichiers dans ce dépôt |
| --- | --- | --- |
| Proxy Caddy (ports 80 et 443, certificats) | `~/proxy` | `deploy/proxy/` |
| Démonstrations : base, `macon`, `boutique` | `~/lenecessaire` | `deploy/vps/compose.yaml` |
| z0mbiez0ne (sharo.fr) | `/srv/zombiezone` | dépôt z0mbiez0ne |

Les piles se parlent par le réseau Docker externe `proxy`. Il a été créé une
fois avec `docker network create proxy`. `/srv` appartient à root : les
nouvelles piles sont dans le dossier de `steph`.

## Adresses

- `demo-macon.lenecessaire.fr` et `demo-boutique.lenecessaire.fr` : les
  démonstrations. Il faut l'enregistrement DNS `*` vers `82.165.180.54` chez
  GoDaddy.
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
docker save lenecessaire:latest | gzip -1 | ssh vps 'gunzip | docker load'
```

```bash
ssh vps 'cd ~/lenecessaire && docker compose up -d'
```

Si une migration Prisma est en attente, il faut la passer avant de relancer.
L'image ne contient pas la CLI Prisma : c'est à outiller quand le cas se
présentera.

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

Attention : le certificat certbot de sharo.fr a besoin d'être renouvelé à
la main d'ici le 09/03/2027.
