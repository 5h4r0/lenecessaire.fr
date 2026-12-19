import 'server-only'
import { createTransport } from 'nodemailer'

type Mail = {
  to: string[]
  fromName: string
  subject: string
  text: string
  replyTo?: { name: string; address: string }
}

const config = () => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, MAIL_FROM } = process.env
  if (!SMTP_HOST || !MAIL_FROM) return null
  // Un compte sans mot de passe est un réglage inachevé.
  if (SMTP_USER && !SMTP_PASSWORD) return null
  return {
    host: SMTP_HOST,
    port: Number(SMTP_PORT ?? 465),
    from: MAIL_FROM,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASSWORD } : undefined,
  }
}

export const isMailReady = (): boolean => config() !== null

/** Domaines réservés aux exemples : les faux clients des démos, personne au bout. */
const RESERVED = /@example\.(com|net|org)$/i

/** Texte brut seulement : rien de ce qu'écrit un visiteur n'est interprété. */
export async function sendMail({ to, fromName, subject, text, replyTo }: Mail): Promise<void> {
  if (to.length > 0 && to.every((address) => RESERVED.test(address))) return
  const smtp = config()
  if (!smtp) throw new Error('Envoi d’e-mails non réglé (SMTP_HOST, SMTP_PASSWORD, MAIL_FROM).')
  if (to.length === 0) throw new Error('Aucun destinataire.')
  const transport = createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    // Le mot de passe ne part jamais sur une connexion non chiffrée.
    requireTLS: smtp.auth !== undefined && smtp.port !== 465,
    auth: smtp.auth,
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 30_000,
  })
  await transport.sendMail({
    from: { name: fromName, address: smtp.from },
    to,
    replyTo,
    subject,
    text,
  })
}
