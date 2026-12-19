# Le Nécessaire

CMS pour les sites vitrines de TPE et d'auto-entrepreneurs : blocs structurés,
aucune extension tierce, un démarrage par métier.

- [docs/V1.md](docs/V1.md) : périmètre et décisions
- [docs/PLAN.md](docs/PLAN.md) : sprints et avancement

## Première installation

Il faut Node 22 ou plus, pnpm et Docker.

```bash
pnpm install
cp .env.example .env          # puis remplir APP_SECRET et DATA_DIR
pnpm db:up
pnpm db:generate
pnpm db:migrate
pnpm site:create macon "Maçonnerie Démo" demo
pnpm user:create moi@exemple.fr "Mon nom"
```

`pnpm site:create` sans argument affiche la liste des métiers. Sans `demo`, le
site naît structuré mais sans aucun faux contenu : c'est la version client.

Pour une démonstration remplie (textes, photos, avis « Exemple », produits) :

```bash
pnpm demo:seed macon       # ou boutique
```

La commande remet aussi une démo à neuf. Elle refuse un site qui n'est pas en
démonstration. Les faux clients sont dans `src/demo/`, leurs photos (CC0) et
leurs sources dans `demo/photos/`.

Elle crée aussi le compte de visite, dont les identifiants s'affichent sur la
page de connexion d'une démo (`src/core/demo-account.ts`). Ce compte modifie le
site, mais ne voit ni les messages, ni les commandes, ni les clients, n'envoie pas de fichiers et
ne change pas ses identifiants. `pnpm build` compile aussi la commande dans
`.next/standalone/demo-seed.mjs`, que l'image lance chaque nuit.

## Au quotidien

| Commande | Effet |
| --- | --- |
| `pnpm db:up` | Démarre la base (port 5433) |
| `pnpm dev` | Développement, sur http://localhost:3100 |
| `pnpm build` puis `pnpm start` | Version de production, en local |
| `pnpm import:wp export.xml` | Importe un export WordPress, en brouillon |

Le site est sur http://localhost:3100, le back-office sur `/manage`.

## E-mails

Les messages du formulaire et les codes de mot de passe oublié partent par SMTP,
réglé par les lignes `SMTP_*` et `MAIL_FROM` de `.env` (redémarrer ensuite). Les
messages vont à l'e-mail de l'entreprise (page « Réglages du site », rubrique Coordonnées), sinon aux
propriétaires du site.

## Boutique

Elle s'ouvre dans la page « Boutique » du back-office, sur un site de
démonstration seulement. Le paiement demande `STRIPE_SECRET_KEY` (clé de **test**)
et `STRIPE_WEBHOOK_SECRET`. La notification à déclarer chez Stripe vise
`/api/stripe`, avec les événements `checkout.session.completed`,
`checkout.session.expired` et `charge.refunded`.

Sans compte Stripe, régler aussi `STRIPE_API_BASE="http://127.0.0.1:3102"`, avec
`sk_test_local` comme clé et un texte au choix comme secret, puis lancer
`pnpm stripe:fake` : une page locale remplace celle de Stripe.

## Contrôles

```bash
pnpm type-check
pnpm check
pnpm test
pnpm build && pnpm test:e2e
```

GitHub relance ces contrôles à chaque push sur `main` et sur chaque PR
(`.github/workflows/test.yml`), sans rien mettre en ligne.

Les tests utilisent la base `lenecessaire_test`, qu'ils **vident** à chaque passage. À
créer une fois :

```bash
docker compose exec db createdb -U lenecessaire lenecessaire_test
DATABASE_URL=postgresql://lenecessaire:lenecessaire_local@localhost:5433/lenecessaire_test pnpm db:migrate
pnpm exec playwright install chromium
```
