import { Fragment, type ReactNode } from 'react'
import type { RichMark, RichNode, RichText } from '@/core/rich-text'
import type { RenderContext } from './context'
import { resolveHref } from './links'

function applyMark(children: ReactNode, mark: RichMark, ctx: RenderContext): ReactNode {
  if (mark.type === 'bold') return <strong>{children}</strong>
  if (mark.type === 'italic') return <em>{children}</em>
  if (mark.type === 'underline') return <u>{children}</u>
  if (mark.type === 'strike') return <s>{children}</s>
  const href = resolveHref(mark.attrs.href, ctx)
  return href ? <a href={href}>{children}</a> : children
}

function renderNode(node: RichNode, key: number, ctx: RenderContext): ReactNode {
  if (node.type === 'text') {
    const content = (node.marks ?? []).reduce<ReactNode>(
      (children, mark) => applyMark(children, mark, ctx),
      node.text,
    )
    return <Fragment key={key}>{content}</Fragment>
  }
  if (node.type === 'hardBreak') return <br key={key} />
  if (node.type === 'horizontalRule') return <hr key={key} />
  if (!('content' in node) && node.type !== 'paragraph') return null

  const container = node as Extract<RichNode, { content?: RichNode[] }>
  const children = (container.content ?? []).map((child, index) => renderNode(child, index, ctx))
  if (container.type === 'heading') {
    const level = container.attrs?.level ?? 2
    if (level === 3) return <h3 key={key}>{children}</h3>
    if (level === 4) return <h4 key={key}>{children}</h4>
    return <h2 key={key}>{children}</h2>
  }
  const tags = {
    paragraph: 'p',
    bulletList: 'ul',
    orderedList: 'ol',
    listItem: 'li',
    blockquote: 'blockquote',
  } as const
  const Tag = tags[container.type]
  return <Tag key={key}>{children}</Tag>
}

export function RichTextView({ doc, ctx }: { doc: RichText; ctx: RenderContext }) {
  return (
    <div className="rich">{doc.content.map((node, index) => renderNode(node, index, ctx))}</div>
  )
}
