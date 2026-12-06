import { UsersPanel } from '@/components/admin/users-panel'
import { requirePage } from '@/lib/session'
import { db } from '@/server/db'

export default async function UsersPage() {
  const user = await requirePage('OWNER')
  const users = await db.user.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: 'asc' },
    select: { id: true, name: true, email: true, role: true },
  })
  return <UsersPanel users={users} currentId={user.id} />
}
