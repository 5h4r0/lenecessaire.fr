'use client'

import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import { Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Quote } from 'lucide-react'
import { useState } from 'react'
import { isSafeLink } from '@/core/links'
import { type RichText, richTextSchema } from '@/core/rich-text'
import { Dialog } from './dialog'
import { LinkInput } from './link-input'

type Props = { value: RichText; onChange: (value: RichText) => void; label: string }

export function RichEditor({ value, onChange, label }: Props) {
  const [link, setLink] = useState<string | null>(null)
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3, 4] },
        code: false,
        codeBlock: false,
        trailingNode: false,
        link: {
          openOnClick: false,
          isAllowedUri: (url) => isSafeLink(url),
          protocols: ['doc', 'media'],
        },
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class: 'rich-input',
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': label,
      },
    },
    onUpdate: ({ editor }) => {
      // Passe par le schéma : seuls les éléments autorisés sortent de l'éditeur.
      const parsed = richTextSchema.safeParse(editor.getJSON())
      if (parsed.success) onChange(parsed.data)
    },
  })
  const active = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive('bold') ?? false,
      italic: editor?.isActive('italic') ?? false,
      h2: editor?.isActive('heading', { level: 2 }) ?? false,
      h3: editor?.isActive('heading', { level: 3 }) ?? false,
      bullet: editor?.isActive('bulletList') ?? false,
      ordered: editor?.isActive('orderedList') ?? false,
      quote: editor?.isActive('blockquote') ?? false,
      link: editor?.isActive('link') ?? false,
    }),
  })
  if (!editor) return <div className="rich-input">Chargement…</div>

  const tools = [
    {
      label: 'Gras',
      icon: Bold,
      on: active?.bold,
      run: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: 'Italique',
      icon: Italic,
      on: active?.italic,
      run: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: 'Titre',
      icon: Heading2,
      on: active?.h2,
      run: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: 'Sous-titre',
      icon: Heading3,
      on: active?.h3,
      run: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    {
      label: 'Liste',
      icon: List,
      on: active?.bullet,
      run: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: 'Liste numérotée',
      icon: ListOrdered,
      on: active?.ordered,
      run: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      label: 'Citation',
      icon: Quote,
      on: active?.quote,
      run: () => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      label: 'Lien',
      icon: Link2,
      on: active?.link,
      run: () => setLink((editor.getAttributes('link').href as string) ?? ''),
    },
  ]

  function applyLink() {
    const chain = editor?.chain().focus().extendMarkRange('link')
    if (link) chain?.setLink({ href: link }).run()
    else chain?.unsetLink().run()
    setLink(null)
  }

  return (
    <div className="rich-editor">
      <div className="toolbar" role="toolbar" aria-label="Mise en forme">
        {tools.map(({ label: name, icon: Icon, on, run }) => (
          <button
            type="button"
            key={name}
            className="icon"
            aria-label={name}
            title={name}
            aria-pressed={on ?? false}
            // Garde le curseur dans le texte : sinon les lettres tapées juste après se perdent.
            onMouseDown={(event) => event.preventDefault()}
            onClick={run}
          >
            <Icon size={17} aria-hidden="true" />
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
      {link !== null && (
        <Dialog title="Lien" onClose={() => setLink(null)}>
          <LinkInput label="Vers" value={link} onChange={setLink} />
          <p className="help">Sélectionne d'abord le texte qui portera le lien.</p>
          <div className="dialog-actions">
            <button
              type="button"
              className="primary"
              disabled={!isSafeLink(link)}
              onClick={applyLink}
            >
              {link ? 'Appliquer' : 'Retirer le lien'}
            </button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
