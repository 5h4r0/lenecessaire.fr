import type { ReactNode } from 'react'
import type { RenderContext } from '@/blocks/context'
import { SiteShell } from '@/components/site-shell'

type Props = { ctx: RenderContext; current: string; title: string; children: ReactNode }

export function ShopShell({ ctx, current, title, children }: Props) {
  return (
    <SiteShell ctx={ctx} alternates={[]} current={current}>
      <div className="page-head">
        <div className="wrap">
          <h1>{title}</h1>
        </div>
      </div>
      <div className="wrap shop">{children}</div>
    </SiteShell>
  )
}
