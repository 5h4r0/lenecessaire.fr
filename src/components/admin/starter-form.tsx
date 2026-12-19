'use client'

import { type FormEvent, useState } from 'react'
import { applyStarterAction } from '@/app/manage/actions'
import { orOffline } from './or-offline'

type Option = { id: string; label: string; family: string; colors: [string, string, string] }
type Props = { name: string; replacing: boolean; trades: Option[] }

export function StarterForm({ name, replacing, trades }: Props) {
  const [trade, setTrade] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const families = [...new Set(trades.map((item) => item.family))]

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    const result = await orOffline(
      applyStarterAction({
        trade,
        name: form.get('name'),
        demo: form.get('demo') === 'on',
      }),
    )
    if (result.ok) return window.location.assign('/manage')
    setError(result.error)
    setBusy(false)
  }

  return (
    <form className="stack" onSubmit={submit}>
      <p className="help">
        Le site arrive avec ses pages, son menu et ses textes d'exemple, à remplacer ensuite.
      </p>
      {families.map((family) => (
        <fieldset className="group" key={family}>
          <legend>{family}</legend>
          <div className="trades">
            {trades
              .filter((item) => item.family === family)
              .map((item) => (
                <label key={item.id} className="trade">
                  <input
                    type="radio"
                    name="trade"
                    value={item.id}
                    required
                    checked={trade === item.id}
                    onChange={() => setTrade(item.id)}
                  />
                  <span
                    className="swatch"
                    style={{
                      background: `linear-gradient(90deg, ${item.colors[0]} 60%, ${item.colors[1]} 60%)`,
                    }}
                  />
                  {item.label}
                </label>
              ))}
          </div>
        </fieldset>
      ))}
      <label className="field">
        Nom du site
        <input name="name" required maxLength={100} defaultValue={name} />
      </label>
      <label className="toggle">
        <input type="checkbox" name="demo" defaultChecked />
        Site de démonstration, publié tout de suite avec un bandeau
      </label>
      {replacing && (
        <p className="warning">
          Les pages de la démonstration actuelle seront définitivement remplacées.
        </p>
      )}
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      <div>
        <button type="submit" className="primary" disabled={busy || !trade}>
          {busy ? 'Création…' : replacing ? 'Remplacer la démonstration' : 'Créer le site'}
        </button>
      </div>
    </form>
  )
}
