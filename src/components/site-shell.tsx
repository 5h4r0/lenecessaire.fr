import { ShoppingCart } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import type { RenderContext } from '@/blocks/context'
import { LABELS } from '@/blocks/labels'
import { resolveHref } from '@/blocks/links'
import { imageUrl, SMALL_IMAGE } from '@/core/media'
import { documentPath } from '@/core/paths'
import { isShopOpen } from '@/core/shop'

export type Alternate = { locale: string; path: string }
type Props = { ctx: RenderContext; alternates: Alternate[]; current: string; children: ReactNode }

function Links({
  items,
  ctx,
  current,
  action = false,
}: {
  items: { label: string; href: string }[]
  ctx: RenderContext
  current: string
  /** Le dernier lien est l'action principale : le style Artisan en fait un bouton. */
  action?: boolean
}) {
  return items.map((item, index) => {
    const href = resolveHref(item.href, ctx)
    if (!href) return null
    return (
      <a
        key={item.label + href}
        href={href}
        aria-current={href === current ? 'page' : undefined}
        className={action && index === items.length - 1 ? 'nav-action' : undefined}
      >
        {item.label}
      </a>
    )
  })
}

export function SiteShell({ ctx, alternates, current, children }: Props) {
  const { settings, locale } = ctx
  const labels = LABELS[locale]
  const menus = settings.menus[locale]
  const logo = settings.logo ? ctx.media[settings.logo] : undefined
  const home = documentPath({ type: 'PAGE', locale, slug: '', isHome: true })
  const { business } = settings
  // La boutique n'existe qu'en français pour le moment.
  const shopOpen = isShopOpen(settings) && locale === 'fr'
  const shop =
    shopOpen &&
    [
      ['Boutique', '/boutique'],
      ['Panier', '/panier'],
    ].map(([label, href]) => (
      <a key={href} href={href} aria-current={href === current ? 'page' : undefined}>
        {label}
      </a>
    ))
  const blueprint = settings.theme.style === 'blueprint'
  const languages =
    alternates.length > 1 ? (
      <span className="languages">
        {alternates.map((item) => (
          <a
            key={item.locale}
            href={item.path}
            hrefLang={item.locale}
            aria-current={item.locale === locale ? 'true' : undefined}
          >
            {item.locale.toUpperCase()}
          </a>
        ))}
      </span>
    ) : null

  return (
    <>
      <a className="skip" href="#content">
        {labels.skip}
      </a>
      {settings.demo && <p className="demo-banner">{labels.demo}</p>}
      <header className="site-header">
        <div className="wrap">
          <a className="brand" href={home}>
            {logo ? (
              <img src={imageUrl(logo.id, SMALL_IMAGE)} alt={settings.name} height={48} />
            ) : (
              settings.name
            )}
            {blueprint && !logo && business.city && <small>{business.city}</small>}
          </a>
          <nav className="nav-wide" aria-label={labels.menu}>
            {blueprint ? (
              <>
                <span className="nav-links">
                  <Links items={menus.header.slice(0, -1)} ctx={ctx} current={current} />
                  {shopOpen && (
                    <a href="/boutique" aria-current={current === '/boutique' ? 'page' : undefined}>
                      Boutique
                    </a>
                  )}
                </span>
                {shopOpen && (
                  <a
                    className="nav-cart"
                    href="/panier"
                    aria-label="Panier"
                    aria-current={current === '/panier' ? 'page' : undefined}
                  >
                    <ShoppingCart size={18} aria-hidden="true" />
                  </a>
                )}
                {languages}
                <Links items={menus.header.slice(-1)} ctx={ctx} current={current} action />
              </>
            ) : (
              <>
                <Links items={menus.header} ctx={ctx} current={current} action />
                {shop}
                {languages}
              </>
            )}
          </nav>
          <details className="nav-small">
            <summary>{labels.menu}</summary>
            <nav aria-label={labels.menu}>
              <Links items={menus.header} ctx={ctx} current={current} />
              {shop}
              {languages}
            </nav>
          </details>
        </div>
      </header>
      <main id="content" className="flow">
        {children}
      </main>
      <footer className="site-footer">
        <div className="wrap">
          <div>
            <strong>{settings.name}</strong>
            {settings.tagline && <p>{settings.tagline}</p>}
          </div>
          <div>
            {business.city && (
              <p>
                {business.address} {business.postalCode} {business.city}
              </p>
            )}
            {business.phone && (
              <a href={`tel:${business.phone.replace(/[^+\d]/g, '')}`}>{business.phone}</a>
            )}
          </div>
          <nav>
            <Links items={menus.footer} ctx={ctx} current={current} />
          </nav>
        </div>
        {blueprint && (
          <p
            className="wordmark"
            aria-hidden="true"
            style={{ '--letters': settings.name.length } as CSSProperties}
          >
            {settings.name}
          </p>
        )}
      </footer>
    </>
  )
}
