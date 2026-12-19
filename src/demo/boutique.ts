import { createBlock } from '@/blocks/registry'
import { richTextFrom } from '@/core/rich-text'
import { LAYOUTS, link, section } from '@/starters/layouts'
import { customer } from './sales'
import { BLUEPRINT_THEME } from './theme'
import { defineDemo } from './types'

const day = [
  { from: '10:00', to: '13:00' },
  { from: '14:30', to: '19:00' },
]

/** Étapes d'une commande : titre, texte, photo. */
const ORDER_STEPS = [
  ['Vous choisissez', 'En boutique ou en ligne, selon ce qui reste sur les étagères.', 'bougie'],
  ['Vous commandez', 'Par carte, avec retrait en boutique ou livraison.', 'carnet'],
  ['On emballe', 'Le paquet cadeau est fait sur place, sans supplément.', 'cadeau'],
  ['C’est prêt', 'Un e-mail vous prévient. Il ne reste qu’à passer.', 'bouquet'],
] as const

/** Commerce avec boutique en ligne ouverte, au style Plan. Tout est fictif. */
export const BOUTIQUE = defineDemo({
  id: 'boutique',
  trade: 'boutique',
  name: 'L’Atelier des Tilleuls',
  tagline: 'Objets du quotidien, faits à la main près de chez vous',
  photos: {
    hero: 'Étagères de tasses et de bols en céramique, avec une guirlande de fanions',
    etageres: 'Rayonnages remplis de vaisselle en céramique',
    tour: 'Mains qui façonnent l’argile sur un tour de potier',
    'tour-2': 'Mains serrées autour d’une motte d’argile sur le tour',
    bouquet: 'Bouquet de fleurs séchées près d’un bougeoir en bois',
    bougie: 'Bougie dans un pot en verre, couvercle doré posé à côté',
    'bougie-2': 'Bougie en pot posée sur des livres, près d’un plaid',
    tasses: 'Deux tasses blanches sur une étagère',
    plaid: 'Trois plaids en laine pliés',
    carnet: 'Carnet ouvert près d’un appareil photo et de lunettes',
    papeterie: 'Bloc-notes, crayon et trombones sur fond jaune',
    cartes: 'Mains qui écrivent une carte postale',
    cadeau: 'Paquet cadeau noué d’un ruban en kraft',
    'tasse-emaillee': 'Tasse en métal émaillé blanc, décorée d’arbres noirs',
    bougeoir: 'Bougeoir en laiton et sa bougie blanche',
    'bougies-longues': 'Bougies longues allumées dans le noir',
    planche: 'Planche à découper en bois clair avec un manche',
    pots: 'Petites plantes grasses dans des pots en terre cuite',
    poteries: 'Cruches et coupelles en terre cuite empilées',
    savons: 'Deux gros savons carrés, un vert et un brun',
    'vase-bambou': 'Bouquet rouge dans un vase en bambou',
    paniers: 'Paniers tressés garnis de plantes fleuries',
    succulente: 'Plante grasse vue de dessus dans son pot',
    plateau: 'Plateau vert pâle avec deux tasses et des biscuits',
    miel: 'Pot de miel ouvert, avec un rayon de cire',
    confitures: 'Trois pots de confiture, rouge, orange et jaune',
    gelees: 'Pots de gelée aux couleurs vives sur un torchon',
    'crayons-couleur': 'Crayons de couleur dans un pot',
    crayon: 'Crayon à papier jaune avec sa gomme',
    plume: 'Plume de stylo posée sur une page manuscrite',
    'carnet-cuir': 'Petit carnet en cuir brun, stylo et pince',
    'papier-lettres': 'Papier à lettres noué d’un ruban, crayons et feuillage',
    pinceaux: 'Pinceaux dans un bocal, vus de dessus',
    jouets: 'Trois petits jouets en bois à roulettes',
    collier: 'Collier de perles multicolores en forme de cœur',
    tricot: 'Pelote de laine prune et aiguilles en bois',
    couture: 'Ciseaux, bobine de fil orange et mètre ruban',
    argile: 'Mains qui pétrissent une boule d’argile',
    atelier: 'Mains au centre d’un tour de potier, vues de dessus',
    paquets: 'Deux paquets en kraft noués d’une ficelle rouge et blanche',
  },
  business: {
    address: '8 place des Tilleuls',
    postalCode: '45000',
    city: 'Villebourg',
    phone: '01 99 00 45 13',
    legalName: 'L’Atelier des Tilleuls (commerce fictif)',
    siret: '',
  },
  hours: {
    week: [[], day, day, day, day, day, []],
    note: 'Ouvert aussi les dimanches de décembre, de 10 h à 13 h.',
  },
  team: [
    {
      name: 'Camille Roux',
      role: 'Fondatrice',
      bio: 'Elle choisit chaque objet chez des artisans qu’elle connaît, à moins de 100 km.',
      photo: 'bouquet',
    },
    {
      name: 'Hugo Lemaire',
      role: 'Céramiste',
      bio: 'Il tourne les tasses et les bols de la boutique dans son atelier, à deux rues.',
      photo: 'tour',
    },
    {
      name: 'Lina Morel',
      role: 'Vendeuse et animatrice',
      bio: 'Elle prépare les commandes et anime les ateliers du samedi.',
      photo: 'argile',
    },
  ],
  reviews: [
    {
      author: 'Nadia B.',
      text: 'Toujours une idée de cadeau, et un paquet joliment fait sans supplément.',
    },
    {
      author: 'Thomas G.',
      text: 'Commandé en ligne le soir, retiré le lendemain matin. Très pratique.',
    },
    {
      author: 'Élise M.',
      text: 'Les tasses de Hugo sont superbes, j’en rachète une à chaque passage.',
    },
    {
      author: 'Paul V.',
      text: 'Colis bien protégé, arrivé en trois jours. Le miel est parti en une semaine.',
    },
    {
      author: 'Sarah K.',
      text: 'J’ai offert un atelier poterie à ma mère. Elle est revenue avec deux bols et un grand sourire.',
    },
    {
      author: 'Julien P.',
      text: 'Lina a trouvé le cadeau à ma place en cinq minutes. Je reviendrai.',
    },
  ],
  theme: BLUEPRINT_THEME,
  services: [
    {
      title: 'Céramique et maison',
      excerpt: 'Tasses, bols, bougies et plaids, faits par des artisans de la région.',
      cover: 'etageres',
      body: [
        'La céramique vient de l’atelier de Hugo, à deux rues de la boutique. Chaque pièce est tournée à la main : aucune n’est tout à fait identique à sa voisine.',
        'Les bougies sont coulées dans des pots en verre réutilisables, les plaids tissés en laine des Pyrénées.',
      ],
    },
    {
      title: 'Papeterie',
      excerpt: 'Carnets, cartes postales et petits objets pour écrire.',
      cover: 'papeterie',
      body: [
        'Des carnets cousus, du papier épais et des cartes illustrées par des dessinateurs de la région. De quoi écrire autre chose qu’un message.',
      ],
    },
    {
      title: 'Idées cadeaux',
      excerpt: 'Un conseil, un paquet fait sur place et une carte cadeau si vous hésitez.',
      cover: 'cadeau',
      body: [
        'Dites-nous pour qui vous cherchez, nous vous proposons trois idées dans votre budget. Le paquet est fait sur place, sans supplément.',
        'Vous hésitez encore ? La carte cadeau est valable un an, en boutique comme en ligne.',
      ],
    },
    {
      title: 'Épicerie',
      excerpt: 'Miels, confitures et gelées de petits producteurs.',
      cover: 'confitures',
      body: [
        'Le miel vient de ruches installées à quelques kilomètres, les confitures sont cuites au chaudron par petites quantités.',
        'Les parfums changent avec les récoltes : demandez-nous ce qui vient d’arriver.',
      ],
    },
    {
      title: 'Ateliers du samedi',
      excerpt: 'Poterie, tricot ou couture, par petits groupes.',
      cover: 'argile',
      body: [
        'Chaque samedi matin, six personnes autour de la grande table. Tout le matériel est fourni et vous repartez avec votre pièce.',
        'Pour la poterie, comptez trois semaines de séchage et de cuisson avant de venir la chercher.',
      ],
    },
    {
      title: 'Plantes et jardinières',
      excerpt: 'Petites plantes grasses, pots en terre cuite et paniers tressés.',
      cover: 'pots',
      body: [
        'Des plantes faciles à vivre, rempotées ici, et de quoi les mettre en valeur sur un rebord de fenêtre.',
      ],
    },
  ],
  projects: [],
  products: [
    {
      name: 'Bougie parfumée au figuier',
      category: 'Maison',
      priceCents: 1890,
      stock: 12,
      description: 'Cire végétale, environ 40 heures de combustion. Le pot en verre se réutilise.',
      photos: ['bougie', 'bougie-2'],
    },
    {
      name: 'Tasse en grès blanc',
      category: 'Maison',
      priceCents: 1600,
      stock: 8,
      description: 'Tournée à la main par Hugo. 25 cl, va au lave-vaisselle.',
      photos: ['tasses'],
    },
    {
      name: 'Plaid en laine',
      category: 'Maison',
      priceCents: 5900,
      stock: 1,
      description: 'Dernier exemplaire de la saison. 130 × 170 cm.',
      photos: ['plaid'],
    },
    {
      name: 'Carnet ligné cousu',
      category: 'Papeterie',
      priceCents: 950,
      stock: 30,
      description: 'Format A5, 96 pages de papier épais, couverture en carton recyclé.',
      photos: ['carnet'],
    },
    {
      name: 'Lot de cartes postales',
      category: 'Papeterie',
      priceCents: 600,
      stock: 0,
      description: 'Six cartes illustrées de Villebourg. Épuisé, de retour au printemps.',
      photos: ['cartes'],
    },
    {
      name: 'Carte cadeau',
      category: 'Cadeaux',
      priceCents: 3000,
      stock: null,
      description: 'Valable un an, en boutique et en ligne.',
      photos: ['cadeau', 'paquets'],
    },
    {
      name: 'Tasse en métal émaillé',
      category: 'Maison',
      priceCents: 1450,
      stock: 18,
      description:
        'Légère et incassable, pour le jardin ou le camping. 35 cl. Ne va pas au micro-ondes.',
      photos: ['tasse-emaillee'],
    },
    {
      name: 'Bougeoir en laiton',
      category: 'Maison',
      priceCents: 2400,
      stock: 7,
      description: 'Avec sa coupelle et son anse. Convient aux bougies de 2 cm de diamètre.',
      photos: ['bougeoir'],
    },
    {
      name: 'Bougies longues, lot de 6',
      category: 'Maison',
      priceCents: 1200,
      stock: 26,
      description: 'Cire teintée dans la masse, environ 7 heures chacune.',
      photos: ['bougies-longues'],
    },
    {
      name: 'Planche à découper en hêtre',
      category: 'Maison',
      priceCents: 3200,
      stock: 9,
      description: 'Taillée dans une seule pièce de bois. 38 × 22 cm, à huiler une fois par mois.',
      photos: ['planche'],
    },
    {
      name: 'Plateau de service vert pâle',
      category: 'Maison',
      priceCents: 3900,
      stock: 4,
      description: 'Poignées en bois, fond verni. 45 × 30 cm. Les tasses ne sont pas comprises.',
      photos: ['plateau'],
    },
    {
      name: 'Duo de savons',
      category: 'Maison',
      priceCents: 1350,
      stock: 21,
      description: 'Un savon vert à l’huile d’olive et un savon brun au laurier. 300 g chacun.',
      photos: ['savons'],
    },
    {
      name: 'Cruche en terre cuite',
      category: 'Céramique',
      priceCents: 3600,
      stock: 6,
      description: 'Tournée par Hugo, non émaillée : elle garde l’eau fraîche. Environ 1 litre.',
      photos: ['poteries', 'atelier'],
    },
    {
      name: 'Coupelles en grès, lot de 4',
      category: 'Céramique',
      priceCents: 2200,
      stock: 11,
      description: 'Pour l’apéritif ou les bijoux. 10 cm de diamètre.',
      photos: ['etageres'],
    },
    {
      name: 'Vase en bambou',
      category: 'Maison',
      priceCents: 1900,
      stock: 8,
      description: 'Anneaux gravés à la main. Un tube en verre protège le bois de l’eau.',
      photos: ['vase-bambou'],
    },
    {
      name: 'Panier tressé',
      category: 'Jardin',
      priceCents: 2800,
      stock: 13,
      description: 'Fibres naturelles, deux anses. Pour une plante, du linge ou le marché.',
      photos: ['paniers'],
    },
    {
      name: 'Trio de plantes grasses',
      category: 'Jardin',
      priceCents: 1650,
      stock: 10,
      description:
        'Trois petites plantes en pots de terre cuite. Un verre d’eau tous les quinze jours suffit.',
      photos: ['pots'],
    },
    {
      name: 'Plante grasse en pot',
      category: 'Jardin',
      priceCents: 990,
      stock: 0,
      description: 'Aime la lumière et l’oubli. De nouvelles plantes arrivent chaque mois.',
      photos: ['succulente'],
    },
    {
      name: 'Miel de fleurs, 500 g',
      category: 'Épicerie',
      priceCents: 1150,
      stock: 32,
      description:
        'Récolté à quelques kilomètres de la boutique. Il cristallise avec le temps, c’est normal.',
      photos: ['miel'],
    },
    {
      name: 'Trio de confitures',
      category: 'Épicerie',
      priceCents: 1590,
      stock: 17,
      description: 'Fraise, abricot et mirabelle, cuites au chaudron. Trois pots de 250 g.',
      photos: ['confitures'],
    },
    {
      name: 'Gelée de fruits, 250 g',
      category: 'Épicerie',
      priceCents: 620,
      stock: 24,
      description: 'Groseille, coing ou pomme, selon la récolte. Précisez votre choix au retrait.',
      photos: ['gelees'],
    },
    {
      name: 'Crayons de couleur, lot de 24',
      category: 'Papeterie',
      priceCents: 1800,
      stock: 15,
      description: 'Mines tendres et bois certifié. Livrés dans un étui en carton.',
      photos: ['crayons-couleur'],
    },
    {
      name: 'Crayon à papier, lot de 5',
      category: 'Papeterie',
      priceCents: 450,
      stock: 60,
      description: 'Mine HB et gomme au bout. Pour les listes, les croquis et les mots croisés.',
      photos: ['crayon'],
    },
    {
      name: 'Stylo-plume noir',
      category: 'Papeterie',
      priceCents: 3400,
      stock: 5,
      description: 'Plume moyenne en acier, cartouches standard. Deux cartouches offertes.',
      photos: ['plume'],
    },
    {
      name: 'Carnet de poche en cuir',
      category: 'Papeterie',
      priceCents: 2600,
      stock: 12,
      description: 'Cuir brun qui se patine, 80 pages blanches rechargeables.',
      photos: ['carnet-cuir'],
    },
    {
      name: 'Papier à lettres et enveloppes',
      category: 'Papeterie',
      priceCents: 1290,
      stock: 19,
      description: 'Vingt feuilles et dix enveloppes ivoire, nouées d’un ruban.',
      photos: ['papier-lettres'],
    },
    {
      name: 'Pinceaux d’aquarelle, lot de 8',
      category: 'Papeterie',
      priceCents: 2150,
      stock: 2,
      description: 'Pointes fines, rondes et éventail. Presque épuisés.',
      photos: ['pinceaux'],
    },
    {
      name: 'Jouets en bois à roulettes, lot de 3',
      category: 'Enfants',
      priceCents: 2900,
      stock: 9,
      description: 'Poncés à la main, sans peinture ni vernis. À partir de 18 mois.',
      photos: ['jouets'],
    },
    {
      name: 'Collier de perles arc-en-ciel',
      category: 'Enfants',
      priceCents: 850,
      stock: 14,
      description: 'Perles en bois sur fil élastique. À partir de 5 ans.',
      photos: ['collier'],
    },
    {
      name: 'Kit tricot pour débuter',
      category: 'Loisirs',
      priceCents: 3300,
      stock: 8,
      description: 'Deux pelotes, des aiguilles en bois et le patron d’une écharpe.',
      photos: ['tricot'],
    },
    {
      name: 'Trousse de couture',
      category: 'Loisirs',
      priceCents: 2100,
      stock: 16,
      description: 'Ciseaux dorés, fil, mètre ruban et aiguilles dans une pochette en coton.',
      photos: ['couture'],
    },
    {
      name: 'Atelier poterie, une place',
      category: 'Cadeaux',
      priceCents: 4500,
      stock: null,
      description:
        'Un samedi matin avec Hugo ou Lina, matériel et cuisson compris. Date à choisir avec nous.',
      photos: ['argile', 'atelier'],
    },
  ],
  posts: [
    {
      title: 'Les paquets cadeaux passent au papier kraft',
      excerpt: 'Moins de plastique, une ficelle de coton et une étiquette à écrire soi-même.',
      cover: 'paquets',
      body: [
        'Nous avons fini les derniers rouleaux brillants. Les paquets sont désormais en kraft recyclé, noués d’une ficelle rouge et blanche.',
        'C’est toujours gratuit, en boutique comme pour les commandes en ligne : indiquez-le nous au moment du retrait.',
      ],
      daysAgo: 2,
    },
    {
      title: 'Une nouvelle fournée de terre cuite',
      excerpt: 'Cruches et coupelles sortent du four de Hugo.',
      cover: 'poteries',
      body: [
        'Hugo travaille depuis le mois dernier une terre plus rouge, cuite sans émail. Les premières cruches sont en rayon, avec un lot de coupelles.',
        'Passez les prendre en main : chaque pièce a ses petites irrégularités.',
      ],
      daysAgo: 11,
    },
    {
      title: 'Atelier poterie : de nouvelles dates',
      excerpt: 'Six places chaque samedi matin, matériel et cuisson compris.',
      cover: 'atelier',
      body: [
        'Les ateliers reprennent autour de la grande table. On y apprend à centrer la terre, à monter un bol et à le décorer.',
        'Les places s’achètent en ligne ou au comptoir, et s’offrent très bien.',
      ],
      daysAgo: 24,
    },
    {
      title: 'Le miel est arrivé',
      excerpt: 'Un miel de fleurs doré, récolté tout près d’ici.',
      cover: 'miel',
      body: [
        'Notre apicultrice vient de déposer ses premiers cartons. Le miel est encore liquide, il cristallisera dans quelques semaines.',
      ],
      daysAgo: 45,
    },
    {
      title: 'Un coin tricot et couture',
      excerpt: 'Laine, aiguilles et petites trousses rejoignent les étagères.',
      cover: 'tricot',
      body: [
        'Vous étiez nombreux à demander de quoi occuper les soirées. Voici deux kits pour débuter, préparés par Lina, avec un patron simple et bien expliqué.',
      ],
      daysAgo: 73,
    },
  ],
  customers: [
    customer('Agathe Perrin', '3 rue du Moulin', '45000', 'Villebourg'),
    customer('Bastien Colin', '27 avenue de la Gare', '45000', 'Villebourg'),
    customer('Chloé Marchand', '12 impasse des Lilas', '45120', 'Saint-Aubin'),
    customer('Damien Fabre', '5 quai des Tanneurs', '45000', 'Villebourg'),
    customer('Elsa Guérin', '41 rue des Potiers', '45000', 'Villebourg'),
    customer('Farid Benali', '9 allée des Érables', '45120', 'Saint-Aubin'),
    customer('Gaëlle Riou', '18 route du Lavoir', '45230', 'Montclair'),
    customer('Henri Dumas', '2 place du Marché', '45000', 'Villebourg'),
    customer('Iris Laurent', '33 rue Haute', '45230', 'Montclair'),
    customer('Joël Caron', '7 chemin des Vignes', '45310', 'Les Essarts'),
    customer('Karine Blanc', '15 rue de la Fontaine', '45000', 'Villebourg'),
    customer('Louis Mercier', '60 boulevard du Parc', '45000', 'Villebourg'),
    customer('Maëlle Tanguy', '4 rue des Écoles', '45310', 'Les Essarts'),
    customer('Noé Schmitt', '22 rue Basse', '45000', 'Villebourg'),
    customer('Odile Renaud', '11 cour des Artisans', '45000', 'Villebourg'),
    customer('Pablo Garcia', '8 rue du Four', '45230', 'Montclair'),
    customer('Rose Nguyen', '19 avenue des Platanes', '45000', 'Villebourg'),
    customer('Samuel Petit', '1 chemin du Gué', '45120', 'Saint-Aubin'),
    customer('Tessa Moreau', '36 rue de la Poste', '45000', 'Villebourg'),
    customer('Yanis Leroy', '14 rue du Verger', '45310', 'Les Essarts'),
  ],
  messages: [
    {
      customer: 4,
      daysAgo: 1,
      text: 'Bonjour, reste-t-il deux places pour l’atelier poterie de samedi prochain ? Merci !',
    },
    {
      customer: 16,
      daysAgo: 2,
      text: 'Bonjour, est-il possible d’ajouter un mot écrit à la main dans ma commande ? C’est pour un anniversaire.',
    },
    {
      customer: 9,
      daysAgo: 3,
      text: 'La plante grasse en pot reviendra-t-elle bientôt ? J’en voudrais trois.',
    },
    {
      customer: 12,
      daysAgo: 8,
      text: 'Merci pour l’envoi très soigné, les confitures sont arrivées intactes.',
    },
    {
      customer: 1,
      daysAgo: 15,
      text: 'Faites-vous des listes de mariage ? Nous aimerions de la vaisselle de Hugo.',
    },
    { customer: 18, daysAgo: 27, text: 'Bonjour, à quelle heure fermez-vous le samedi ?' },
  ],
  pages: ({ pages, photo }) => {
    const { action, ending, services } = LAYOUTS.shop
    return {
      home: [
        createBlock('hero', {
          eyebrow: 'Boutique de créateurs à Villebourg',
          title: 'Façonner. Choisir. Offrir.',
          text: 'Céramique, bougies, papeterie et idées cadeaux, faits à la main près de chez vous. À découvrir sur place, ou à commander en ligne et retirer en boutique.',
          image: photo('hero'),
          layout: 'split',
          facts: [
            { value: '100 km', label: 'de rayon, pas plus' },
            { value: '2 rues', label: 'jusqu’à l’atelier' },
            { value: 'Ouvert', label: 'du mardi au samedi' },
          ],
          primary: link(services, pages.services),
          secondary: link(action, pages.contact),
        }),
        createBlock('collection', { title: services, source: 'SERVICE', limit: 6 }),
        createBlock('products', {
          title: 'Sur les étagères',
          background: 'soft',
          width: 'half',
        }),
        createBlock('hours', { title: 'Horaires', width: 'half' }),
        createBlock('columns', {
          title: 'Fait à deux rues d’ici',
          columns: [
            {
              image: photo('tour-2'),
              body: richTextFrom(
                'Les tasses et les bols sont tournés par Hugo, dans son atelier de la rue des Potiers.',
              ),
            },
            {
              image: photo('tasses'),
              body: richTextFrom(
                'Chaque pièce est unique : la couleur de l’émail varie d’une cuisson à l’autre.',
              ),
            },
          ],
        }),
        createBlock('collection', { title: 'Nouvelles de la boutique', source: 'POST', limit: 3 }),
        createBlock('reviews', { title: 'Ce qu’en disent nos clients' }),
        createBlock('steps', {
          title: 'Comment commander',
          width: 'half',
          items: ORDER_STEPS.map(([title, text, key]) => ({ title, text, image: photo(key) })),
        }),
        createBlock('cta', {
          title: ending,
          text: 'Une question, un cadeau à trouver ? Écrivez-nous, ou passez au 8 place des Tilleuls.',
          primary: link('Envoyer', pages.contact),
          form: true,
          background: 'strong',
          width: 'half',
        }),
      ],
      services: [
        createBlock('collection', { source: 'SERVICE', limit: 40 }),
        createBlock('faq', {
          title: 'Questions fréquentes',
          background: 'soft',
          items: [
            {
              question: 'Peut-on réserver ou commander ?',
              answer:
                'Oui : en ligne, avec retrait en boutique ou livraison, ou par téléphone pour un objet à faire venir.',
            },
            {
              question: 'Quels moyens de paiement acceptez-vous ?',
              answer: 'Carte bancaire et espèces en boutique, carte bancaire en ligne.',
            },
          ],
        }),
        createBlock('cta', { title: ending, primary: link(action, pages.contact) }),
      ],
      about: [
        createBlock('text', {
          body: richTextFrom(
            'L’Atelier des Tilleuls a ouvert sur la place du même nom pour donner une vitrine aux artisans du coin.',
            'Nous vendons peu d’objets, mais nous savons d’où vient chacun et qui l’a fait.',
          ),
        }),
        createBlock('team', { title: 'Qui sommes-nous' }),
        createBlock('cta', { title: 'Passez nous voir', primary: link(action, pages.contact) }),
      ],
      contact: [
        createBlock('contact', { title: 'Coordonnées' }),
        createBlock('hours', { title: 'Horaires' }),
        createBlock('form', { title: 'Nous écrire', background: 'soft' }),
      ],
      legal: [
        createBlock('text', {
          body: {
            type: 'doc',
            content: [
              ...section(
                'Site de démonstration',
                'Ce site montre le CMS Le Nécessaire. Le commerce, les personnes, les avis et les produits sont fictifs, et aucun paiement réel n’est possible. Les photos sont libres de droits (StockSnap et Wikimedia Commons, licence CC0).',
              ),
              ...section(
                'Éditeur du site',
                'L’Atelier des Tilleuls, commerce fictif, 8 place des Tilleuls, 45000 Villebourg.',
              ),
              ...section(
                'Données personnelles',
                'Les messages et les commandes d’essai sont effacés à chaque remise à neuf de la démonstration.',
              ),
              ...section(
                'Cookies',
                'Ce site ne dépose que les cookies du panier et du suivi de commande, aucun de mesure d’audience ni de publicité.',
              ),
            ],
          },
        }),
      ],
    }
  },
})
