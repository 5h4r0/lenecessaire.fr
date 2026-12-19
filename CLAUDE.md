# Le Nécessaire — contexte projet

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
- `src/demo/` : faux clients des démonstrations (`pnpm demo:seed`), photos dans
  `demo/photos/`.
- `src/app/(site)` : site public. `src/app/manage` : back-office.

## Règles

- Code, fichiers, classes CSS et tables en anglais ; commentaires, documentation
  et interface en français.
- CSS simple à variables, pas de Tailwind : la charte d'un client change sans
  reconstruire l'application.
- Jamais de HTML libre : le texte riche passe par `src/core/rich-text.ts`.
- Toute action du back-office passe par `run(rôle, …)` (`src/lib/run.ts`) et valide
  ses entrées avec Zod.
- Boutique : une commande n'est payée que si **Stripe** le dit (`settle` dans
  `src/server/orders.ts`), jamais sur le retour du navigateur. Prix en centimes.
  Ne pas lever les verrous « démonstration » et « clé de test » sans audit.
- Un lien interne vise un identifiant (`doc:`, `media:`), jamais une adresse.
- Aucun avis, label ou fait inventé dans les métiers : `[À compléter : …]`.
- Rien n'est mis en ligne sans l'accord de Steph. Pousser ne déploie rien.

## Pièges connus

- `isrFlushToDisk: false` est voulu : avec le cache sur disque, des pages
  périmées réapparaissaient après un redémarrage.
- Une page qui lit la base ne doit pas être produite à la construction : la même
  application sert plusieurs sites. Vérifier avec une fausse `DATABASE_URL`.
- Ne rien modifier pendant l'affichage du panier : Next le réaffiche juste après
  l'ouverture d'un paiement.
- Ne pas lire `request.json()` ou `request.text()` dans une route publique : passer par
  `readBody` (`src/lib/request.ts`). Un envoi sans taille annoncée remplissait la
  mémoire et arrêtait le site.
- Une nouvelle action du back-office se classe dans `tests/integration/actions.test.ts`,
  sinon le test échoue : il vérifie qui a le droit de l'appeler.
- `DATA_DIR` doit être absolu : le serveur change de dossier au démarrage.
- `src/server/` est réservé au serveur (`server-only`) : un script qui l'importe se
  lance avec `tsx --conditions=react-server`, sinon il s'arrête aussitôt.
- Le panier se vide dans `/commande/retour` ou dans une action, jamais depuis le
  navigateur : un client parti trop vite gardait ses articles déjà payés.
- `test:e2e` teste la version construite : lancer `pnpm build` avant.
- Après chaque `pnpm build`, relancer les démos locales (`bash data/demos.sh`) :
  le serveur déjà lancé garde l'ancienne version en mémoire et demande des CSS
  qui n'existent plus (erreur 500, type « text/plain »).
- Versions de `postcss` et `vite` fixées dans `pnpm-workspace.yaml` : les plus
  récentes ne s'installaient pas le 06/12/2026.
- WSL à 8 Go : une seule tâche lourde à la fois.
