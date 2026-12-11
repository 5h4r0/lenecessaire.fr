import { createBlock } from '@/blocks/registry'
import type { Block } from '@/blocks/schema'
import { todo } from '@/core/placeholders'
import { richTextFrom } from '@/core/rich-text'
import type { FontKey, StyleKey } from '@/core/theme'
import type { Layout, Trade } from './trades'

type Links = { contact: string; services: string; gallery: string; about: string }

type LayoutInfo = {
  services: string
  gallery: string | null
  action: string
  fonts: [FontKey, FontKey]
  style: StyleKey
  /** Chiffres clés de l'accroche, à remplir par le client : jamais inventés. */
  facts: string[]
  radius: number
  steps: [string, string][]
  questions: string[]
  ending: string
}

export const LAYOUTS: Record<Layout, LayoutInfo> = {
  works: {
    services: 'Nos travaux',
    gallery: 'Réalisations',
    action: 'Demander un devis',
    fonts: ['display', 'humanist'],
    style: 'artisan',
    facts: ['Année de création', 'Personnes dans l’équipe', 'Zone d’intervention'],
    radius: 4,
    steps: [
      ['On échange', 'Vous nous décrivez votre projet, par téléphone ou par message.'],
      ['On se déplace', 'Une visite permet de prendre les mesures et de repérer les contraintes.'],
      ['Vous recevez un devis', 'Les travaux, les matériaux et les délais y sont détaillés.'],
      ['On réalise les travaux', 'Le chantier se termine par un tour complet avec vous.'],
    ],
    questions: [
      'Dans quel secteur intervenez-vous ?',
      'Le devis est-il payant ?',
      'Quelles assurances avez-vous ?',
    ],
    ending: 'Un projet de travaux ?',
  },
  care: {
    services: 'Les soins',
    gallery: null,
    action: 'Prendre rendez-vous',
    fonts: ['humanist', 'humanist'],
    style: 'simple',
    facts: [],
    radius: 18,
    steps: [],
    questions: ['Comment prendre rendez-vous ?', 'Puis-je annuler ou déplacer ?', 'Où se garer ?'],
    ending: 'Envie de venir ?',
  },
  food: {
    services: 'Chez nous',
    gallery: null,
    action: 'Nous contacter',
    fonts: ['serif', 'humanist'],
    style: 'simple',
    facts: [],
    radius: 6,
    steps: [],
    questions: [
      'Faut-il réserver ?',
      'Proposez-vous des plats végétariens ?',
      'Où trouver la liste des allergènes ?',
    ],
    ending: 'On vous garde une place ?',
  },
  service: {
    services: 'Nos services',
    gallery: null,
    action: 'Nous contacter',
    fonts: ['system', 'system'],
    style: 'simple',
    facts: [],
    radius: 10,
    steps: [
      ['Vous nous contactez', 'Par téléphone ou avec le formulaire.'],
      ['On s’accorde', 'Le besoin, la date et le prix sont fixés avant de commencer.'],
      ['On s’en occupe', 'Vous êtes prévenu si quelque chose change.'],
    ],
    questions: ['Quels sont vos délais ?', 'Quels moyens de paiement acceptez-vous ?'],
    ending: 'Besoin de nous ?',
  },
  advice: {
    services: 'Accompagnement',
    gallery: null,
    action: 'Parler de mon projet',
    fonts: ['geometric', 'system'],
    style: 'simple',
    facts: [],
    radius: 8,
    steps: [
      ['Un premier échange', 'Pour comprendre votre situation et vérifier que je peux vous aider.'],
      ['Une proposition écrite', 'Objectif, étapes, calendrier et prix.'],
      ['Le travail en commun', 'Des points réguliers et des résultats visibles.'],
    ],
    questions: ['Comment se passe le premier échange ?', 'Travaillez-vous à distance ?'],
    ending: 'On en parle ?',
  },
  shop: {
    services: 'À découvrir',
    gallery: null,
    action: 'Nous trouver',
    fonts: ['serif', 'system'],
    style: 'simple',
    facts: [],
    radius: 12,
    steps: [],
    questions: ['Peut-on réserver ou commander ?', 'Quels moyens de paiement acceptez-vous ?'],
    ending: 'À bientôt chez nous',
  },
  culture: {
    services: 'Au programme',
    gallery: 'Galerie',
    action: 'Nous écrire',
    fonts: ['geometric', 'humanist'],
    style: 'simple',
    facts: [],
    radius: 0,
    steps: [],
    questions: [],
    ending: 'Une envie, une question ?',
  },
}

/** Bouton vers une page, par identifiant. */
export const link = (label: string, id: string) => ({ label, href: `doc:${id}` })

