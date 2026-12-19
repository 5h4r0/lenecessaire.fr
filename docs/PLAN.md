# Le Nécessaire — plan de développement

> Document du 06/12/2026. Le périmètre et les décisions sont dans [V1.md](V1.md).

## Règles du jeu

- Un sprint se termine sur un **résultat que Steph peut essayer**, pas sur une
  date. Les tailles comparent les sprints entre eux, ce ne sont pas des délais.
- Un sprint est fini quand ses critères sont vérifiés, que les tests passent et
  que la documentation est à jour.
- Steph essaie, puis valide, avant le sprint suivant.
- Une idée nouvelle va dans « Idées en attente », pas dans le sprint en cours.
- Rien n'est mis en ligne sans accord explicite.

## Phase I : le CMS

| Sprint | Taille | Ce qu'on construit | Terminé quand |
| --- | --- | --- | --- |
| **0. Socle** | S | Dépôt, Next.js, PostgreSQL dans Docker, Prisma, tests, CI, connexion par cookie | Une commande lance le projet en local. On se connecte et se déconnecte, et une page protégée refuse un visiteur. |
| **1. Tranche témoin** | M | Une page, deux blocs (bandeau et texte), brouillon, aperçu, publication, versions | On modifie, prévisualise, publie et restaure. Les objectifs de performance sont mesurés. |
| **2. Blocs** | L | Le reste des blocs sans média, colonnes, ajout, déplacement, duplication, annulation | Une page complète se compose à la souris, au clavier et sur mobile. |
| **3. Médias** | L | Médiathèque, WebP, tailles à la demande, PDF, audio, vidéo, galerie, slider, contenus intégrés | Une photo de téléphone s'affiche légère et bien orientée. Un fichier utilisé ne peut pas être supprimé par surprise. |
| **4. Site** | M | Menus, pied de page, charte, polices, SEO, liens internes, redirections | Changer une couleur met tout le site à jour. Renommer une page ne casse aucun lien. |
| **5. Contenus** | M | Actualités, prestations, réalisations, équipe, avis, horaires, catégories, formulaire, bouton d'achat, rôles, double authentification | Un rédacteur ajoute une réalisation, mais ne peut pas changer les réglages. |
| **6. Métiers et langues** | M | Pages traduites, démarrages pour les métiers courants, mode démonstration, textes d'exemple signalés | Un site de maçon naît complet. Un texte d'exemple ne peut pas être publié hors démonstration. |
| **7. Import WordPress** | M | Pages, articles, médias, catégories, étiquettes, rapport | Une copie locale de LTF est importée. Le relancer ne crée pas de doublon, et tout ce qui manque est listé. |
| **7 bis. Démonstrations** | M | Faux contenus et photos pour les deux faux clients (maçonnerie, boutique), commande de remplissage, remise à zéro, deux tailles d'image | `pnpm demo:seed macon` remplit toutes les pages, refuse un site hors démonstration, et le relancer remet la démo à neuf. Un site client naît toujours sans faux contenu. |
| **8. Mise en ligne** | L | Image Docker construite par la CI, proxy commun avec z0mbiez0ne, sauvegardes externes, alertes, contenu de kadath.fr | Kadath.fr tourne sur le VPS, z0mbiez0ne n'a pas souffert et une sauvegarde a été restaurée ailleurs. |
| **9. Pilote** | S | Corrections issues d'un vrai usage | L'entreprise de maçonnerie pilote change ses horaires, ajoute une réalisation et restaure une version, sans aide. |
| **10. Confort** | M | Demandes en français, traduction par IA, statistiques sans cookie | Chaque proposition de l'IA passe par un aperçu, et le plafond de coût est respecté. |

### Où on en est (07/12/2026)

Sprints 0 à 7 codés en local, **à essayer et valider par Steph**. Rien n'est en
ligne.

| Contrôle | Résultat |
| --- | --- |
| Tests unitaires et d'intégration | 131 réussis |
| Parcours dans un vrai navigateur | 19 réussis, dont les trois gestes de réussite de la V1 |
| Import de la copie locale de LTF | 103 contenus et 36 médias ; relancé, aucun doublon |
| Affichage principal, mobile ralenti | 0,8 s avec trois photos (objectif : 2,5 s), mesuré en local avec des photos de test très légères |
| JavaScript d'une page publique | 143 Ko (objectif : 150 Ko), donc peu de marge |
| Mémoire du serveur | environ 205 Mo après 300 visites et 300 adresses inexistantes (objectif : 300 Mo) |

