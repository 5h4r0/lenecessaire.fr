# Ahmes — contexte projet

CMS Next.js pour TPE et auto-entrepreneurs. Périmètre et décisions :
[docs/V1.md](docs/V1.md). Avancement : [docs/PLAN.md](docs/PLAN.md). Commandes :
[README.md](README.md).

## Où trouver quoi

- `src/core/` : règles pures, sans Next.js ni base.
- `src/blocks/` : schéma, valeurs par défaut et rendu des blocs. Un bloc a **un
  seul rendu**, partagé par l'éditeur et le site public.
- `src/server/` : base, droits, publication, médias.
- `src/starters/` : métiers et mises en page de départ.
- `src/import/` : import WordPress.
- `src/app/(site)` : site public. `src/app/manage` : back-office.

## Règles

- Code, fichiers, classes CSS et tables en anglais ; commentaires, documentation
  et interface en français.
- CSS simple à variables, pas de Tailwind : la charte d'un client change sans
  reconstruire l'application.
- Jamais de HTML libre : le texte riche passe par `src/core/rich-text.ts`.
- Toute action serveur passe par `run(rôle, …)` dans `src/app/manage/actions.ts`
  et valide ses entrées avec Zod.
- Un lien interne vise un identifiant (`doc:`, `media:`), jamais une adresse.
- Aucun avis, label ou fait inventé dans les métiers : `[À compléter : …]`.
- Rien n'est mis en ligne sans l'accord de Steph. Pousser ne déploie rien.

## Pièges connus

- `isrFlushToDisk: false` est voulu : avec le cache sur disque, des pages
  périmées réapparaissaient après un redémarrage.
- `DATA_DIR` doit être absolu : le serveur change de dossier au démarrage.
- `test:e2e` teste la version construite : lancer `pnpm build` avant.
- Versions de `postcss` et `vite` fixées dans `pnpm-workspace.yaml` : les plus
  récentes ne s'installaient pas le 06/12/2026.
- WSL à 4 Go : une seule tâche lourde à la fois.
