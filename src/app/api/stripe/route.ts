import { readBody } from '@/lib/request'
import { notifyOutcome, refreshShop } from '@/lib/shop'
import { markRefunded, settle } from '@/server/orders'
import { readEvent } from '@/server/payment'

/** Notifications de Stripe. La signature remplace la connexion et l'origine. */
export async function POST(request: Request) {
  const body = await readBody(request, 1_000_000)
  if (body === null) return new Response(null, { status: 413 })
  let event: ReturnType<typeof readEvent>
  try {
    event = readEvent(body, request.headers.get('stripe-signature') ?? '')
  } catch {
    return new Response('Signature refusée', { status: 400 })
  }
  // Une erreur non prévue répond 500 : Stripe renverra la notification.
  if (
    event.type === 'checkout.session.completed' ||
    event.type === 'checkout.session.async_payment_succeeded' ||
    event.type === 'checkout.session.expired'
  ) {
    const outcome = await settle(event.data.object)
    notifyOutcome(outcome)
    if (outcome?.released) refreshShop()
  }
  if (event.type === 'charge.refunded' && event.data.object.refunded) {
    const intent = event.data.object.payment_intent
    const id = typeof intent === 'string' ? intent : intent?.id
    if (id) await markRefunded(id)
  }
  return Response.json({ received: true })
}
