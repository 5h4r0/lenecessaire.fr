import { AccountPanel } from '@/components/admin/account-panel'
import { requirePage } from '@/lib/session'
import { countRecoveryCodes } from '@/server/auth'

export default async function AccountPage() {
  const user = await requirePage()
  if (user.visitor)
    return (
      <>
        <header className="page-title">
          <h1>Mon compte</h1>
        </header>
        <p className="help">
          Ce compte de démonstration est partagé : son mot de passe et sa double authentification ne
          se changent pas.
        </p>
      </>
    )
  return (
    <AccountPanel
      email={user.email}
      hasTotp={user.hasTotp}
      recoveryCount={await countRecoveryCodes(user.id)}
    />
  )
}
