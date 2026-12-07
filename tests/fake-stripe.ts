import { createHmac, randomUUID } from 'node:crypto'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'

type Session = {
  id: string
  object: 'checkout.session'
  client_reference_id: string
  amount_total: number
  currency: string
  livemode: boolean
  status: 'open' | 'complete' | 'expired'
  payment_status: 'unpaid' | 'paid'
  payment_intent: string | null
  success_url: string
  cancel_url: string
  url: string
}
type Options = { port: number; webhookUrl: string | null; secret: string }

const read = async (request: IncomingMessage) => {
  let body = ''
  for await (const chunk of request) body += chunk
  return new URLSearchParams(body)
}

export const signEvent = (body: string, secret: string, at = Math.floor(Date.now() / 1000)) =>
  `t=${at},v1=${createHmac('sha256', secret).update(`${at}.${body}`).digest('hex')}`

export const eventBody = (type: string, object: unknown) =>
  JSON.stringify({ id: `evt_${randomUUID()}`, object: 'event', type, data: { object } })

/**
 * Imite la petite partie de Stripe dont Le Nécessaire se sert, pour les tests et la
 * démonstration sans compte. L'application, elle, ne contient aucun paiement
 * simulé : elle parle à ce serveur comme au vrai.
 */
export async function startFakeStripe({ port, webhookUrl, secret }: Options) {
  const sessions = new Map<string, Session>()
  const requests: URLSearchParams[] = []
  const base = `http://127.0.0.1:${port}`

  const notify = async (type: string, session: Session) => {
    if (!webhookUrl) return
    const body = eventBody(type, session)
    await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'stripe-signature': signEvent(body, secret) },
      body,
    }).catch((error) => console.error('Notification non reçue :', error))
  }
  const pay = (session: Session) =>
    Object.assign(session, {
      status: 'complete',
      payment_status: 'paid',
      payment_intent: `pi_${randomUUID()}`,
    })

  async function handle(request: IncomingMessage, response: ServerResponse) {
    const json = (status: number, value: unknown) => {
      response.writeHead(status, { 'content-type': 'application/json' })
      response.end(JSON.stringify(value))
    }
    const redirect = (location: string) => {
      response.writeHead(303, { location })
      response.end()
    }
    const form = await read(request)
    const path = request.url ?? ''
    if (request.method === 'POST' && path === '/v1/checkout/sessions') {
      requests.push(form)
      let total = 0
      for (let i = 0; form.has(`line_items[${i}][quantity]`); i++)
        total +=
          Number(form.get(`line_items[${i}][quantity]`)) *
          Number(form.get(`line_items[${i}][price_data][unit_amount]`))
      const id = `cs_test_${randomUUID()}`
      const session: Session = {
        id,
        object: 'checkout.session',
        client_reference_id: form.get('client_reference_id') ?? '',
        amount_total: total,
        currency: form.get('line_items[0][price_data][currency]') ?? '',
        livemode: false,
        status: 'open',
        payment_status: 'unpaid',
        payment_intent: null,
        success_url: form.get('success_url') ?? '',
        cancel_url: form.get('cancel_url') ?? '',
        url: `${base}/pay/${id}`,
      }
      sessions.set(id, session)
      return json(200, session)
    }
    const [, area, ...rest] = path.split('/')
    const id = area === 'v1' ? rest[2] : rest[0]
    const session = sessions.get(id ?? '')
    if (!session)
      return json(404, { error: { message: 'Introuvable', type: 'invalid_request_error' } })
    if (area === 'v1' && rest[3] === 'expire') {
      if (session.status !== 'open')
        return json(400, { error: { message: 'Déjà fermée', type: 'invalid_request_error' } })
      session.status = 'expired'
      return json(200, session)
    }
    if (area === 'v1') return json(200, session)
    if (request.method === 'POST' && form.get('choice') === 'cancel')
      return redirect(session.cancel_url)
    if (request.method === 'POST' && session.status === 'open') {
      pay(session)
      await notify('checkout.session.completed', session)
      return redirect(session.success_url)
    }
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    response.end(`<!doctype html><html lang="fr"><meta name="viewport" content="width=device-width">
<title>Faux paiement</title><body style="font:18px system-ui;max-width:32rem;margin:4rem auto;padding:1rem">
<h1>Faux paiement</h1><p>Cette page remplace celle de Stripe sur cet ordinateur. Aucun argent ne circule.</p>
<p>Montant : <strong>${(session.amount_total / 100).toFixed(2).replace('.', ',')} €</strong></p>
${
  session.status === 'open'
    ? `<form method="post"><button name="choice" value="pay">Simuler un paiement réussi</button>
<button name="choice" value="cancel">Revenir sans payer</button></form>`
    : '<p>Ce paiement est fermé.</p>'
}`)
  }

  const server = createServer((request, response) => {
    handle(request, response).catch((error) => {
      console.error(error)
      response.writeHead(500).end()
    })
  })
  await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve))
  return {
    sessions,
    requests,
    pay,
    close: () => new Promise((resolve) => server.close(resolve)),
  }
}
