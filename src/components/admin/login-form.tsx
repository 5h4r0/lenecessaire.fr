'use client'

import Link from 'next/link'
import { useActionState } from 'react'
import { type LoginState, loginAction } from '@/app/manage/actions'

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {})
  return (
    <form action={action} className="stack panel">
      <label className="field">
        E-mail
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state.email}
        />
      </label>
      <label className="field">
        Mot de passe
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {state.needsCode && (
        <label className="field">
          Code de ton application
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={20}
            required
          />
          <small>
            Ressaisis ton mot de passe, puis le code à 6 chiffres. Téléphone perdu ? Saisis un code
            de secours.
          </small>
        </label>
      )}
      {state.error && (
        <p className="alert" role="alert">
          {state.error}
        </p>
      )}
      <button className="primary" type="submit" disabled={pending}>
        {pending ? 'Connexion…' : 'Se connecter'}
      </button>
      <Link href="/manage/forgot">Mot de passe oublié ?</Link>
    </form>
  )
}
