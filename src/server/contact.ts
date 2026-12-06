import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { DIFFICULTY_BITS, solves } from '@/core/challenge'
import { UserError } from '@/core/errors'
import { db } from './db'
import { allowAttempt } from './rate-limit'
import { sign, verifySignature } from './secrets'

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

export async function receiveMessage(input: unknown, ip: string): Promise<void> {
  const data = contactSchema.parse(input)
  if (data.website !== '') return
  if (!(await allowAttempt(`contact:${ip}`, 8, 3600)))
    throw new UserError('Trop de messages envoyés. Réessayez dans une heure.')
  if (!(await consumeChallenge(data.challenge, data.answer)))
    throw new UserError('La vérification a expiré. Renvoyez le formulaire.')
  await db.contactMessage.create({
    data: { name: data.name, email: data.email, phone: data.phone, message: data.message },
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
