'use client'

import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  ArrowLeft,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Monitor,
  Pencil,
  Plus,
  Redo2,
  Smartphone,
  Trash2,
  Undo2,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { type CSSProperties, useEffect, useMemo, useState } from 'react'
import { publishAction, saveDraftAction } from '@/app/manage/actions'
import type { RenderContext } from '@/blocks/context'
import { BLOCK_TYPES, BLOCKS, createBlock, type Field } from '@/blocks/registry'
import type { Block, BlockType, DocumentContent } from '@/blocks/schema'
import { BlockView, pairBlocks, type Side } from '@/blocks/views'
import { findPlaceholders } from '@/core/placeholders'
import { siteClass, themeVariables } from '@/core/theme'
import { Dialog } from './dialog'
import { useEditorData } from './editor-data'
import { FieldsForm } from './fields'
import { orOffline } from './or-offline'
import { PageSettings, type PageSettingsData } from './page-settings'
import { useAutosave } from './use-autosave'
import { useHistory } from './use-history'
import { type VersionSummary, VersionsPanel } from './versions-panel'

type Draft = { title: string; content: DocumentContent }

type Props = {
  id: string
  revision: number
  initial: Draft
  online: boolean
  path: string
  backHref: string
  context: RenderContext
  versions: VersionSummary[]
  settings: PageSettingsData
}

const BACKGROUND: Field = {
  kind: 'select',
  name: 'background',
  label: 'Fond',
  options: [
    ['plain', 'Uni'],
    ['soft', 'Teinté'],
    ['strong', 'Couleur principale'],
  ],
}

const WIDTH: Field = {
  kind: 'select',
  name: 'width',
  label: 'Largeur du bloc',
  hint: 'Deux blocs en demi-largeur qui se suivent se placent côte à côte sur grand écran.',
  options: [
    ['full', 'Toute la page'],
    ['half', 'Demi-largeur'],
  ],
}

const GROUPS = ['Essentiel', 'Présentation', 'Mon activité', 'Médias'] as const

