import { ShopForm } from '@/components/admin/shop-form'
import { priceInput } from '@/core/shop'
import { linkTargets } from '@/lib/link-targets'
import { requirePage } from '@/lib/session'
import { type PaymentMode, paymentMode } from '@/server/payment'
import { getSettings } from '@/server/settings'

const PAYMENT: Record<PaymentMode, string> = {
  missing: 'Paiement non réglé : les clés Stripe manquent. On peut remplir un panier, pas payer.',
  'live-refused': 'Clé Stripe réelle refusée : seules les clés de test sont acceptées.',
  local: 'Paiement d’essai sur cet ordinateur (faux Stripe). Aucun argent ne circule.',
  test: 'Stripe en mode test. Aucun argent ne circule.',
}

export default async function ShopSettingsPage() {
  await requirePage('OWNER')
  const [{ shop, demo }, targets] = await Promise.all([getSettings(), linkTargets()])
  return (
    <>
      <header className="page-title">
        <h1>Boutique</h1>
      </header>
      <p className="help">{PAYMENT[paymentMode()]}</p>
      {!demo && (
        <p className="warning">
          Pour le moment, la boutique n'ouvre que sur un site de démonstration.
        </p>
      )}
      <ShopForm
        pages={targets.filter((page) => page.online).map((page) => [page.id, page.title])}
        initial={{
          enabled: shop.enabled,
          pickup: shop.pickup,
          pickupNote: shop.pickupNote,
          shipping: shop.shipping,
          shippingPrice: priceInput(shop.shippingCents),
          freeFrom: shop.freeFromCents === null ? '' : priceInput(shop.freeFromCents),
          terms: shop.terms ?? '',
        }}
      />
    </>
  )
}
