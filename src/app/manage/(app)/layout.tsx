import type { ReactNode } from 'react'
import { Sidebar } from '@/components/admin/sidebar'
import { readAdminTheme } from '@/lib/admin-theme'
import { requirePage } from '@/lib/session'
import { countUnread } from '@/server/contact'
import { countNewOrders } from '@/server/orders'
import { getSettings } from '@/server/settings'

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requirePage()
  const [settings, unread, newOrders, theme] = await Promise.all([
    getSettings(),
    countUnread(),
    countNewOrders(),
    readAdminTheme(),
  ])
  return (
    <div className="shell">
      <Sidebar
        siteName={settings.name}
        owner={user.role === 'OWNER'}
        visitor={user.visitor}
        unread={unread}
        demo={settings.demo}
        shop={settings.shop.enabled}
        newOrders={newOrders}
        theme={theme}
      />
      <main className="main">{children}</main>
    </div>
  )
}
