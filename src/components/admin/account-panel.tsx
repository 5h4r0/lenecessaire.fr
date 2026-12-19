'use client'

import { type FormEvent, useState } from 'react'
import {
  changePasswordAction,
  disableTotpAction,
  enableTotpAction,
  startTotpAction,
} from '@/app/manage/actions'
import { orOffline } from './or-offline'

type Props = { email: string; hasTotp: boolean; recoveryCount: number }

export function AccountPanel({ email, hasTotp, recoveryCount }: Props) {
  const [codes, setCodes] = useState<string[]>([])
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null)
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null)

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const result = await orOffline(
      changePasswordAction(Object.fromEntries(new FormData(event.currentTarget))),
    )
    if (result.ok) window.location.assign('/manage/login')
    else setMessage({ error: true, text: result.error })
  }

  async function start() {
    const result = await orOffline(startTotpAction())
    if (result.ok) setSetup(result.data)
    else setMessage({ error: true, text: result.error })
  }

  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = String(new FormData(event.currentTarget).get('code') ?? '')
    const form = event.currentTarget
    const result = hasTotp
      ? await orOffline(disableTotpAction(code))
      : await orOffline(enableTotpAction({ secret: setup?.secret, code }))
    if (!result.ok) return setMessage({ error: true, text: result.error })
    form.reset()
    setSetup(null)
    setCodes(result.data ?? [])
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
        {codes.length > 0 && (
          <div className="warning stack">
            <p>
              <strong>Note ces codes de secours maintenant</strong>, ailleurs que sur ton téléphone.
              Ils ne seront plus affichés. Chacun remplace une fois le code du téléphone, si tu le
              perds.
            </p>
            <ul className="recovery-codes">
              {codes.map((value) => (
                <li key={value}>
                  <code>
                    {value.slice(0, 5)} {value.slice(5)}
                  </code>
                </li>
              ))}
            </ul>
            <div>
              <button type="button" onClick={() => setCodes([])}>
                C'est noté
              </button>
            </div>
          </div>
        )}
        {hasTotp && codes.length === 0 && (
          <p className="help">
            Codes de secours restants : {recoveryCount}. Pour en avoir de nouveaux, retire la double
            authentification puis réactive-la.
          </p>
        )}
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
              {hasTotp ? 'Code du téléphone ou de secours' : 'Code à 6 chiffres'}
              <input
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={20}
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
