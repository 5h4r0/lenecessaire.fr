import { redirect } from 'next/navigation'
import { ForgotForm } from '@/components/admin/forgot-form'
import { currentUser } from '@/lib/session'

export default async function ForgotPage() {
  if (await currentUser()) redirect('/manage/account')
  return (
    <main className="login">
      <h1>Mot de passe oublié</h1>
      <ForgotForm />
    </main>
  )
}
