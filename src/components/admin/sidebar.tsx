'use client'

import {
  Briefcase,
  CircleUser,
  Clock,
  Contact,
  ExternalLink,
  FileText,
  House,
  Image,
  Inbox,
  LogOut,
  Newspaper,
  Package,
  Palette,
  ShoppingBag,
  Star,
  Store,
  Users,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { logoutAction } from '@/app/manage/actions'
import type { AdminTheme } from '@/core/admin-theme'
import { ThemeSwitch } from './theme-switch'

type Props = {
  siteName: string
  owner: boolean
  /** Compte public des démonstrations : ni messages, ni commandes, ni clients. */
  visitor: boolean
  unread: number
  demo: boolean
  shop: boolean
  newOrders: number
  theme: AdminTheme
}

const LINKS = [
  { href: '/manage', label: 'Accueil', icon: House },
  { href: '/manage/content/pages', label: 'Pages', icon: FileText },
  { href: '/manage/content/prestations', label: 'Prestations', icon: Briefcase },
  { href: '/manage/content/realisations', label: 'Réalisations', icon: Star },
  { href: '/manage/content/actualites', label: 'Actualités', icon: Newspaper },
  { href: '/manage/media', label: 'Médias', icon: Image },
  { href: '/manage/activity', label: 'Mon activité', icon: Clock },
  { href: '/manage/messages', label: 'Messages', icon: Inbox, staff: true },
  { href: '/manage/shop/orders', label: 'Commandes', icon: ShoppingBag, shop: true, staff: true },
  { href: '/manage/shop/customers', label: 'Clients', icon: Contact, shop: true, staff: true },
  { href: '/manage/shop/products', label: 'Produits', icon: Package, shop: true },
  { href: '/manage/shop/settings', label: 'Boutique', icon: Store, owner: true },
  { href: '/manage/site', label: 'Réglages du site', icon: Palette, owner: true },
  { href: '/manage/users', label: 'Comptes', icon: Users, owner: true },
  { href: '/manage/account', label: 'Mon compte', icon: CircleUser },
]

export function Sidebar({ siteName, owner, visitor, unread, demo, shop, newOrders, theme }: Props) {
  const pathname = usePathname()
  const counts: Record<string, number> = {
    '/manage/messages': unread,
    '/manage/shop/orders': newOrders,
  }
  return (
    <aside className="sidebar">
      <p className="sidebar-name">
        <span className="mark">{siteName}</span>
        {demo && <span className="badge">Démo</span>}
      </p>
      <nav aria-label="Gestion du site">
        {LINKS.filter(
          (link) => (owner || !link.owner) && (shop || !link.shop) && !(visitor && link.staff),
        ).map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={pathname === href ? 'page' : undefined}
            prefetch={false}
          >
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
            {(counts[href] ?? 0) > 0 && <b className="badge">{counts[href]}</b>}
          </Link>
        ))}
      </nav>
      <div className="sidebar-end">
        <ThemeSwitch initial={theme} />
        <a href="/" target="_blank" rel="noopener">
          <ExternalLink size={18} aria-hidden="true" />
          <span>Voir le site</span>
        </a>
        <form action={logoutAction}>
          <button type="submit">
            <LogOut size={18} aria-hidden="true" />
            <span>Se déconnecter</span>
          </button>
        </form>
      </div>
    </aside>
  )
}
