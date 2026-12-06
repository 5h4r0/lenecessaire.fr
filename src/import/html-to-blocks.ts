import { type HTMLElement, NodeType, parse } from 'node-html-parser'
import { createBlock } from '@/blocks/registry'
import type { Block } from '@/blocks/schema'
import { isSafeLink, parseEmbed } from '@/core/links'
import {
  plainText,
  type RichMark,
  type RichNode,
  type RichText,
  richTextSchema,
} from '@/core/rich-text'

export type Converters = {
  /** Identifiant du média importé correspondant à une adresse d'image. */
  media: (url: string) => string | null
  /** Adresse interne ou externe réécrite. */
  link: (url: string) => string
  /** Signale ce qui n'a pas pu être repris. */
  report: (problem: string) => void
}

const MARKS: Record<string, RichMark> = {
  STRONG: { type: 'bold' },
  B: { type: 'bold' },
  EM: { type: 'italic' },
  I: { type: 'italic' },
  U: { type: 'underline' },
  S: { type: 'strike' },
  DEL: { type: 'strike' },
}

const INVISIBLE = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE'])
const GROUPS = new Set([
  'DIV',
  'SECTION',
  'ARTICLE',
  'MAIN',
  'HEADER',
  'FOOTER',
  'ASIDE',
  'FIGURE',
  'CENTER',
])