export function PageEditor(props: Props) {
  const { id, context, path, backHref, versions, settings } = props
  const { media } = useEditorData()
  const router = useRouter()
  const history = useHistory<Draft>(props.initial)
  const draft = history.value
  const { blocks } = draft.content
  const [selected, setSelected] = useState<string | null>(null)
  const [tab, setTab] = useState<'block' | 'page' | 'versions'>('page')
  const [adding, setAdding] = useState(false)
  const [mobile, setMobile] = useState(false)
  const [online, setOnline] = useState(props.online)
  const [publishing, setPublishing] = useState(false)
  const [notice, setNotice] = useState<{ error: boolean; text: string } | null>(null)

  const { state, flush } = useAutosave(
    draft,
    props.revision,
    (value, revision) => saveDraftAction({ id, revision, ...value }),
    // Next.js garde les pages déjà vues : « Précédent » rouvrirait l'ancien texte, dont
    // l'enregistrement serait ensuite refusé.
    router.refresh,
  )

  const ctx = useMemo<RenderContext>(
    () => ({ ...context, media: { ...context.media, ...media } }),
    [context, media],
  )
  const placeholders = useMemo(() => findPlaceholders([draft.title, draft.content]).length, [draft])
  const sides = useMemo(() => pairBlocks(blocks, ctx), [blocks, ctx])
  const current = blocks.find((block) => block.id === selected) ?? null

  const setBlocks = (update: (blocks: Block[]) => Block[], merge = false) =>
    history.set(
      (d) => ({ ...d, content: { ...d.content, blocks: update(d.content.blocks) } }),
      merge,
    )

  function select(blockId: string) {
    setSelected(blockId)
    setTab('block')
  }

  function add(type: BlockType) {
    const block = createBlock(type)
    const index = blocks.findIndex((other) => other.id === selected)
    setBlocks((list) => list.toSpliced(index === -1 ? list.length : index + 1, 0, block))
    select(block.id)
    setAdding(false)
  }

  function duplicate(block: Block) {
    const copy = { ...structuredClone(block), id: crypto.randomUUID() }
    setBlocks((list) =>
      list.toSpliced(list.findIndex((other) => other.id === block.id) + 1, 0, copy),
    )
    select(copy.id)
  }

  function remove(blockId: string) {
    setBlocks((list) => list.filter((block) => block.id !== blockId))
    setSelected(null)
    setTab('page')
    setNotice({ error: false, text: 'Bloc supprimé. « Annuler » le fait revenir.' })
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    setBlocks((list) => {
      const index = (blockId: unknown) => list.findIndex((block) => block.id === blockId)
      return arrayMove(list, index(active.id), index(over.id))
    })
  }

  async function publish(at?: string) {
    setPublishing(true)
    setNotice(null)
    if (await flush()) {
      const result = await orOffline(publishAction({ id, at }))
      if (result.ok) {
        setOnline(true)
        setNotice({ error: false, text: at ? 'Publication programmée.' : 'C’est en ligne.' })
      } else setNotice({ error: true, text: result.error })
    }
    setPublishing(false)
  }

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'z') return
      // Dans un champ, l'annulation du navigateur ou de l'éditeur de texte prime.
      if ((event.target as HTMLElement).closest('input, textarea, [contenteditable]')) return
      event.preventDefault()
      if (event.shiftKey) history.redo()
      else history.undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [history.redo, history.undo])

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const status = {
    saved: 'Enregistré',
    pending: 'Modifications en cours…',
    saving: 'Enregistrement…',
    error: 'Non enregistré',
  }[state.kind]

  return (
    <div className="editor">
      <header className="editor-bar">
        <Link href={backHref} className="button icon" aria-label="Retour à la liste">
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <input
          className="editor-title"
          aria-label="Titre de la page"
          value={draft.title}
          maxLength={200}
          onChange={(event) => history.set((d) => ({ ...d, title: event.target.value }), true)}
        />
        <span className={`save-state save-${state.kind}`} role="status">
          {status}
        </span>
        <div className="row">
          <button
            type="button"
            className="icon"
            onClick={history.undo}
            disabled={!history.canUndo}
            aria-label="Annuler"
          >
            <Undo2 size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon"
            onClick={history.redo}
            disabled={!history.canRedo}
            aria-label="Rétablir"
          >
            <Redo2 size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon"
            aria-pressed={mobile}
            onClick={() => setMobile(!mobile)}
            aria-label="Aperçu mobile"
          >
            {mobile ? (
              <Monitor size={18} aria-hidden="true" />
            ) : (
              <Smartphone size={18} aria-hidden="true" />
            )}
          </button>
          {online && (
            <a className="button" href={path} target="_blank" rel="noopener">
              Voir
            </a>
          )}
          <button type="button" className="primary" onClick={() => publish()} disabled={publishing}>
            {publishing ? 'Publication…' : 'Publier'}
          </button>
        </div>
      </header>

      {state.kind === 'error' && (
        <p className="alert" role="alert">
          {state.message}
        </p>
      )}
      {notice && (
        <p className={notice.error ? 'alert' : 'success'} role={notice.error ? 'alert' : 'status'}>
          {notice.text}
        </p>
      )}

      <div className="editor-body">
        <div className="canvas">
          <div
            className={`${siteClass(ctx.settings.theme)} canvas-page${mobile ? ' canvas-mobile' : ''}`}
            style={themeVariables(ctx.settings.theme) as CSSProperties}
          >
            <DndContext
              id="blocks"
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={onDragEnd}
            >
              <SortableContext
                items={blocks.map((block) => block.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="flow">
                  {blocks.map((block) => (
                    <CanvasBlock
                      key={block.id}
                      block={block}
                      ctx={ctx}
                      side={sides.get(block.id)}
                      selected={block.id === selected}
                      onSelect={() => select(block.id)}
                      onDuplicate={() => duplicate(block)}
                      onRemove={() => remove(block.id)}
                      onToggle={() =>
                        setBlocks((list) =>
                          list.map((other) =>
                            other.id === block.id ? { ...other, hidden: !other.hidden } : other,
                          ),
                        )
                      }
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
            {blocks.length === 0 && (
              <p className="hint">Cette page est vide. Ajoute un premier bloc.</p>
            )}
          </div>
          <button type="button" className="primary canvas-add" onClick={() => setAdding(true)}>
            <Plus size={18} aria-hidden="true" /> Ajouter un bloc
          </button>
        </div>

        <aside className="inspector">
          <div className="tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'block'}
              onClick={() => setTab('block')}
            >
              Bloc
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'page'}
              onClick={() => setTab('page')}
            >
              Page
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'versions'}
              onClick={() => setTab('versions')}
            >
              Versions
            </button>
          </div>
          <div className="inspector-body">
            {tab === 'block' &&
              (current ? (
                <>
                  <h2>{BLOCKS[current.type].label}</h2>
                  <FieldsForm
                    key={`${current.id}-${history.generation}`}
                    fields={[...BLOCKS[current.type].fields, BACKGROUND, WIDTH]}
                    values={current}
                    onChange={(values) =>
                      setBlocks(
                        (list) =>
                          list.map((other) =>
                            other.id === current.id ? (values as Block) : other,
                          ),
                        true,
                      )
                    }
                  />
                </>
              ) : (
                <p className="empty">Clique sur un bloc de la page pour le modifier.</p>
              ))}
            {tab === 'page' && (
              <PageSettings
                id={id}
                data={settings}
                path={path}
                online={online}
                placeholders={placeholders}
                demo={ctx.settings.demo}
                content={draft.content}
                onContent={(content) => history.set((d) => ({ ...d, content }), true)}
                onSchedule={publish}
                onOffline={() => setOnline(false)}
                flush={flush}
              />
            )}
            {tab === 'versions' && <VersionsPanel id={id} versions={versions} online={online} />}
          </div>
        </aside>
      </div>

      {adding && (
        <Dialog title="Ajouter un bloc" onClose={() => setAdding(false)} side>
          {GROUPS.map((group) => (
            <section key={group}>
              <h3>{group}</h3>
              <div className="block-choices">
                {BLOCK_TYPES.filter((type) => BLOCKS[type].group === group).map((type) => (
                  <button type="button" key={type} onClick={() => add(type)}>
                    <strong>{BLOCKS[type].label}</strong>
                    <small>{BLOCKS[type].help}</small>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </Dialog>
      )}
    </div>
  )
}

type CanvasBlockProps = {
  block: Block
  ctx: RenderContext
  side: Side | undefined
  selected: boolean
  onSelect: () => void
  onDuplicate: () => void
  onRemove: () => void
  onToggle: () => void
}

function CanvasBlock({
  block,
  ctx,
  side,
  selected,
  onSelect,
  onDuplicate,
  onRemove,
  onToggle,
}: CanvasBlockProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: block.id })
  const { label } = BLOCKS[block.type]
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: raccourci souris ; le bouton « Modifier » sert au clavier
    // biome-ignore lint/a11y/useKeyWithClickEvents: idem
    <div
      ref={setNodeRef}
      className={`canvas-block${side ? ' side' : ''}${selected ? ' is-selected' : ''}${block.hidden ? ' is-hidden' : ''}${isDragging ? ' is-dragging' : ''}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      onClick={onSelect}
      data-block={block.type}
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: empêche seulement la sélection au clic */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: idem */}
      <div className="block-tools admin-ui" onClick={(event) => event.stopPropagation()}>
        <button
          type="button"
          className="icon"
          ref={setActivatorNodeRef}
          {...attributes}
          {...listeners}
          aria-label={`Déplacer ${label}`}
        >
          <GripVertical size={17} aria-hidden="true" />
        </button>
        <button type="button" onClick={onSelect} aria-label={`Modifier ${label}`}>
          <Pencil size={15} aria-hidden="true" /> {label}
        </button>
        <button
          type="button"
          className="icon"
          onClick={onDuplicate}
          aria-label={`Dupliquer ${label}`}
        >
          <Copy size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="icon"
          onClick={onToggle}
          aria-label={block.hidden ? `Afficher ${label}` : `Masquer ${label}`}
        >
          {block.hidden ? (
            <EyeOff size={16} aria-hidden="true" />
          ) : (
            <Eye size={16} aria-hidden="true" />
          )}
        </button>
        <button type="button" className="icon" onClick={onRemove} aria-label={`Supprimer ${label}`}>
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </div>
      <div inert>
        <BlockView block={block} ctx={ctx} side={side} />
      </div>
    </div>
  )
}
