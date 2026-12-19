import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { PRODUCT_NAME } from '@/core/brand'
import { readAdminTheme } from '@/lib/admin-theme'
import '@/styles/site.css'
import '@/styles/blueprint.css'
import '@/styles/admin.css'

export const metadata: Metadata = { title: PRODUCT_NAME, robots: { index: false, follow: false } }

export default async function ManageLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr" data-theme={await readAdminTheme()}>
      <body className="admin">{children}</body>
    </html>
  )
}