export function homeBlocks(trade: Trade, links: Links): Block[] {
  const layout = LAYOUTS[trade.layout]
  return [
    createBlock('hero', {
      eyebrow: `${trade.label} à ${todo('votre ville')}`,
      title: trade.headline,
      text: trade.intro,
      primary: link(layout.action, links.contact),
      secondary: link(layout.services, links.services),
      facts: layout.facts.map((label) => ({ value: todo('chiffre'), label })),
      background: 'soft',
    }),
    createBlock('collection', { title: layout.services, source: 'SERVICE', limit: 6 }),
    ...(layout.steps.length > 0
      ? [
          createBlock('steps', {
            background: 'soft',
            items: layout.steps.map(([title, text]) => ({ title, text })),
          }),
        ]
      : []),
    ...(layout.gallery
      ? [createBlock('collection', { title: layout.gallery, source: 'PROJECT', limit: 3 })]
      : []),
    ...(trade.layout === 'food' || trade.layout === 'shop' || trade.layout === 'care'
      ? [createBlock('hours', { title: 'Horaires' })]
      : []),
    createBlock('reviews'),
    createBlock('cta', {
      title: layout.ending,
      text: 'Expliquez-nous en quelques mots ce que vous cherchez.',
      primary: link(layout.action, links.contact),
    }),
  ]
}

export function servicesBlocks(trade: Trade, links: Links): Block[] {
  const layout = LAYOUTS[trade.layout]
  return [
    createBlock('collection', { source: 'SERVICE', limit: 40 }),
    ...(trade.layout === 'care' || trade.layout === 'food'
      ? [
          createBlock('offers', {
            title: trade.layout === 'food' ? 'La carte' : 'Tarifs',
            background: 'soft',
            items: trade.services.map(([name]) => ({ name, price: todo('prix'), text: '' })),
          }),
        ]
      : []),
    ...(layout.questions.length > 0
      ? [
          createBlock('faq', {
            items: layout.questions.map((question) => ({
              question,
              answer: todo('votre réponse'),
            })),
          }),
        ]
      : []),
    createBlock('cta', { title: layout.ending, primary: link(layout.action, links.contact) }),
  ]
}

export const serviceBlocks = (trade: Trade, description: string, links: Links): Block[] => [
  createBlock('text', {
    body: richTextFrom(
      description,
      todo('ce que comprend cette prestation, en deux ou trois phrases'),
    ),
  }),
  createBlock('cta', {
    title: LAYOUTS[trade.layout].ending,
    primary: link(LAYOUTS[trade.layout].action, links.contact),
  }),
]

export const galleryBlocks = (): Block[] => [
  createBlock('collection', { source: 'PROJECT', limit: 60 }),
]

export const projectBlocks = (): Block[] => [
  createBlock('text', {
    body: richTextFrom(todo('le lieu, la demande du client et ce que vous avez fait')),
  }),
  createBlock('gallery', { title: '' }),
]

export const aboutBlocks = (links: Links): Block[] => [
  createBlock('text', {
    body: richTextFrom(
      todo('votre parcours et ce qui vous a amené à ce métier'),
      todo('votre façon de travailler'),
    ),
  }),
  createBlock('team'),
  createBlock('cta', {
    title: 'Faisons connaissance',
    primary: link('Nous écrire', links.contact),
  }),
]

export const contactBlocks = (): Block[] => [
  createBlock('contact', { title: 'Coordonnées' }),
  createBlock('hours', { title: 'Horaires' }),
  createBlock('form', { title: 'Nous écrire', background: 'soft' }),
]

export const legalBlocks = (): Block[] => [
  createBlock('text', {
    body: {
      type: 'doc',
      content: [
        ...section(
          'Éditeur du site',
          todo('raison sociale, forme juridique, capital, adresse et SIRET'),
        ),
        ...section('Responsable de la publication', todo('nom du responsable')),
        ...section('Hébergement', todo("nom, adresse et téléphone de l'hébergeur")),
        ...section(
          'Données personnelles',
          'Les informations envoyées par le formulaire de contact servent uniquement à répondre à votre demande. Vous pouvez demander leur copie, leur correction ou leur suppression.',
          todo('adresse de contact et durée de conservation'),
        ),
        ...section(
          'Cookies',
          'Ce site ne dépose aucun cookie de mesure d’audience ni de publicité. Les vidéos et lecteurs externes ne se chargent qu’après votre clic.',
        ),
      ],
    },
  }),
]

/** Intertitre suivi de paragraphes, pour un bloc de texte. */
export function section(title: string, ...paragraphs: string[]) {
  return [
    {
      type: 'heading' as const,
      attrs: { level: 2 },
      content: [{ type: 'text' as const, text: title }],
    },
    ...richTextFrom(...paragraphs).content,
  ]
}
