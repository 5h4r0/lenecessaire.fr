'use client'

import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react'
import { useId, useState } from 'react'
import type { Field } from '@/blocks/registry'
import { emptyRichText, type RichText } from '@/core/rich-text'
import { useEditorData } from './editor-data'
import { LinkInput } from './link-input'
import { MediaPicker, MediaThumb } from './media-picker'
import { RichEditor } from './rich-editor'

type Values = Record<string, unknown>
type FieldProps<F extends Field = Field> = {
  field: F
  value: unknown
  onChange: (value: unknown) => void
}

type FormProps = { fields: Field[]; values: Values; onChange: (values: Values) => void }

export function FieldsForm({ fields, values, onChange }: FormProps) {
  return (
    <div className="stack">
      {fields.map((field) => (
        <FieldInput
          key={field.name}
          field={field}
          value={values[field.name]}
          onChange={(value) => onChange({ ...values, [field.name]: value })}
        />
      ))}
    </div>
  )
}

function FieldInput({ field, value, onChange }: FieldProps) {
  const id = useId()
  if (field.kind === 'list') return <ListInput field={field} value={value} onChange={onChange} />
  if (field.kind === 'media' || field.kind === 'mediaList')
    return <MediaInput field={field} value={value} onChange={onChange} />
  if (field.kind === 'link')
    return <LinkInput label={field.label} value={(value as string) ?? ''} onChange={onChange} />
  if (field.kind === 'button') {
    const button = (value as { label: string; href: string } | undefined) ?? { label: '', href: '' }
    return (
      <fieldset className="group">
        <legend>{field.label}</legend>
        <label className="field">
          Texte du bouton
          <input
            value={button.label}
            maxLength={80}
            onChange={(e) => onChange({ ...button, label: e.target.value })}
          />
        </label>
        {button.label && (
          <LinkInput
            label="Vers"
            value={button.href}
            onChange={(href) => onChange({ ...button, href })}
          />
        )}
      </fieldset>
    )
  }
  if (field.kind === 'rich')
    return (
      <div className="field">
        <span>{field.label}</span>
        <RichEditor
          label={field.label}
          value={(value as RichText) ?? emptyRichText()}
          onChange={onChange}
        />
      </div>
    )
  if (field.kind === 'toggle')
    return (
      <label className="toggle">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(e.target.checked)}
        />
        {field.label}
      </label>
    )
  return (
    <div className="field">
      <label htmlFor={id}>{field.label}</label>
      {field.kind === 'textarea' && (
        <textarea
          id={id}
          rows={4}
          value={(value as string) ?? ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      {field.kind === 'text' && (
        <input id={id} value={(value as string) ?? ''} onChange={(e) => onChange(e.target.value)} />
      )}
      {field.kind === 'number' && (
        <input
          id={id}
          type="number"
          min={field.min}
          max={field.max}
          value={(value as number) ?? field.min}
          onChange={(e) => {
            const number = Math.round(Number(e.target.value))
            onChange(
              Math.min(
                field.max,
                Math.max(field.min, Number.isFinite(number) ? number : field.min),
              ),
            )
          }}
        />
      )}
      {field.kind === 'select' && (
        <select
          id={id}
          value={(value as string) ?? field.options[0]?.[0]}
          onChange={(e) => onChange(e.target.value)}
        >
          {field.options.map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
      )}
      {field.hint && <small>{field.hint}</small>}
    </div>
  )
}

type MediaField = Extract<Field, { accept: unknown }>

function MediaInput({ field, value, onChange }: FieldProps<MediaField>) {
  const { media, remember } = useEditorData()
  const [open, setOpen] = useState(false)
  const multiple = field.kind === 'mediaList'
  const ids = multiple ? ((value as string[]) ?? []) : value ? [value as string] : []

  function move(index: number, step: number) {
    const next = [...ids]
    const [item] = next.splice(index, 1)
    next.splice(index + step, 0, item as string)
    onChange(next)
  }

  return (
    <div className="field">
      <span>{field.label}</span>
      {ids.length > 0 && (
        <ul className="picked">
          {ids.map((id, index) => {
            const item = media[id]
            return (
              <li key={id}>
                {item ? <MediaThumb media={item} /> : <span className="thumb-icon">?</span>}
                <span>{item?.name ?? 'Fichier supprimé'}</span>
                {multiple && (
                  <>
                    <button
                      type="button"
                      className="icon"
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                      aria-label="Monter"
                    >
                      <ArrowUp size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon"
                      disabled={index === ids.length - 1}
                      onClick={() => move(index, 1)}
                      aria-label="Descendre"
                    >
                      <ArrowDown size={16} aria-hidden="true" />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  className="icon"
                  aria-label="Retirer"
                  onClick={() => onChange(multiple ? ids.filter((other) => other !== id) : null)}
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <button type="button" onClick={() => setOpen(true)}>
        {multiple ? 'Ajouter' : ids.length > 0 ? 'Remplacer' : 'Choisir'}
      </button>
      {open && (
        <MediaPicker
          accept={field.accept}
          multiple={multiple}
          onClose={() => setOpen(false)}
          onPick={(picked) => {
            remember(picked)
            const added = picked.map((item) => item.id)
            onChange(multiple ? [...new Set([...ids, ...added])] : added[0])
            setOpen(false)
          }}
        />
      )}
    </div>
  )
}

type ListField = Extract<Field, { kind: 'list' }>

const emptyValue = (field: Field): unknown => {
  if (field.kind === 'rich') return emptyRichText()
  if (field.kind === 'media') return null
  if (field.kind === 'mediaList' || field.kind === 'list') return []
  if (field.kind === 'toggle') return false
  if (field.kind === 'button') return { label: '', href: '' }
  return ''
}

function ListInput({ field, value, onChange }: FieldProps<ListField>) {
  const items = (value as Values[]) ?? []
  // L'élément ouvert suit ses déplacements ; la clé change avec lui pour que
  // l'éditeur de texte se recharge avec le bon contenu.
  const [open, setOpen] = useState<number | null>(items.length === 1 ? 0 : null)
  const [generation, setGeneration] = useState(0)

  function move(index: number, step: number) {
    const next = [...items]
    const [item] = next.splice(index, 1)
    next.splice(index + step, 0, item as Values)
    onChange(next)
    setOpen(index + step)
    setGeneration((n) => n + 1)
  }

  const titleOf = (item: Values, index: number) =>
    [item.title, item.name, item.question, item.author, item.label].find(
      (text) => typeof text === 'string' && text !== '',
    ) ?? `${field.item} ${index + 1}`

  return (
    <fieldset className="group">
      <legend>{field.label}</legend>
      {items.map((item, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: la génération force le rechargement
        <div className="list-item" key={`${generation}-${index}`}>
          <div className="row">
            <button
              type="button"
              className="list-title"
              aria-expanded={open === index}
              onClick={() => setOpen(open === index ? null : index)}
            >
              {String(titleOf(item, index))}
            </button>
            <button
              type="button"
              className="icon"
              disabled={index === 0}
              onClick={() => move(index, -1)}
              aria-label="Monter"
            >
              <ArrowUp size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon"
              disabled={index === items.length - 1}
              onClick={() => move(index, 1)}
              aria-label="Descendre"
            >
              <ArrowDown size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="icon"
              aria-label="Supprimer"
              onClick={() => {
                onChange(items.filter((_, other) => other !== index))
                setOpen(null)
                setGeneration((n) => n + 1)
              }}
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div>
          {open === index && (
            <FieldsForm
              fields={field.fields}
              values={item}
              onChange={(next) => onChange(items.map((other, i) => (i === index ? next : other)))}
            />
          )}
        </div>
      ))}
      {items.length < (field.max ?? 40) && (
        <button
          type="button"
          onClick={() => {
            onChange([
              ...items,
              Object.fromEntries(field.fields.map((f) => [f.name, emptyValue(f)])),
            ])
            setOpen(items.length)
          }}
        >
          <Plus size={16} aria-hidden="true" /> {field.item}
        </button>
      )}
    </fieldset>
  )
}
