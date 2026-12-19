'use client'

import { type FormEvent, useState } from 'react'
import { createUserAction, removeUserAction } from '@/app/manage/actions'
import { orOffline } from './or-offline'

type User = { id: string; name: string; email: string; role: 'OWNER' | 'EDITOR' }

const ROLES = { OWNER: 'Propriétaire', EDITOR: 'Rédacteur' }

export function UsersPanel({ users, currentId }: { users: User[]; currentId: string }) {
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const result = await orOffline(createUserAction(Object.fromEntries(new FormData(form))))
    setMessage(
      result.ok ? { error: false, text: 'Compte créé.' } : { error: true, text: result.error },
    )
    if (result.ok) form.reset()
  }

  return (
    <>
      <header className="page-title">
        <h1>Comptes</h1>
      </header>
      <ul className="list">
        {users.map((user) => (
          <li key={user.id}>
            <span>
              <strong>{user.name}</strong>
              <small>{user.email}</small>
            </span>
            <span className="status">{ROLES[user.role]}</span>
            {user.id !== currentId &&
              (removing === user.id ? (
                <button type="button" className="danger" onClick={() => removeUserAction(user.id)}>
                  Confirmer
                </button>
              ) : (
                <button type="button" onClick={() => setRemoving(user.id)}>
                  Supprimer
                </button>
              ))}
          </li>
        ))}
      </ul>
      <form className="panel stack" onSubmit={create}>
        <h2>Ajouter un compte</h2>
        <p className="help">
          Un rédacteur modifie les contenus et les horaires, pas les réglages du site.
        </p>
        <label className="field">
          Nom
          <input name="name" required maxLength={100} />
        </label>
        <label className="field">
          E-mail
          <input name="email" type="email" required autoComplete="off" />
        </label>
        <label className="field">
          Mot de passe provisoire
          <input
            name="password"
            type="password"
            required
            minLength={12}
            autoComplete="new-password"
          />
          <small>12 caractères au moins. La personne le changera dans « Mon compte ».</small>
        </label>
        <label className="field">
          Rôle
          <select name="role" defaultValue="EDITOR">
            <option value="EDITOR">Rédacteur</option>
            <option value="OWNER">Propriétaire</option>
          </select>
        </label>
        {message && (
          <p className={message.error ? 'alert' : 'success'} role="status">
            {message.text}
          </p>
        )}
        <div>
          <button type="submit" className="primary">
            Créer le compte
          </button>
        </div>
      </form>
    </>
  )
}
