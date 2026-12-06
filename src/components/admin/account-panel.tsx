'use client'

import { type FormEvent, useState } from 'react'
import {
  changePasswordAction,
  disableTotpAction,
  enableTotpAction,
  startTotpAction,
} from '@/app/manage/actions'

export function AccountPanel({ email, hasTotp }: { email: string; hasTotp: boolean }) {
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null)
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null)

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = await changePasswordAction(Object.fromEntries(new FormData(event.currentTarget)))
    if (result.ok) window.location.assign('/manage/login')
    else setMessage({ error: true, text: result.error })
  }

  async function start() {
    const result = await startTotpAction()
    if (result.ok) setSetup(result.data)
    else setMessage({ error: true, text: result.error })
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = String(new FormData(event.currentTarget).get('code') ?? '')
    const result = hasTotp
      ? await disableTotpAction(code)
      : await enableTotpAction({ secret: setup?.secret, code })
    if (!result.ok) return setMessage({ error: true, text: result.error })
    setSetup(null)
    setMessage({
      error: false,
      text: hasTotp ? 'Double authentification retirée.' : 'Double authentification active.',
    })
  }

  return (
    <>
      <header className="page-title">
        <h1>Mon compte</h1>
      </header>
      <p className="help">{email}</p>
      {message && (
        <p className={message.error ? 'alert' : 'success'} role="status">
          {message.text}
        </p>
      )}
      <form className="panel stack" onSubmit={changePassword}>
        <h2>Mot de passe</h2>
        <label className="field">
          Mot de passe actuel
          <input name="current" type="password" autoComplete="current-password" required />
        </label>
        <label className="field">
          Nouveau mot de passe
          <input name="next" type="password" autoComplete="new-password" minLength={12} required />
          <small>12 caractères au moins. Tu devras te reconnecter partout.</small>
        </label>
        <div>
          <button type="submit" className="primary">
            Changer le mot de passe
          </button>
        </div>
      </form>
      <section className="panel stack">
        <h2>Double authentification</h2>
        <p className="help">
          {hasTotp
            ? 'Active : un code de ton téléphone est demandé à chaque connexion.'
            : 'Un code de ton téléphone en plus du mot de passe. Recommandé pour le propriétaire.'}
        </p>
        {!hasTotp && !setup && (
          <div>
            <button type="button" onClick={start}>
              Activer
            </button>
          </div>
        )}
        {(setup || hasTotp) && (
          <form className="stack" onSubmit={confirm}>
            {setup && (
              <>
                <p>Scanne ce code avec ton application (Bitwarden, Google Authenticator…).</p>
                <img src={setup.qr} alt="Code à scanner" width={200} height={200} />
                <p>
                  Ou saisis cette clé : <code>{setup.secret}</code>
                </p>
              </>
            )}
            <label className="field">
              Code à 6 chiffres
              <input
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={7}
                required
              />
            </label>
            <div>
              <button type="submit" className={hasTotp ? 'danger' : 'primary'}>
                {hasTotp ? 'Retirer la double authentification' : 'Confirmer'}
              </button>
            </div>
          </form>
        )}
      </section>
    </>
  )
}
