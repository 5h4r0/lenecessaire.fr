import { emptyRichText } from '@/core/rich-text'
import { type Block, type BlockType, blockSchema } from './schema'

/** Description d'un champ : le formulaire d'édition est généré à partir d'elle. */
export type Field =
  | {
      kind: 'text' | 'textarea' | 'rich' | 'link' | 'toggle'
      name: string
      label: string
      hint?: string
    }
  | { kind: 'number'; name: string; label: string; min: number; max: number; hint?: string }
  | { kind: 'button'; name: string; label: string; hint?: string }
  | { kind: 'media' | 'mediaList'; name: string; label: string; accept: MediaAccept; hint?: string }
  | { kind: 'select'; name: string; label: string; options: [string, string][]; hint?: string }
  | {
      kind: 'list'
      name: string
      label: string
      item: string
      max?: number
      fields: Field[]
      hint?: string
    }

export type MediaAccept = 'IMAGE' | 'AUDIO' | 'VIDEO' | 'PDF'

export type BlockDefinition = {
  label: string
  help: string
  group: 'Essentiel' | 'Médias' | 'Présentation' | 'Mon activité'
  fields: Field[]
  defaults?: Record<string, unknown>
}

const title: Field = { kind: 'text', name: 'title', label: 'Titre' }
const text: Field = { kind: 'textarea', name: 'text', label: 'Texte' }
const button = (name: string, label: string): Field => ({ kind: 'button', name, label })
const image = (name = 'image', label = 'Image'): Field => ({
  kind: 'media',
  name,
  label,
  accept: 'IMAGE',
})

