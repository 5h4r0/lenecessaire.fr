import 'server-only'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { DIFFICULTY_BITS, solves } from '@/core/challenge'
import { UserError } from '@/core/errors'
import { db } from './db'
import { sendMail } from './mail'
import { allowAttempt } from './rate-limit'
import { sign, verifySignature } from './secrets'
import { getSettings } from './settings'

const LIFETIME = 60 * 60 * 1000

export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Indiquez votre nom.').max(100),
  email: z.email('Indiquez un e-mail valide.').max(200),
  phone: z.string().trim().max(40).default(''),
  message: z.string().trim().min(5, 'Votre message est trop court.').max(5000),
  /** Champ invisible : seul un robot le remplit. */
  website: z.string().max(500).default(''),
  challenge: z.string().max(300),
  answer: z.coerce.number().int().min(0),
})

export function createChallenge(): string {
  const value = `${randomUUID()}.${Date.now() + LIFETIME}`
  return `${value}.${sign(value)}`
}

async function consumeChallenge(challenge: string, answer: number): Promise<boolean> {
  const [id, expires, signature] = challenge.split('.')
  if (!id || !expires || !signature) return false
  if (!verifySignature(`${id}.${expires}`, signature) || Number(expires) < Date.now()) return false
  if (!(await solves(challenge, answer, DIFFICULTY_BITS))) return false
  await db.usedChallenge.deleteMany({ where: { expiresAt: { lt: new Date() } } })
  const used = await db.usedChallenge.createMany({
    data: [{ id, expiresAt: new Date(Number(expires)) }],
    skipDuplicates: true,
  })
  return used.count === 1
}

export type ReceivedMessage = { name: string; email: string; phone: string; message: string }

/** Enregistre le message. `null` si c'est un robot, à qui on ne dit rien. */
export async function receiveMessage(input: unknown, ip: string): Promise<ReceivedMessage | null> {
  const data = contactSchema.parse(input)
  if (data.website !== '') return null
  if (!(await allowAttempt(`contact:${ip}`, 8, 3600)))
    throw new UserError('Trop de messages envoyés. Réessayez dans une heure.')
  if (!(await consumeChallenge(data.challenge, data.answer)))
    throw new UserError('La vérification a expiré. Renvoyez le formulaire.')
  const message = {
    name: data.name,
    email: data.email,
    phone: data.phone,
    message: data.message,
  }
  await db.contactMessage.create({ data: message, select: { id: true } })
  return message
}

/** Prévient l'entreprise à son e-mail public, ou à défaut les propriétaires du site. */
export async function notifyMessage(message: ReceivedMessage): Promise<void> {
  const settings = await getSettings()
  const owners = settings.business.email
    ? []
    : await db.user.findMany({
        where: { role: 'OWNER', deletedAt: null },
        select: { email: true },
      })
  const to = settings.business.email
    ? [settings.business.email]
    : owners.map((owner) => owner.email)
  await sendMail({
    to,
    fromName: settings.name,
    // « Répondre » écrit directement au visiteur.
    replyTo: { name: message.name, address: message.email },
    subject: `Nouveau message de ${message.name}`,
    text: [
      message.message,
      '',
      '--',
      message.name,
      message.email,
      ...(message.phone ? [message.phone] : []),
      '',
      `Envoyé depuis le formulaire du site ${settings.name}.`,
    ].join('\n'),
  })
}

export const listMessages = () =>
  db.contactMessage.findMany({
    where: { deletedAt: null },
    orderBy: { createdAt: 'desc' },
    take: 300,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      message: true,
      readAt: true,
      createdAt: true,
    },
  })

export const countUnread = () =>
  db.contactMessage.count({ where: { deletedAt: null, readAt: null } })
