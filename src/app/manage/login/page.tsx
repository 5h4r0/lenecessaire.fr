import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/admin/login-form'
import { PRODUCT_NAME } from '@/core/brand'
import { DEMO_ACCOUNT } from '@/core/demo-account'
import { currentUser } from '@/lib/session'
import { getSettings } from '@/server/settings'

export default async function LoginPage() {
  if (await currentUser()) redirect('/manage')
  return (
    <main className="login">
      <h1>{PRODUCT_NAME}</h1>
      <p>Connecte-toi pour modifier ton site.</p>
      {(await getSettings()).demo && (
        <p className="help">
          Démonstration : e-mail <strong>{DEMO_ACCOUNT.email}</strong>, mot de passe{' '}
          <strong>{DEMO_ACCOUNT.password}</strong>. Tout ce que tu modifies est effacé chaque nuit.
        </p>
      )}
      <LoginForm />
    </main>
  )
}
