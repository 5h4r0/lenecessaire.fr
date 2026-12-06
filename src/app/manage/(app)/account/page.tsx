import { AccountPanel } from '@/components/admin/account-panel'
import { requirePage } from '@/lib/session'

export default async function AccountPage() {
  const user = await requirePage()
  return <AccountPanel email={user.email} hasTotp={user.hasTotp} />
}