Reste à faire dans ces sprints :

- **Vérification humaine** : édition sur un vrai téléphone, photos réelles,
  lecteurs audio et vidéo, glisser-déposer à la souris (testé au clavier).
- **E-mails** : envoi réel depuis `contact@onirophonia.com` (IONOS), adresse
  provisoire tant que `lenecessaire.fr` n'a pas de boîte e-mail. Formulaire de
  contact vérifié de bout en bout le 11/12/2026 : message dans le back-office,
  e-mail reçu, « Répondre » vise le visiteur. Reste le mot de passe oublié.
- **Import** : en ligne de commande seulement ; menus et contenus d'extensions
  non repris.
- **Page introuvable** : en français seulement.

**Sprint 8 commencé le 11/12/2026** (voir `deploy/README.md`) : Caddy tient les
ports 80 et 443 du VPS devant z0mbiez0ne, avec ses certificats renouvelés seuls.
Les deux démonstrations tournent sur le VPS, fermées aux robots, et
`lenecessaire.fr` redirige vers la maçonnerie. L'en-tête `x-real-ip` est fixé
par le proxy. L'image se construit sur le poste, sans `.env`.

Ajouté le même soir :
- sauvegarde chiffrée chaque nuit vers IONOS, avec une clé qui ne peut
  qu'ajouter des fichiers ; la base de sharo.fr est incluse ;
- remise à neuf des démos chaque nuit, avec la commande compilée dans l'image ;
- compte de visite affiché sur la page de connexion, avec le niveau d'accès
  `STAFF` (`src/core/access.ts`) qui le tient à l'écart des messages et des
  commandes ;
- surveillance horaire par GitHub Actions : sites, certificats et fraîcheur des
  tâches nocturnes.

Style « Artisan » ajouté le 11/12/2026 (cible : artisans, TPE et PME) : réglage
`theme.style` (Sobre ou Artisan), donné d'office aux métiers du bâtiment. Il
apporte des titres en capitales avec la police « Élégante » (Palatino, déjà
présente sur les appareils), les chiffres clés de l'accroche (à remplir par le
client, jamais inventés), des étapes numérotées, des titres de section à gauche,
le dernier lien du menu en bouton, une bande d'appel en panneau et un pied de
page foncé. Ni carrousel, ni faux label, ni note inventée.

Style « Plan » ajouté le 18/12/2026 d'après `docs/design#2.jpg`, porté par la démo
de la maçonnerie (`src/styles/blueprint.css`) : titre décalé, photo entourée de
cotes (les chiffres clés de l'accroche), sections numérotées, béton et papier.
Les métiers du bâtiment gardent « Artisan » par défaut. Avec lui, pour tous les
styles : blocs en demi-largeur côte à côte, bloc « Produits de la boutique »,
photo par étape, formulaire court dans l'appel à l'action. La démo ouvre un petit
comptoir de six produits fictifs. Écarts voulus avec la maquette : ni étoiles ni
logos de certification (inventés), ni cote chiffrée sur la photo.

Le 19/12/2026, la démo boutique et le back-office ont pris la même charte. Elle est
partagée par les deux démos dans `src/demo/theme.ts`. Le back-office a un thème
sombre : il suit l'appareil, ou le choix fait dans le menu (cookie `admin_theme`,
lu par le serveur pour éviter un éclair blanc). Chaque couleur de
`src/styles/admin.css` donne ses deux valeurs avec `light-dark()`. Une fenêtre se
ferme avec la croix, Échap ou un clic en dehors.

Reste pour le sprint 8 : la CI qui construit l'image, les clés Stripe de test
pour payer en ligne, et kadath.fr. Les migrations de la base ont leur image
(`Dockerfile.migrate`) depuis le 19/12/2026 : voir `deploy/README.md`.

### Sprint 7 bis : décisions du 11/12/2026

