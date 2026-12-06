# Ahmes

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

`pnpm site:create` sans argument affiche la liste des métiers.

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
messages vont à l'e-mail de l'entreprise (page « Mon activité »), sinon aux
propriétaires du site.

## Contrôles

```bash
pnpm type-check
pnpm check
pnpm test
pnpm build && pnpm test:e2e
```

Les tests utilisent la base `ahmes_test`, qu'ils **vident** à chaque passage. À
créer une fois :

```bash
docker compose exec db createdb -U ahmes ahmes_test
DATABASE_URL=postgresql://ahmes:ahmes_local@localhost:5433/ahmes_test pnpm db:migrate
pnpm exec playwright install chromium
```
