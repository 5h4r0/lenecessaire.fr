import { redirect } from 'next/navigation'
import { LoginForm } from '@/components/admin/login-form'
import { PRODUCT_NAME } from '@/core/brand'
import { currentUser } from '@/lib/session'

export default async function LoginPage() {
  if (await currentUser()) redirect('/manage')
  return (
    <main className="login">
      <h1>{PRODUCT_NAME}</h1>
      <p>Connecte-toi pour modifier ton site.</p>
      <LoginForm />
    </main>
  )
}
