import type { ReactNode } from 'react'
import { Sidebar } from '@/components/admin/sidebar'
import { requirePage } from '@/lib/session'
import { countUnread } from '@/server/contact'
import { getSettings } from '@/server/settings'

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requirePage()
  const [settings, unread] = await Promise.all([getSettings(), countUnread()])
  return (
    <div className="shell">
      <Sidebar
        siteName={settings.name}
        owner={user.role === 'OWNER'}
        unread={unread}
        demo={settings.demo}
      />
      <main className="main">{children}</main>
    </div>
  )
}
