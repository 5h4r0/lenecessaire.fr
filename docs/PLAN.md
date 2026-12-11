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

- **CI** (sprint 0) : les tests se lancent à la main.
- **Vérification humaine** : édition sur un vrai téléphone, photos réelles,
  lecteurs audio et vidéo, glisser-déposer à la souris (testé au clavier).
- **E-mails** : envoi réel depuis `contact@onirophonia.com` (IONOS), adresse
  provisoire tant que `lenecessaire.fr` n'a pas de boîte e-mail. Formulaire de
  contact vérifié de bout en bout le 11/12/2026 : message dans le back-office,
  e-mail reçu, « Répondre » vise le visiteur. Reste le mot de passe oublié.
- **Import** : en ligne de commande seulement ; menus et contenus d'extensions
  non repris.
- **Page introuvable** : en français seulement.

À ne pas oublier au sprint 8 : faire pointer `lenecessaire.fr` (DNS chez GoDaddy)
vers le VPS une fois le proxy commun en place, sinon le domaine tombe sur
z0mbiez0ne. Aussi : le proxy doit fixer lui-même l'en-tête
`x-real-ip`, sur lequel reposent les limites de tentatives. Next.js copie `.env`
dans `.next/standalone` : construire l'image sans ce fichier.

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
