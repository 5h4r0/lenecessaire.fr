import { z } from 'zod'
import { UserError } from '@/core/errors'
import { db } from './db'
import { allowAttempt, clearAttempts } from './rate-limit'
import { hashPassword, randomToken, sha256, verifyPassword } from './secrets'
import { verifyTotp } from './totp'

export const SESSION_DAYS = 14
const DAY = 24 * 60 * 60 * 1000

export const passwordSchema = z
  .string()
  .min(12, 'Le mot de passe doit contenir au moins 12 caractères.')
  .max(200)

export const newUserSchema = z.object({
  name: z.string().trim().min(1, 'Le nom est obligatoire.').max(100),
  email: z.email('E-mail invalide.').transform((value) => value.toLowerCase()),
  password: passwordSchema,
  role: z.enum(['OWNER', 'EDITOR']),
})

export type CurrentUser = {
  id: string
  name: string
  email: string
  role: 'OWNER' | 'EDITOR'
  hasTotp: boolean
}

export async function createUser(input: z.input<typeof newUserSchema>) {
  const data = newUserSchema.parse(input)
  if (await db.user.findUnique({ where: { email: data.email }, select: { id: true } }))
    throw new UserError('Un compte utilise déjà cet e-mail.')
  return db.user.create({
    data: {
      name: data.name,
      email: data.email,
      role: data.role,
      passwordHash: await hashPassword(data.password),
    },
    select: { id: true },
  })
}

// Comparé quand le compte n'existe pas, pour que la durée de réponse ne révèle
// pas quels e-mails sont connus.
let decoyHash: Promise<string> | undefined

const BAD_LOGIN = 'E-mail, mot de passe ou code incorrect.'

export type LoginResult = { status: 'ok'; token: string; expiresAt: Date } | { status: 'totp' }

export async function login(
  input: { email: string; password: string; code: string },
  ip: string,
): Promise<LoginResult> {
  const email = input.email.trim().toLowerCase()
  const accountKey = `login:account:${sha256(email)}`
  const [byAccount, byIp] = await Promise.all([
    allowAttempt(accountKey, 10, 900),
    allowAttempt(`login:ip:${ip}`, 30, 900),
  ])
  if (!byAccount || !byIp) throw new UserError('Trop d’essais. Réessaie dans 15 minutes.')

  const user = await db.user.findFirst({
    where: { email, deletedAt: null },
    select: { id: true, passwordHash: true, totpSecret: true, totpLastStep: true },
  })
  decoyHash ??= hashPassword(randomToken())
  const valid = await verifyPassword(input.password, user?.passwordHash ?? (await decoyHash))
  if (!user || !valid) throw new UserError(BAD_LOGIN)

  if (user.totpSecret) {
    if (!input.code) return { status: 'totp' }
    const step = verifyTotp(user.totpSecret, input.code.replace(/\s/g, ''), user.totpLastStep)
    if (step === null) throw new UserError(BAD_LOGIN)
    // La condition sur l'ancien intervalle empêche deux connexions simultanées
    // avec le même code.
    const claimed = await db.user.updateMany({
      where: { id: user.id, totpLastStep: { lt: step } },
      data: { totpLastStep: step },
    })
    if (claimed.count === 0) throw new UserError(BAD_LOGIN)
  }

  await clearAttempts(accountKey)
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } })
  const token = randomToken()
  const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY)
  // Seule l'empreinte est en base : une fuite de la base ne donne pas de session.
  await db.session.create({ data: { tokenHash: sha256(token), userId: user.id, expiresAt } })
  return { status: 'ok', token, expiresAt }
}

export async function userFromToken(token: string | undefined): Promise<CurrentUser | null> {
  if (!token) return null
  const session = await db.session.findUnique({
    where: { tokenHash: sha256(token) },
    select: {
      expiresAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          totpSecret: true,
          deletedAt: true,
        },
      },
    },
  })
  if (!session || session.expiresAt < new Date() || session.user.deletedAt) return null
  const { id, name, email, role, totpSecret } = session.user
  return { id, name, email, role, hasTotp: totpSecret !== null }
}

export const logout = (token: string) =>
  db.session.deleteMany({ where: { tokenHash: sha256(token) } })

export async function changePassword(userId: string, current: string, next: string) {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { passwordHash: true },
  })
  if (!(await verifyPassword(current, user.passwordHash)))
    throw new UserError('Le mot de passe actuel est incorrect.')
  const passwordHash = await hashPassword(passwordSchema.parse(next))
  // Les sessions ouvertes ailleurs sont fermées.
  await db.$transaction([
    db.user.update({ where: { id: userId }, data: { passwordHash } }),
    db.session.deleteMany({ where: { userId } }),
  ])
}
