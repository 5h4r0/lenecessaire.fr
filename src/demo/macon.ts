import { createBlock } from '@/blocks/registry'
import { richTextFrom } from '@/core/rich-text'
import { LAYOUTS, link, section } from '@/starters/layouts'
import { customer } from './sales'
import { BLUEPRINT_THEME } from './theme'
import { defineDemo } from './types'

const day = [
  { from: '08:00', to: '12:00' },
  { from: '13:30', to: '18:00' },
]

/** Une photo par étape : échange, visite, devis, travaux. */
const STEP_PHOTOS = ['trousse', 'niveau', 'plans', 'mortier'] as const

/** Artisan du bâtiment : style Plan, avec un petit comptoir de matériaux. Tout est fictif. */
export const MACON = defineDemo({
  id: 'macon',
  trade: 'macon',
  name: 'Martel Maçonnerie',
  tagline: 'On construit pour vous. Aussi, on détruit, parfois, avant.',
  photos: {
    hero: 'Maçon casqué, plans à la main, devant une maison en construction',
    trousse: 'Outils de maçon, gants et briques posés sur un plancher',
    villa: 'Maison contemporaine avec terrasse et muret en béton clair',
    briques: 'Mur de briques anciennes aux teintes variées',
    buse: 'Buses en béton brut',
    niveau: 'Deux mains posent un niveau à bulle sur une dalle',
    'gros-oeuvre': 'Mur en parpaings monté sous un bardage en bois',
    chantier: 'Grue et échafaudage sur un chantier',
    extension: 'Maison contemporaine en béton et bardage bois',
    renovation: 'Mur en pierre claire avec une petite fenêtre fleurie',
    pierre: 'Mur de pierres sèches sombres',
    moellons: 'Mur en moellons rejointoyé',
    terrasse: 'Terrasse en béton avec deux fauteuils de jardin',
    'terrasse-2': 'Terrasse en bois avec table et banc',
    mortier: 'Main gantée qui prépare le mortier',
    plans: 'Deux personnes en gilet de chantier relisent des plans',
    ceinture: 'Ceinture porte-outils d’un ouvrier',
    outils: 'Outils anciens rangés sur un établi',
    'tuiles-plates': 'Tuiles plates anciennes couvertes de lichen',
    'tuiles-rondes': 'Tuiles rondes aux tons orangés, en rangs serrés',
    'tuiles-ecaille': 'Petites tuiles en écaille, du rose au brun',
    'paves-beton': 'Pavés en béton rectangulaires et hexagonaux',
    'paves-granit': 'Pavés de granit gris le long d’un trottoir',
    'briques-neuves': 'Tas de briques rouges',
    planches: 'Planches de bois grisées par le temps',
    parquet: 'Lames de bois aux teintes brun-rouge',
    'bois-debout': 'Blocs de bois empilés, vus en bout',
    parement: 'Mur en pierres grises régulières',
    metre: 'Mètre ruban rouge à manivelle',
    gants: 'Gant de travail gris et jaune fluorescent',
    boulon: 'Gros boulon en acier posé sur du bois',
    cles: 'Clés plates anciennes accrochées à une planche',
    rabot: 'Rabot et copeaux de bois',
    'outils-anciens': 'Haches, marteaux et gants de cuir posés sur une table',
    pelles: 'Deux pelles à main, l’une jaune, l’autre usée',
    pelleteuse: 'Pelleteuse orange sur un terrain en chantier',
    echafaudage: 'Ouvrier casqué au pied d’un échafaudage',
    escalier: 'Escalier courbe en béton clair',
    'mur-briques': 'Mur de briques rouges aux joints épais',
    allee: 'Allée de jardin droite sous une arche',
  },
  business: {
    address: '14 rue des Bâtisseurs',
    postalCode: '45000',
    city: 'Villebourg',
    phone: '01 99 00 45 12',
    legalName: 'Martel Maçonnerie (entreprise fictive)',
    siret: '',
  },
  hours: {
    week: [day, day, day, day, day, [], []],
    note: 'Visites de chantier le samedi matin, sur rendez-vous.',
  },
  team: [
    {
      name: 'Antoine Martel',
      role: 'Gérant et maçon',
      bio: 'Il fait les devis, suit chaque chantier et met encore la main au mortier.',
      photo: 'mortier',
    },
    {
      name: 'Inès Bouvier',
      role: 'Cheffe de chantier',
      bio: 'Elle organise les équipes, les livraisons et le planning avec vous.',
      photo: 'plans',
    },
    {
      name: 'Karim Haddad',
      role: 'Maçon',
      bio: 'Spécialiste de la pierre : reprises, joints à la chaux et murs de jardin.',
      photo: 'ceinture',
    },
  ],
  reviews: [
    {
      author: 'Claire D.',
      text: 'Devis clair, chantier propre et terminé à la date prévue. L’extension est exactement celle des plans.',
    },
    {
      author: 'Marc et Sophie L.',
      text: 'Notre vieux mur menaçait de tomber. Il a été repris pierre par pierre, on ne voit pas la différence avec l’ancien.',
    },
    {
      author: 'Jean-Paul R.',
      text: 'Toujours joignables, et de bons conseils pour la terrasse. On les rappellera pour le garage.',
    },
    {
      author: 'Amel T.',
      text: 'La cour pavée est magnifique, et elle ne retient plus l’eau après la pluie.',
    },
    {
      author: 'Didier F.',
      text: 'J’ai trouvé au dépôt les mêmes tuiles que celles de ma grange. On m’a aidé à charger.',
    },
    {
      author: 'Copropriété des Remparts',
      text: 'Ravalement suivi de près, avec un point chaque vendredi. Aucune mauvaise surprise sur la facture.',
    },
  ],
  theme: BLUEPRINT_THEME,
  shop: { enabled: true, pickup: true, shipping: false },
  services: [
    {
      title: 'Construction et gros œuvre',
      excerpt: 'Fondations, dalles, murs porteurs et élévations, selon les plans de votre projet.',
      cover: 'gros-oeuvre',
      body: [
        'Nous réalisons le gros œuvre de maisons individuelles et de petits bâtiments : terrassement, fondations, dalle, murs en parpaings ou en briques, linteaux et chaînages.',
        'Le chantier suit les plans de votre architecte ou de votre constructeur. Avant de commencer, nous vérifions avec vous l’accès, les raccordements et le calendrier.',
      ],
    },
    {
      title: 'Extension et surélévation',
      excerpt: 'Une pièce de plus, un garage ou un étage, raccordés à la maison existante.',
      cover: 'extension',
      body: [
        'Une extension doit se raccorder proprement à l’existant : fondations adaptées au terrain, liaison des murs, étanchéité de la jonction.',
        'Nous vous aidons à préparer le dossier pour la mairie (déclaration préalable ou permis de construire) et coordonnons les autres corps de métier si vous le souhaitez.',
      ],
    },
    {
      title: 'Rénovation de maçonnerie',
      excerpt: 'Reprise de murs, ouvertures, joints et réparation de fissures après diagnostic.',
      cover: 'renovation',
      body: [
        'Fissures, joints creusés, pierres descellées : chaque désordre a une cause. Nous la cherchons avant de réparer, pour ne pas refaire le travail dans deux ans.',
        'Sur les murs anciens, nous travaillons à la chaux, qui laisse respirer la pierre, et nous réutilisons les matériaux d’origine autant que possible.',
      ],
    },
    {
      title: 'Aménagements extérieurs',
      excerpt: 'Murets, terrasses, escaliers, clôtures et allées.',
      cover: 'terrasse',
      body: [
        'Une terrasse ou un muret se prépare comme une maison : un bon support, l’écoulement de l’eau et des matériaux qui supportent le gel.',
        'Béton désactivé, dalles, pierre ou bois sur plots : nous vous montrons des exemples avant de choisir.',
      ],
    },
    {
      title: 'Terrassement',
      excerpt: 'Décaissement, tranchées et préparation du terrain.',
      cover: 'pelleteuse',
      body: [
        'Avant de construire, il faut un sol prêt : décapage de la terre végétale, fouilles, tranchées pour les réseaux et évacuation des déblais.',
        'Nous repérons les réseaux enterrés avant le premier coup de pelle.',
      ],
    },
    {
      title: 'Façades et ravalement',
      excerpt: 'Nettoyage, réparation et enduit, échafaudage compris.',
      cover: 'echafaudage',
      body: [
        'Une façade protège la maison. Nous la nettoyons, reprenons les fissures et posons un enduit adapté au mur, à la chaux sur les murs anciens.',
      ],
    },
    {
      title: 'Escaliers en béton',
      excerpt: 'Droits ou courbes, coulés sur place.',
      cover: 'escalier',
      body: [
        'Nous traçons l’escalier en grandeur réelle sur le mur avant de coffrer : vous voyez la pente et la place qu’il prend avant de décider.',
      ],
    },
    {
      title: 'Pavage et allées',
      excerpt: 'Cours, allées et bordures en pierre ou en béton.',
      cover: 'paves-granit',
      body: [
        'Un pavage tient par ce qu’on ne voit pas : un fond bien compacté, une légère pente et des bordures solides.',
        'Nous posons du neuf ou des pavés de récupération.',
      ],
    },
  ],
  projects: [
    {
      title: 'Extension de 25 m² en parpaings et bois',
      excerpt: 'Une pièce de vie ouverte sur le jardin, raccordée à une maison des années 1980.',
      cover: 'villa',
      body: [
        'Les propriétaires voulaient un séjour plus grand, ouvert sur le jardin. Nous avons coulé les fondations, monté les murs en parpaings et posé la dalle, avant l’intervention du charpentier.',
        'Durée du chantier : six semaines, dont deux de séchage.',
      ],
      images: ['extension', 'chantier', 'gros-oeuvre'],
    },
    {
      title: 'Mur de pierre repris à l’identique',
      excerpt: 'Un mur de clôture ancien, démonté et remonté avec ses propres pierres.',
      cover: 'moellons',
      body: [
        'Le mur penchait sur la rue après de fortes pluies. Nous l’avons démonté sur huit mètres, en numérotant les pierres, puis remonté à la chaux sur une nouvelle fondation.',
      ],
      images: ['renovation', 'pierre', 'outils'],
    },
    {
      title: 'Terrasse et muret de jardin',
      excerpt: 'Une terrasse en béton de 30 m² et un muret qui sert de banc.',
      cover: 'terrasse-2',
      body: [
        'Le terrain était en pente : un muret retient la terre et sert de banc. La terrasse, légèrement inclinée, renvoie l’eau vers le jardin.',
      ],
      images: ['terrasse'],
    },
    {
      title: 'Allée de jardin et arche',
      excerpt: 'Vingt mètres d’allée stabilisée entre deux massifs.',
      cover: 'allee',
      body: [
        'L’ancienne allée disparaissait sous l’herbe. Nous avons décaissé, posé une bordure discrète et un sol stabilisé qui laisse passer l’eau.',
      ],
      images: ['allee', 'paves-beton'],
    },
    {
      title: 'Cour pavée de granit',
      excerpt: 'Une cour de 60 m² en pavés de récupération.',
      cover: 'paves-granit',
      body: [
        'Les pavés viennent d’une rue refaite par la commune voisine. Ils ont été triés, puis posés en rangs, avec une pente vers la grille.',
      ],
      images: ['paves-granit', 'pelleteuse'],
    },
    {
      title: 'Escalier courbe en béton',
      excerpt: 'Un escalier coulé en une seule fois, sans joint visible.',
      cover: 'escalier',
      body: [
        'Le coffrage a demandé six jours, le coulage une matinée. Le béton est resté brut, simplement poncé.',
      ],
      images: ['escalier', 'plans'],
    },
    {
      title: 'Ravalement d’un immeuble',
      excerpt: 'Trois étages, une façade sur rue et une sur cour.',
      cover: 'echafaudage',
      body: [
        'Après le nettoyage, plusieurs linteaux se sont révélés abîmés. Ils ont été repris avant l’enduit, avec l’accord de la copropriété.',
        'Durée du chantier : sept semaines.',
      ],
      images: ['echafaudage', 'chantier'],
    },
    {
      title: 'Mur de briques rejointoyé',
      excerpt: 'Des joints refaits à la main sur un ancien atelier.',
      cover: 'mur-briques',
      body: [
        'Les joints partaient en poussière. Nous les avons creusés, puis refaits à la chaux, dans la teinte d’origine.',
      ],
      images: ['mur-briques', 'briques'],
    },
  ],
  products: [
    {
      name: 'Briques anciennes triées, lot de 50',
      category: 'Matériaux',
      priceCents: 6500,
      stock: 14,
      description:
        'Briques pleines récupérées sur nos chantiers, nettoyées et triées à la main. Les teintes varient d’un lot à l’autre.\n\nÀ retirer au dépôt.',
      photos: ['briques'],
    },
    {
      name: 'Moellons de pierre, le m²',
      category: 'Matériaux',
      priceCents: 4800,
      stock: 30,
      description: 'Pierres à bâtir pour mur ou muret, en épaisseurs de 15 à 25 cm.',
      photos: ['pierre'],
    },
    {
      name: 'Pavés de récupération, le m²',
      category: 'Matériaux',
      priceCents: 5400,
      stock: 22,
      description: 'Pavés anciens pour une allée ou une bordure. Faces usées, bords francs.',
      photos: ['moellons'],
    },
    {
      name: 'Buse en béton, diamètre 80 cm',
      category: 'Matériaux',
      priceCents: 7200,
      stock: 5,
      description: 'Élément en béton brut pour un puisard ou une grande jardinière.',
      photos: ['buse'],
    },
    {
      name: 'Niveau à bulle de maçon, 80 cm',
      category: 'Outillage',
      priceCents: 3900,
      stock: 9,
      description: 'Le modèle que nous utilisons tous les jours : corps en aluminium, deux fioles.',
      photos: ['niveau'],
    },
    {
      name: 'Trousse du petit maçon',
      category: 'Outillage',
      priceCents: 8900,
      stock: 3,
      description: 'Massette, ciseau de briqueteur et gants en cuir pour les reprises à la maison.',
      photos: ['trousse'],
    },
    {
      name: 'Briques rouges neuves, lot de 100',
      category: 'Matériaux',
      priceCents: 8900,
      stock: 18,
      description: 'Briques pleines 22 × 10,5 × 5 cm, pour un muret, un barbecue ou une reprise.',
      photos: ['briques-neuves'],
    },
    {
      name: 'Tuiles plates anciennes, lot de 50',
      category: 'Couverture',
      priceCents: 7500,
      stock: 12,
      description: 'Récupérées sur une grange. Triées et sondées une par une.',
      photos: ['tuiles-plates'],
    },
    {
      name: 'Tuiles rondes, lot de 40',
      category: 'Couverture',
      priceCents: 6800,
      stock: 9,
      description: 'Terre cuite aux tons mêlés, pour une petite toiture ou un faîtage de mur.',
      photos: ['tuiles-rondes'],
    },
    {
      name: 'Tuiles écaille, le m²',
      category: 'Couverture',
      priceCents: 5900,
      stock: 25,
      description: 'Petites tuiles arrondies. Comptez environ 60 tuiles au mètre carré.',
      photos: ['tuiles-ecaille'],
    },
    {
      name: 'Pavés en béton, le m²',
      category: 'Matériaux',
      priceCents: 2600,
      stock: 45,
      description: 'Rectangulaires ou hexagonaux, 6 cm d’épaisseur. Passage de voiture possible.',
      photos: ['paves-beton'],
    },
    {
      name: 'Pavés de granit, le m²',
      category: 'Matériaux',
      priceCents: 7900,
      stock: 16,
      description: 'Pavés gris 14 × 14 cm, issus d’anciennes rues.',
      photos: ['paves-granit'],
    },
    {
      name: 'Pierres de parement, le m²',
      category: 'Matériaux',
      priceCents: 5200,
      stock: 20,
      description: 'Pierres grises sciées au dos, pour habiller un mur intérieur ou extérieur.',
      photos: ['parement'],
    },
    {
      name: 'Planches de grange, le m²',
      category: 'Bois',
      priceCents: 4400,
      stock: 7,
      description: 'Bois grisé naturellement, brossé. Largeurs mélangées de 12 à 20 cm.',
      photos: ['planches'],
    },
    {
      name: 'Lames de plancher anciennes, le m²',
      category: 'Bois',
      priceCents: 6200,
      stock: 8,
      description: 'Pin ancien aux tons chauds, déclouté et trié. Longueurs de 1 à 2,5 m.',
      photos: ['parquet'],
    },
    {
      name: 'Pavés de bois debout, lot de 30',
      category: 'Bois',
      priceCents: 4900,
      stock: 6,
      description: 'Anciens pavés d’atelier en chêne. Très beaux en dessus de table ou en bordure.',
      photos: ['bois-debout'],
    },
    {
      name: 'Mètre ruban à manivelle, 20 m',
      category: 'Outillage',
      priceCents: 2700,
      stock: 11,
      description: 'Boîtier fermé, crochet en bout de ruban. Pour les cours et les jardins.',
      photos: ['metre'],
    },
    {
      name: 'Gants de chantier haute visibilité',
      category: 'Outillage',
      priceCents: 1400,
      stock: 34,
      description: 'Paume en cuir, manchette fluorescente. Tailles 8 à 11, à préciser au retrait.',
      photos: ['gants'],
    },
    {
      name: 'Boulons d’ancrage, lot de 4',
      category: 'Outillage',
      priceCents: 1900,
      stock: 28,
      description: 'Acier zingué, écrous et rondelles fournis. Pour fixer un poteau ou une poutre.',
      photos: ['boulon'],
    },
    {
      name: 'Jeu de clés anciennes',
      category: 'Outillage',
      priceCents: 4500,
      stock: 0,
      description:
        'Six clés à frapper, dérouillées et huilées. Vendu, un autre jeu est en préparation.',
      photos: ['cles'],
    },
    {
      name: 'Petit rabot de menuisier',
      category: 'Outillage',
      priceCents: 5500,
      stock: 4,
      description: 'Fer affûté, semelle redressée : prêt à servir.',
      photos: ['rabot'],
    },
    {
      name: 'Lot d’outils anciens',
      category: 'Outillage',
      priceCents: 9500,
      stock: 1,
      description:
        'Haches, marteaux et pinces d’un ancien atelier. Pièce unique, vendue en un seul lot.',
      photos: ['outils-anciens'],
    },
    {
      name: 'Pelles à main, lot de 2',
      category: 'Outillage',
      priceCents: 1600,
      stock: 15,
      description: 'Une neuve et une qui a déjà vécu. Parfaites pour gâcher de petites quantités.',
      photos: ['pelles'],
    },
  ],
  posts: [
    {
      title: 'Un nouveau lot de tuiles au comptoir',
      excerpt: 'Tuiles plates, rondes et en écaille, triées et prêtes à partir.',
      cover: 'tuiles-plates',
      body: [
        'Nous avons démonté une grange et gardé tout ce qui pouvait resservir. Les tuiles ont été sondées une par une.',
        'Pensez à venir avec une photo ou une tuile de chez vous : la teinte change beaucoup d’un toit à l’autre.',
      ],
      daysAgo: 3,
    },
    {
      title: 'Fissure dans un mur : quand s’inquiéter ?',
      excerpt: 'Trois questions à se poser avant d’appeler un maçon.',
      cover: 'mur-briques',
      body: [
        'Une fissure fine et ancienne est souvent sans gravité. Elle mérite un avis si elle s’élargit, si on peut y glisser une pièce de monnaie ou si elle traverse le mur.',
        'Un trait de crayon daté à chaque bout suffit pour voir si elle avance.',
      ],
      daysAgo: 16,
    },
    {
      title: 'Une mini-pelle rejoint l’équipe',
      excerpt: 'Les petits terrassements se font désormais sans sous-traitant.',
      cover: 'pelleteuse',
      body: [
        'Les délais raccourcissent pour les tranchées, les allées et les petites fondations, et vous gardez le même interlocuteur du début à la fin.',
      ],
      daysAgo: 34,
    },
    {
      title: 'La cour pavée est terminée',
      excerpt: 'Soixante mètres carrés de granit, posés en trois semaines.',
      cover: 'paves-granit',
      body: [
        'Le chantier est visible dans nos réalisations. Il reste quelques mètres carrés de pavés, disponibles au comptoir.',
      ],
      daysAgo: 58,
    },
    {
      title: 'Pourquoi nous gardons les vieux matériaux',
      excerpt: 'Ils sont solides, beaux, et déjà là.',
      cover: 'outils-anciens',
      body: [
        'Une brique de cent ans a déjà prouvé qu’elle tenait. La trier prend du temps, mais évite d’en fabriquer une nouvelle.',
        'C’est ainsi qu’est né le comptoir des matériaux, ouvert à tous aux heures du dépôt.',
      ],
      daysAgo: 90,
    },
  ],
  customers: [
    customer('Alain Besson', '6 rue des Carriers', '45000', 'Villebourg'),
    customer('Brigitte Noël', '17 rue du Pont', '45000', 'Villebourg'),
    customer('Cédric Vidal', '3 chemin de la Plaine', '45120', 'Saint-Aubin'),
    customer('Delphine Aubry', '48 rue Haute', '45230', 'Montclair'),
    customer('Étienne Gros', '10 route de la Forêt', '45310', 'Les Essarts'),
    customer('Fatou Diallo', '25 rue des Jardins', '45000', 'Villebourg'),
    customer('Gérard Masson', '1 hameau du Bas', '45310', 'Les Essarts'),
    customer('Hélène Royer', '13 rue Neuve', '45000', 'Villebourg'),
    customer('Ismaël Costa', '29 avenue de la Gare', '45000', 'Villebourg'),
    customer('Jeanne Picard', '8 rue de l’Église', '45120', 'Saint-Aubin'),
    customer('Kevin Roche', '52 rue du Stade', '45000', 'Villebourg'),
    customer('Laure Bertin', '4 allée des Chênes', '45230', 'Montclair'),
    customer('Mathieu Leduc', '21 rue des Tisserands', '45000', 'Villebourg'),
    customer('Nora Haddou', '16 place du Marché', '45000', 'Villebourg'),
    customer('Olivier Simon', '35 route du Lavoir', '45230', 'Montclair'),
    customer('Patricia Klein', '7 rue des Prés', '45120', 'Saint-Aubin'),
    customer('Quentin Arnaud', '2 impasse du Puits', '45000', 'Villebourg'),
    customer('Rachel Meunier', '44 boulevard du Parc', '45000', 'Villebourg'),
    customer('Sylvain Hubert', '9 chemin des Vignes', '45310', 'Les Essarts'),
    customer('Valérie Joly', '31 rue de la Fontaine', '45000', 'Villebourg'),
  ],
  messages: [
    {
      customer: 3,
      daysAgo: 1,
      text: 'Bonjour, je voudrais un devis pour une terrasse d’environ 25 m² à Montclair. Le terrain est presque plat.',
    },
    {
      customer: 13,
      daysAgo: 2,
      text: 'Bonjour, une fissure est apparue au-dessus de ma porte d’entrée. Pouvez-vous passer la voir ?',
    },
    {
      customer: 6,
      daysAgo: 3,
      text: 'Il me faudrait 12 m² de lames de plancher. Aurez-vous bientôt la quantité ?',
    },
    { customer: 10, daysAgo: 9, text: 'Merci pour les briques, tout était prêt à mon arrivée.' },
    {
      customer: 17,
      daysAgo: 18,
      text: 'Intervenez-vous pour refaire une allée de 15 mètres, avec une petite pente ?',
    },
    { customer: 0, daysAgo: 31, text: 'Faut-il un permis pour une extension de 18 m² ?' },
  ],
  pages: ({ pages, photo }) => {
    const { action, ending, steps, services } = LAYOUTS.works
    const quote = link(action, pages.contact)
    return {
      home: [
        createBlock('hero', {
          eyebrow: 'Maçon à Villebourg et dans un rayon de 30 km',
          title: 'Construire. Agrandir. Rénover.',
          text: 'Gros œuvre, extensions, rénovation de murs anciens et aménagements extérieurs, pour les particuliers et les petits professionnels.',
          image: photo('hero'),
          layout: 'split',
          facts: [
            { value: '30 km', label: 'autour de Villebourg' },
            { value: '2004', label: 'première pierre' },
            { value: '3', label: 'compagnons' },
          ],
          primary: link('Estimer un projet', pages.contact),
          secondary: link(services, pages.services),
        }),
        createBlock('collection', { title: 'Les expertises', source: 'SERVICE', limit: 4 }),
        createBlock('products', {
          title: 'Le comptoir des matériaux',
          background: 'soft',
          width: 'half',
        }),
        createBlock('collection', {
          title: 'Derniers chantiers',
          source: 'PROJECT',
          limit: 3,
          width: 'half',
        }),
        createBlock('collection', { title: 'Conseils et nouvelles', source: 'POST', limit: 3 }),
        createBlock('steps', {
          title: 'Comment se passe un chantier',
          width: 'half',
          items: steps.map(([title, text], index) => ({
            title,
            text,
            image: photo(STEP_PHOTOS[index] ?? 'outils'),
          })),
        }),
        createBlock('cta', {
          title: ending,
          text: 'Décrivez-nous votre projet : nous vous répondons sous deux jours ouvrés.',
          primary: link('Demander une estimation', pages.contact),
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
              question: 'Dans quel secteur intervenez-vous ?',
              answer:
                'À Villebourg et dans un rayon d’environ 30 km. Au-delà, demandez-nous : cela dépend de la taille du chantier.',
            },
            {
              question: 'Le devis est-il payant ?',
              answer: 'Non. La visite et le devis sont gratuits et ne vous engagent à rien.',
            },
            {
              question: 'Quelles assurances avez-vous ?',
              answer:
                'Une assurance décennale et une responsabilité civile professionnelle. Leurs attestations sont jointes à chaque devis.',
            },
          ],
        }),
        createBlock('cta', { title: ending, primary: quote }),
      ],
      about: [
        createBlock('text', {
          body: richTextFrom(
            'Martel Maçonnerie est une petite équipe de trois personnes. Nous préférons peu de chantiers bien suivis à beaucoup de chantiers menés à distance.',
            'Chaque projet commence par une visite, et chaque chantier se termine par un tour complet avec vous. Entre les deux, vous avez un seul interlocuteur, qui répond au téléphone.',
          ),
        }),
        createBlock('image', {
          image: photo('outils'),
          caption: 'L’atelier, où se préparent les chantiers.',
          size: 'wide',
        }),
        createBlock('team', { title: 'L’équipe' }),
        createBlock('reviews', { title: 'Ils nous ont confié leur chantier' }),
        createBlock('cta', {
          title: 'Faisons connaissance',
          primary: link('Nous écrire', pages.contact),
        }),
      ],
      contact: [
        createBlock('contact', { title: 'Coordonnées' }),
        createBlock('hours', { title: 'Horaires' }),
        createBlock('form', {
          title: 'Demander un devis',
          text: 'Indiquez la nature des travaux, la commune et, si possible, des dimensions approximatives.',
          background: 'soft',
        }),
      ],
      legal: [
        createBlock('text', {
          body: {
            type: 'doc',
            content: [
              ...section(
                'Site de démonstration',
                'Ce site montre le CMS Le Nécessaire. L’entreprise, les personnes, les avis, les réalisations et les coordonnées sont fictifs, et aucun paiement réel n’est possible. Les photos sont libres de droits (StockSnap et Wikimedia Commons, licence CC0).',
              ),
              ...section(
                'Éditeur du site',
                'Martel Maçonnerie, entreprise fictive, 14 rue des Bâtisseurs, 45000 Villebourg.',
              ),
              ...section(
                'Données personnelles',
                'Les messages envoyés par le formulaire servent uniquement à répondre à votre demande. Messages et commandes d’essai sont effacés à chaque remise à neuf de la démonstration.',
              ),
              ...section(
                'Cookies',
                'Ce site ne dépose que les cookies du panier et du suivi de commande, aucun de mesure d’audience ni de publicité.',
              ),
            ],
          },
        }),
      ],
      gallery: [createBlock('collection', { source: 'PROJECT', limit: 60 })],
    }
  },
})
