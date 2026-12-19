'use client'

import Link from 'next/link'
import { type FormEvent, useState } from 'react'
import { forgotPasswordAction, resetPasswordAction } from '@/app/manage/actions'
import { orOffline } from './or-offline'

export function ForgotForm() {
  const [email, setEmail] = useState('')
  const [step, setStep] = useState<'email' | 'code' | 'done'>('email')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    const result =
      step === 'email'
        ? await orOffline(forgotPasswordAction(email))
        : await orOffline(
            resetPasswordAction({
              email,
              code: form.get('code'),
              password: form.get('password'),
            }),
          )
    setBusy(false)
    if (!result.ok) return setError(result.error)
    setStep(step === 'email' ? 'code' : 'done')
  }

  if (step === 'done')
    return (
      <div className="stack panel">
        <p className="success" role="status">
          Ton mot de passe est changé.
        </p>
        <Link href="/manage/login">Se connecter</Link>
      </div>
    )

  return (
    <form key={step} className="stack panel" onSubmit={submit}>
      {step === 'email' ? (
        <label className="field">
          E-mail
          <input
            type="email"
            autoComplete="username"
            required
            maxLength={300}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <small>Tu vas recevoir un code à recopier ici.</small>
        </label>
      ) : (
        <>
          <p role="status">
            Si un compte existe pour {email}, un code vient d'y être envoyé. Pense à regarder dans
            les indésirables.
          </p>
          <label className="field">
            Code reçu par e-mail
            <input
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={20}
              required
            />
          </label>
          <label className="field">
            Nouveau mot de passe
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              maxLength={200}
              required
            />
            <small>12 caractères au moins. Tu devras te reconnecter partout.</small>
          </label>
        </>
      )}
      {error && (
        <p className="alert" role="alert">
          {error}
        </p>
      )}
      <button className="primary" type="submit" disabled={busy}>
        {step === 'email' ? 'Recevoir un code' : 'Changer le mot de passe'}
      </button>
      {step === 'code' && (
        <button type="button" onClick={() => setStep('email')}>
          Demander un autre code
        </button>
      )}
      <Link href="/manage/login">Retour à la connexion</Link>
    </form>
  )
}
