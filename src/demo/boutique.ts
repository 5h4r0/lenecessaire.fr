import { createBlock } from '@/blocks/registry'
import { richTextFrom } from '@/core/rich-text'
import { LAYOUTS, link, section } from '@/starters/layouts'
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
      photos: ['cadeau'],
    },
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
                'Ce site montre le CMS Le Nécessaire. Le commerce, les personnes, les avis et les produits sont fictifs, et aucun paiement réel n’est possible. Les photos sont libres de droits (StockSnap, licence CC0).',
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
