import type { ReactNode } from 'react'
import { Sidebar } from '@/components/admin/sidebar'
import { requirePage } from '@/lib/session'
import { countUnread } from '@/server/contact'
import { countNewOrders } from '@/server/orders'
import { getSettings } from '@/server/settings'

export default async function AppLayout({ children }: { children: ReactNode }) {
  const user = await requirePage()
  const [settings, unread, newOrders] = await Promise.all([
    getSettings(),
    countUnread(),
    countNewOrders(),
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
      />
      <main className="main">{children}</main>
    </div>
  )
}