export const BLOCKS: Record<BlockType, BlockDefinition> = {
  hero: {
    label: "Bandeau d'accueil",
    help: 'Le haut de page : accroche, image et bouton.',
    group: 'Essentiel',
    fields: [
      { kind: 'text', name: 'eyebrow', label: 'Petit texte au-dessus' },
      title,
      text,
      image(),
      button('primary', 'Bouton principal'),
      button('secondary', 'Second bouton'),
      {
        kind: 'select',
        name: 'layout',
        label: 'Disposition',
        options: [
          ['split', 'Texte et image côte à côte'],
          ['cover', 'Image en fond'],
          ['center', 'Texte centré'],
        ],
      },
      {
        kind: 'list',
        name: 'facts',
        label: 'Chiffres clés',
        item: 'Chiffre',
        max: 4,
        hint: 'Des faits vérifiables, comme « 2004 » et « Année de création ». Jamais de note ou de label inventé.',
        fields: [
          { kind: 'text', name: 'value', label: 'Chiffre' },
          { kind: 'text', name: 'label', label: 'Ce qu’il mesure' },
        ],
      },
    ],
    defaults: { title: 'Un titre clair' },
  },
  text: {
    label: 'Texte',
    help: 'Paragraphes, titres, listes et liens.',
    group: 'Essentiel',
    fields: [{ kind: 'rich', name: 'body', label: 'Texte' }],
    defaults: { body: emptyRichText() },
  },
  columns: {
    label: 'Colonnes',
    help: 'Une à trois colonnes, avec ou sans image.',
    group: 'Essentiel',
    fields: [
      title,
      {
        kind: 'list',
        name: 'columns',
        label: 'Colonnes',
        item: 'Colonne',
        max: 3,
        fields: [image(), { kind: 'rich', name: 'body', label: 'Texte' }],
      },
    ],
    defaults: {
      columns: [
        { image: null, body: emptyRichText() },
        { image: null, body: emptyRichText() },
      ],
    },
  },
  cta: {
    label: "Appel à l'action",
    help: 'Une phrase forte et un bouton.',
    group: 'Essentiel',
    fields: [
      title,
      text,
      button('primary', 'Bouton principal'),
      button('secondary', 'Second bouton'),
      {
        kind: 'toggle',
        name: 'form',
        label: 'Formulaire court à la place du bouton principal',
        hint: 'Le nom du bouton principal reste celui du bouton d’envoi.',
      },
    ],
    defaults: { title: 'Parlons de votre projet', background: 'strong' },
  },
  image: {
    label: 'Image',
    help: 'Une image et sa légende.',
    group: 'Médias',
    fields: [
      image(),
      { kind: 'text', name: 'caption', label: 'Légende' },
      {
        kind: 'select',
        name: 'size',
        label: 'Largeur',
        options: [
          ['normal', 'Normale'],
          ['wide', 'Large'],
          ['full', 'Toute la largeur'],
        ],
      },
    ],
  },
  gallery: {
    label: 'Galerie',
    help: 'Plusieurs photos en grille.',
    group: 'Médias',
    fields: [title, { kind: 'mediaList', name: 'images', label: 'Photos', accept: 'IMAGE' }],
  },
  slider: {
    label: 'Slider',
    help: 'Des images à faire défiler.',
    group: 'Médias',
    fields: [title, { kind: 'mediaList', name: 'images', label: 'Images', accept: 'IMAGE' }],
  },
  video: {
    label: 'Vidéo',
    help: 'Un fichier vidéo de ta médiathèque.',
    group: 'Médias',
    fields: [
      { kind: 'media', name: 'media', label: 'Vidéo', accept: 'VIDEO' },
      { kind: 'text', name: 'caption', label: 'Légende' },
    ],
  },
  audio: {
    label: 'Audio',
    help: 'Un morceau ou un enregistrement.',
    group: 'Médias',
    fields: [title, { kind: 'media', name: 'media', label: 'Fichier audio', accept: 'AUDIO' }],
  },
  embed: {
    label: 'YouTube, Vimeo, SoundCloud',
    help: "Rien n'est chargé chez eux avant le clic du visiteur.",
    group: 'Médias',
    fields: [
      { kind: 'text', name: 'url', label: 'Adresse à coller' },
      { kind: 'text', name: 'caption', label: 'Légende' },
    ],
  },
  pdf: {
    label: 'Document PDF',
    help: 'Un document à ouvrir ou télécharger.',
    group: 'Médias',
    fields: [title, text, { kind: 'media', name: 'media', label: 'PDF', accept: 'PDF' }],
  },
  faq: {
    label: 'Questions fréquentes',
    help: 'Des réponses à déplier.',
    group: 'Présentation',
    fields: [
      title,
      {
        kind: 'list',
        name: 'items',
        label: 'Questions',
        item: 'Question',
        fields: [
          { kind: 'text', name: 'question', label: 'Question' },
          { kind: 'textarea', name: 'answer', label: 'Réponse' },
        ],
      },
    ],
    defaults: { title: 'Questions fréquentes', items: [{ question: '', answer: '' }] },
  },
  steps: {
    label: 'Étapes',
    help: 'Le déroulé de ton travail.',
    group: 'Présentation',
    fields: [
      title,
      {
        kind: 'list',
        name: 'items',
        label: 'Étapes',
        item: 'Étape',
        max: 12,
        fields: [title, text, image('image', 'Photo (facultative)')],
      },
    ],
    defaults: { title: 'Comment ça se passe', items: [{ title: '', text: '' }] },
  },
  cards: {
    label: 'Cartes',
    help: 'Des points forts ou des rubriques.',
    group: 'Présentation',
    fields: [
      title,
      { kind: 'textarea', name: 'intro', label: 'Introduction' },
      {
        kind: 'list',
        name: 'items',
        label: 'Cartes',
        item: 'Carte',
        fields: [title, text, image(), button('button', 'Bouton')],
      },
    ],
    defaults: { items: [{ title: '', text: '' }] },
  },
  offers: {
    label: 'Offres et tarifs',
    help: 'Des formules, une carte ou une grille de prix.',
    group: 'Présentation',
    fields: [
      title,
      { kind: 'textarea', name: 'intro', label: 'Introduction' },
      {
        kind: 'list',
        name: 'items',
        label: 'Offres',
        item: 'Offre',
        fields: [
          { kind: 'text', name: 'name', label: 'Nom' },
          {
            kind: 'text',
            name: 'price',
            label: 'Prix',
            hint: 'Par exemple « 45 € » ou « Sur devis ».',
          },
          text,
          { kind: 'textarea', name: 'features', label: 'Contenu', hint: 'Une ligne par élément.' },
          { kind: 'toggle', name: 'highlighted', label: 'Mettre en avant' },
          button('button', 'Bouton'),
        ],
      },
    ],
    defaults: { title: 'Tarifs', items: [{ name: '' }] },
  },
  collection: {
    label: 'Prestations, réalisations, actualités',
    help: 'La liste se met à jour toute seule.',
    group: 'Mon activité',
    fields: [
      title,
      {
        kind: 'select',
        name: 'source',
        label: 'Afficher',
        options: [
          ['SERVICE', 'Mes prestations'],
          ['PROJECT', 'Mes réalisations'],
          ['POST', 'Mes actualités'],
        ],
      },
      { kind: 'number', name: 'limit', label: 'Nombre maximum', min: 1, max: 60 },
    ],
  },
  products: {
    label: 'Produits de la boutique',
    help: 'Une rangée de produits en vente. Visible si la boutique est ouverte.',
    group: 'Mon activité',
    fields: [title, { kind: 'number', name: 'limit', label: 'Nombre maximum', min: 1, max: 24 }],
    defaults: { title: 'La boutique' },
  },
  team: {
    label: 'Équipe',
    help: 'Les personnes saisies dans « Mon activité ».',
    group: 'Mon activité',
    fields: [title],
    defaults: { title: "L'équipe" },
  },
  reviews: {
    label: 'Avis',
    help: 'Les avis saisis dans « Mon activité ».',
    group: 'Mon activité',
    fields: [title],
    defaults: { title: 'Ils nous ont fait confiance' },
  },
  hours: {
    label: 'Horaires',
    help: 'Les horaires saisis dans « Mon activité ».',
    group: 'Mon activité',
    fields: [title],
    defaults: { title: 'Horaires' },
  },
  contact: {
    label: 'Coordonnées',
    help: 'Adresse, téléphone et e-mail.',
    group: 'Mon activité',
    fields: [title, { kind: 'toggle', name: 'showMapLink', label: 'Lien vers la carte' }],
    defaults: { title: 'Nous trouver' },
  },
  form: {
    label: 'Formulaire de contact',
    help: 'Les messages arrivent dans « Messages ».',
    group: 'Mon activité',
    fields: [title, text],
    defaults: { title: 'Nous écrire' },
  },
  buy: {
    label: "Bouton d'achat",
    help: 'Vers un lien de paiement Stripe.',
    group: 'Mon activité',
    fields: [
      { kind: 'text', name: 'name', label: 'Article' },
      { kind: 'text', name: 'price', label: 'Prix affiché' },
      text,
      image(),
      { kind: 'text', name: 'label', label: 'Texte du bouton' },
      { kind: 'text', name: 'url', label: 'Lien de paiement Stripe' },
    ],
  },
}

export const BLOCK_TYPES = Object.keys(BLOCKS) as BlockType[]

export function createBlock(type: BlockType, values: Record<string, unknown> = {}): Block {
  return blockSchema.parse({
    ...structuredClone(BLOCKS[type].defaults ?? {}),
    ...values,
    id: crypto.randomUUID(),
    type,
  })
}