**Fait le 11/12/2026**, en local : `pnpm demo:seed macon|boutique`, 26 photos
CC0 avec leurs sources, deux tailles d'image (640 et 1600 px), mention
« Exemple » sur les avis d'une démo. Les deux démos sont remplies. Reste pour
le sprint 8 : la remise à neuf chaque nuit et la connexion de démo à droits
limités (faites le 11/12/2026 au soir, par une commande compilée dans l'image).

- **Deux façons de remplir la même application.** Version client : le métier
  pose la structure et des `[À compléter : …]`, sans aucun fait inventé (l'état
  actuel). Version démo : la même chose, puis un fichier de faux contenus par
  client (`demo/macon.ts`, `demo/boutique.ts`), appliqué par `pnpm demo:seed`.
  Une seule image Docker pour les deux.
- **Verrou** : `demo:seed` refuse un site qui n'est pas en démonstration, comme
  le remplacement de métier.
- **Photos libres de droits** (Unsplash, Pexels), source et licence de chacune
  listées dans le dépôt. Elles passent par le vrai circuit des médias.
- **Avis d'exemple** affichés avec la mention « Exemple » sur chacun : une
  capture d'écran ne doit jamais faire passer un faux avis pour vrai.
- **Deux tailles d'image** au lieu de cinq (aujourd'hui 320 à 2200 px, plus un
  original plafonné à 2560 px) : une petite et une grande, en WebP. Point de
  départ proposé : 640 et 1600 px, la grande servant d'original. À valider en
  mesurant l'affichage sur mobile, qui ne doit pas dépasser 2,5 s.
- **Démos en ligne** sur des sous-domaines (`demo-macon.lenecessaire.fr`…) :
  un seul enregistrement `*.lenecessaire.fr` chez GoDaddy, puis une ligne de
  proxy par démo. Remise à zéro chaque nuit et connexion de démo à droits
  limités. À faire au sprint 8, une fois le proxy en place.
- **Pas d'images sur l'hébergement IONOS** : le disque du VPS suffit (39 Go
  libres), cet hébergement a été compromis quatre fois, et le CMS y perdrait
  ses garanties (tailles à la demande, fichier utilisé non supprimable). La
  limite du VPS est la mémoire, environ 200 Mo par site.

### Points d'arrêt

- **Après le sprint 1** : l'édition est-elle déjà plus agréable que WordPress ?
  Les objectifs de performance sont-ils tenus ? Sinon, on corrige ou on
  rediscute de la pile avant de continuer.
- **Après le sprint 8** : audit de sécurité humain avant tout client payant.
- **Après le sprint 9** : si la TPE pilote a besoin d'aide pour les gestes
  simples, on simplifie avant d'ajouter la boutique.

## Phase II : la boutique

Prévue après le sprint 9, avancée le 07/12/2026 à la demande de Steph, en
**version courte et en démonstration seulement**.

Fait, à essayer par Steph :

- produits avec photos, prix, stock et catégories ;
- panier, achat sans compte, retrait ou livraison au forfait ;
- paiement par Stripe, testé avec un **faux Stripe local**, pas encore avec le
  vrai mode test ;
- commandes dans le back-office, e-mails au client et au vendeur, remboursement
  total fait dans Stripe et reporté dans Le Nécessaire.

Deux verrous volontaires, à lever seulement après l'audit du paiement : la
boutique n'ouvre que sur un site de démonstration (`isShopOpen`), et une clé
Stripe réelle est refusée (`payment.ts`).

Reste à faire : variantes, espace client, factures, remboursement depuis Le Nécessaire,
boutique en plusieurs langues, bloc « produits » à poser dans une page, règles de
conservation des données des clients, et l'essai avec le vrai mode test de Stripe.

| Sprint | Taille | Ce qu'on construit | Terminé quand |
| --- | --- | --- | --- |
| **B1. Catalogue** | M | Catégories, produits, variantes simples, stock, pages optimisées pour Google | Un vendeur met un produit en ligne sans aide. |
| **B2. Paiement** | L | Panier, livraison au forfait ou retrait, paiement Stripe en mode test | Paiement réussi, refusé, abandonné et notification reçue deux fois donnent tous le bon résultat. Deux acheteurs ne peuvent pas acheter le dernier article. |
| **B3. Commandes** | L | Suivi, e-mails, remboursements, factures, espace personnel, achat sans compte | Un client ne voit que ses commandes, et un remboursement correspond toujours à Stripe. |
| **B4. Vendeur pilote** | M | Contrôle juridique, audit du paiement, premières ventes réelles | Une vraie commande est payée, expédiée, puis une autre remboursée. |

## Idées en attente

Réservation, newsletter, codes promo, import WooCommerce, back-office partagé
entre plusieurs sites.
