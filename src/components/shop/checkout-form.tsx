'use client'

import { type FormEvent, useEffect, useState } from 'react'
import { checkoutAction } from '@/app/(shop)/actions'
import type { SiteSettingsData } from '@/core/settings'
import { type Delivery, deliveryCost, formatPrice } from '@/core/shop'

type Props = {
  shop: SiteSettingsData['shop']
  subtotal: number
  termsHref: string | null
  ready: boolean
}

export function CheckoutForm({ shop, subtotal, termsHref, ready }: Props) {
  const [delivery, setDelivery] = useState<Delivery>(shop.pickup ? 'PICKUP' : 'SHIPPING')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // Revenu de Stripe avec « Précédent », le navigateur peut ressortir la page telle
  // qu'elle était : le bouton resterait bloqué sur « Ouverture du paiement… ».
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload()
    }
    window.addEventListener('pageshow', onShow)
    return () => window.removeEventListener('pageshow', onShow)
  }, [])

  const price = (choice: Delivery) => {
    const cost = deliveryCost(shop, choice, subtotal)
    return cost === 0 ? 'gratuit' : formatPrice(cost)
  }
  const total = subtotal + deliveryCost(shop, delivery, subtotal)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    const result = await checkoutAction({
      ...Object.fromEntries(form),
      delivery,
      terms: form.get('terms') === 'on',
      expectedCents: total,
    }).catch(() => ({ ok: false as const, error: 'La connexion a échoué. Réessayez.' }))
    if (result.ok) return window.location.assign(result.url)
    setError(result.error)
    setBusy(false)
  }

  return (
    <form className="form checkout" onSubmit={submit}>
      <h2>Vos coordonnées</h2>
      <label>
        Nom
        <input name="name" autoComplete="name" required maxLength={100} />
      </label>
      <label>
        E-mail
        <input name="email" type="email" autoComplete="email" required maxLength={200} />
      </label>
      <label>
        Téléphone (facultatif)
        <input name="phone" type="tel" autoComplete="tel" maxLength={40} />
      </label>
      <fieldset>
        <legend>Livraison</legend>
        {shop.pickup && (
          <label className="choice">
            <input
              type="radio"
              name="choice"
              checked={delivery === 'PICKUP'}
              onChange={() => setDelivery('PICKUP')}
            />
            Retrait sur place ({price('PICKUP')})
          </label>
        )}
        {shop.shipping && (
          <label className="choice">
            <input
              type="radio"
              name="choice"
              checked={delivery === 'SHIPPING'}
              onChange={() => setDelivery('SHIPPING')}
            />
            Livraison ({price('SHIPPING')})
          </label>
        )}
        {delivery === 'PICKUP' && shop.pickupNote && <small>{shop.pickupNote}</small>}
      </fieldset>
      {delivery === 'SHIPPING' && (
        <>
          <label>
            Adresse
            <input name="address" autoComplete="street-address" required maxLength={300} />
          </label>
          <label>
            Code postal
            <input name="postalCode" autoComplete="postal-code" required maxLength={12} />
          </label>
          <label>
            Ville
            <input name="city" autoComplete="address-level2" required maxLength={100} />
          </label>
        </>
      )}
      <label className="choice">
        <input type="checkbox" name="terms" required />
        <span>
          J'accepte les{' '}
          {termsHref ? (
            <a href={termsHref} target="_blank" rel="noopener">
              conditions de vente
            </a>
          ) : (
            'conditions de vente'
          )}
        </span>
      </label>
      <p className="checkout-total">
        Total TTC : <strong>{formatPrice(total)}</strong>
      </p>
      {!ready && <p className="notice">Le paiement n'est pas encore réglé sur ce site.</p>}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div>
        <button className="btn" type="submit" disabled={busy || !ready}>
          {busy ? 'Ouverture du paiement…' : 'Commander et payer'}
        </button>
      </div>
      <small>Le paiement se fait sur la page sécurisée de Stripe.</small>
    </form>
  )
}
