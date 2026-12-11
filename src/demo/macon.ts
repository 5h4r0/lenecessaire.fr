import { createBlock } from '@/blocks/registry'
import { richTextFrom } from '@/core/rich-text'
import { LAYOUTS, link, section } from '@/starters/layouts'
import { defineDemo } from './types'

const day = [
  { from: '08:00', to: '12:00' },
  { from: '13:30', to: '18:00' },
]

/** Artisan du bâtiment : site vitrine, sans boutique. Tout est fictif. */
export const MACON = defineDemo({
  id: 'macon',
  trade: 'macon',
  name: 'Martel Maçonnerie',
  tagline: 'On construit pour vous. Aussi, on détruit, parfois, avant.',
  photos: {
    hero: 'Outils de maçon, gants et briques posés sur un plancher',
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
  ],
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
  ],
  projects: [
    {
      title: 'Extension de 25 m² en parpaings et bois',
      excerpt: 'Une pièce de vie ouverte sur le jardin, raccordée à une maison des années 1980.',
      cover: 'chantier',
      body: [
        'Les propriétaires voulaient un séjour plus grand, ouvert sur le jardin. Nous avons coulé les fondations, monté les murs en parpaings et posé la dalle, avant l’intervention du charpentier.',
        'Durée du chantier : six semaines, dont deux de séchage.',
      ],
      images: ['extension', 'gros-oeuvre'],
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
  ],
  products: [],
  pages: ({ pages, photo }) => {
    const { action, ending, steps, services } = LAYOUTS.works
    const quote = link(action, pages.contact)
    return {
      home: [
        createBlock('hero', {
          eyebrow: 'Maçon à Villebourg et dans un rayon de 30 km',
          title: 'Construire, agrandir, rénover.',
          text: 'Gros œuvre, extensions, rénovation de murs anciens et aménagements extérieurs, pour les particuliers et les petits professionnels.',
          image: photo('hero'),
          layout: 'split',
          facts: [
            { value: '2004', label: 'Année de création' },
            { value: '3', label: 'Compagnons' },
            { value: '30 km', label: 'Autour de Villebourg' },
          ],
          primary: quote,
          secondary: link(services, pages.services),
        }),
        createBlock('collection', { title: services, source: 'SERVICE', limit: 6 }),
        createBlock('steps', {
          title: 'Comment se passe un chantier',
          background: 'soft',
          items: steps.map(([title, text]) => ({ title, text })),
        }),
        createBlock('collection', { title: 'Réalisations récentes', source: 'PROJECT', limit: 3 }),
        createBlock('reviews', { title: 'Ils nous ont confié leur chantier' }),
        createBlock('cta', {
          title: ending,
          text: 'Décrivez-nous votre projet : nous vous rappelons sous deux jours ouvrés.',
          primary: quote,
          background: 'strong',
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
                'Ce site montre le CMS Le Nécessaire. L’entreprise, les personnes, les avis, les réalisations et les coordonnées sont fictifs. Les photos sont libres de droits (StockSnap, licence CC0).',
              ),
              ...section(
                'Éditeur du site',
                'Martel Maçonnerie, entreprise fictive, 14 rue des Bâtisseurs, 45000 Villebourg.',
              ),
              ...section(
                'Données personnelles',
                'Les messages envoyés par le formulaire servent uniquement à répondre à votre demande et sont effacés à chaque remise à neuf de la démonstration.',
              ),
              ...section(
                'Cookies',
                'Ce site ne dépose aucun cookie de mesure d’audience ni de publicité.',
              ),
            ],
          },
        }),
      ],
      gallery: [createBlock('collection', { source: 'PROJECT', limit: 60 })],
    }
  },
})