/** Convertit du HTML WordPress en blocs. Rien n'est recopié tel quel. */
export function htmlToBlocks(html: string, convert: Converters): Block[] {
  const blocks: Block[] = []
  let nodes: RichNode[] = []

  const flush = () => {
    const parsed = richTextSchema.safeParse({ type: 'doc', content: nodes } satisfies RichText)
    if (!parsed.success) convert.report('un passage de texte illisible')
    else if (plainText(parsed.data) !== '') blocks.push(createBlock('text', { body: parsed.data }))
    nodes = []
  }
  const push = (block: Block) => {
    flush()
    blocks.push(block)
  }

  function image(element: HTMLElement, caption = '') {
    const source = element.getAttribute('src') ?? ''
    const id = convert.media(source)
    if (id) push(createBlock('image', { image: id, caption: caption.slice(0, 300) }))
    else convert.report(`l'image ${source.slice(0, 120) || 'sans adresse'}`)
  }

  function inline(element: HTMLElement, marks: RichMark[] = []): RichNode[] {
    return element.childNodes.flatMap((child): RichNode[] => {
      if (child.nodeType === NodeType.TEXT_NODE) {
        const text = child.text.replace(/\s+/g, ' ')
        return text === '' ? [] : [{ type: 'text', text, ...(marks.length > 0 ? { marks } : {}) }]
      }
      if (child.nodeType !== NodeType.ELEMENT_NODE) return []
      const node = child as HTMLElement
      if (INVISIBLE.has(node.tagName)) return []
      if (node.tagName === 'BR') return [{ type: 'hardBreak' }]
      if (node.tagName === 'IMG') {
        pendingImages.push(node)
        return []
      }
      const mark = MARKS[node.tagName]
      if (mark && !marks.some((other) => other.type === mark.type))
        return inline(node, [...marks, mark])
      if (node.tagName === 'A') {
        const href = convert.link(node.getAttribute('href') ?? '')
        if (href !== '' && isSafeLink(href) && !marks.some((other) => other.type === 'link'))
          return inline(node, [...marks, { type: 'link', attrs: { href } }])
      }
      return inline(node, marks)
    })
  }

  let pendingImages: HTMLElement[] = []

  function listItems(list: HTMLElement): RichNode[] {
    return list.childNodes
      .filter((child): child is HTMLElement => (child as HTMLElement).tagName === 'LI')
      .map((item) => {
        const nested = item.childNodes.filter((child): child is HTMLElement =>
          ['UL', 'OL'].includes((child as HTMLElement).tagName),
        )
        for (const list of nested) list.remove()
        return {
          type: 'listItem',
          content: [
            { type: 'paragraph', content: inline(item) },
            ...nested.map((child) => listNode(child)),
          ],
        }
      })
  }

  const listNode = (list: HTMLElement): RichNode => ({
    type: list.tagName === 'OL' ? 'orderedList' : 'bulletList',
    content: listItems(list),
  })

  function releaseImages() {
    const images = pendingImages
    pendingImages = []
    for (const item of images) image(item)
  }

  function paragraph(content: RichNode[]) {
    if (content.some((node) => node.type === 'text' && node.text.trim() !== ''))
      nodes.push({ type: 'paragraph', content })
    releaseImages()
  }

  function embed(url: string, caption = ''): boolean {
    const address = url.startsWith('//') ? `https:${url}` : url.replace(/^http:/, 'https:')
    if (!parseEmbed(address)) return false
    push(createBlock('embed', { url: address, caption: caption.slice(0, 300) }))
    return true
  }

  function walk(parent: HTMLElement) {
    for (const child of parent.childNodes) {
      if (child.nodeType === NodeType.TEXT_NODE) {
        const text = child.text.trim()
        if (text === '') continue
        const shortcode = /^\[([a-z][\w-]*)[^\]]*\]/i.exec(text)
        if (shortcode) convert.report(`le code court [${shortcode[1]}]`)
        else if (/^https?:\/\/\S+$/.test(text) && embed(text)) continue
        // Ancien éditeur : les paragraphes sont séparés par une ligne vide.
        else
          for (const part of child.text.split(/\n\s*\n/).filter((part) => part.trim()))
            nodes.push({ type: 'paragraph', content: [{ type: 'text', text: part.trim() }] })
        continue
      }
      if (child.nodeType !== NodeType.ELEMENT_NODE) continue
      element(child as HTMLElement)
    }
  }

  function element(node: HTMLElement) {
    const tag = node.tagName
    if (INVISIBLE.has(tag)) return
    const heading = /^H([1-6])$/.exec(tag)
    if (heading) {
      const level = Math.min(4, Math.max(2, Number(heading[1])))
      nodes.push({ type: 'heading', attrs: { level }, content: inline(node) })
      return releaseImages()
    }
    if (tag === 'UL' || tag === 'OL') {
      const images = node.querySelectorAll('img')
      // Galerie des anciennes versions : une liste d'images.
      if (images.length > 1 && node.text.trim() === '') return gallery(images)
      nodes.push(listNode(node))
      return releaseImages()
    }
    if (tag === 'P') return paragraph(inline(node))
    if (tag === 'BLOCKQUOTE') {
      nodes.push({ type: 'blockquote', content: [{ type: 'paragraph', content: inline(node) }] })
      return releaseImages()
    }
    if (tag === 'HR') return void nodes.push({ type: 'horizontalRule' })
    if (tag === 'IMG') return image(node)
    if (tag === 'IFRAME') {
      const source = node.getAttribute('src') ?? ''
      if (!embed(source)) convert.report(`le contenu intégré ${source.slice(0, 120)}`)
      return
    }
    if (tag === 'TABLE') {
      convert.report('un tableau (son texte est repris en paragraphes)')
      for (const row of node.querySelectorAll('tr')) {
        const cells = row.querySelectorAll('th, td').map((cell) => cell.text.trim())
        const text = cells.filter(Boolean).join(' : ')
        if (text) nodes.push({ type: 'paragraph', content: [{ type: 'text', text }] })
      }
      return
    }
    if (tag === 'FORM')
      return convert.report('un formulaire (à remplacer par le bloc « Formulaire »)')
    if (tag === 'FIGURE') {
      const images = node.querySelectorAll('img')
      const caption = node.querySelector('figcaption')?.text.trim() ?? ''
      if (node.classList.contains('wp-block-embed')) {
        const url =
          node.querySelector('iframe')?.getAttribute('src') ??
          node.querySelector('.wp-block-embed__wrapper')?.text.trim() ??
          ''
        if (!embed(url, caption)) convert.report(`le contenu intégré ${url.slice(0, 120)}`)
        return
      }
      if (images.length > 1) return gallery(images)
      if (images[0]) return image(images[0], caption)
    }
    if (tag === 'VIDEO' || tag === 'AUDIO') return convert.report(`un fichier ${tag.toLowerCase()}`)
    if (GROUPS.has(tag)) return walk(node)
    paragraph(inline({ childNodes: [node] } as unknown as HTMLElement))
  }

  function gallery(images: HTMLElement[]) {
    const ids = images.flatMap((item) => {
      const source = item.getAttribute('src') ?? ''
      const id = convert.media(source)
      if (!id) convert.report(`l'image ${source.slice(0, 120)}`)
      return id ? [id] : []
    })
    if (ids.length > 0) push(createBlock('gallery', { images: [...new Set(ids)] }))
  }

  for (const match of html.matchAll(/<!-- wp:([a-z][\w-]*\/[\w-]+)/g))
    if (!match[1]?.startsWith('core/')) convert.report(`le bloc d'extension ${match[1]}`)

  walk(parse(html, { comment: false }))
  flush()
  return blocks
}
