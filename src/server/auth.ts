import 'server-only'
import { z } from 'zod'
import { isDemoAccount } from '@/core/demo-account'
import { UserError } from '@/core/errors'
import { db } from './db'
import { allowAttempt, clearAttempts, purgeAttempts } from './rate-limit'
import { hashPassword, randomDigits, randomToken, sha256, sign, verifyPassword } from './secrets'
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
  /** Compte public des démonstrations, aux droits réduits. */
  visitor: boolean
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

const RECOVERY_CODES = 8
const LONG_CODE = 10

const cleanCode = (code: string): string => code.replace(/\s/g, '')

// Signées avec le secret du serveur : une fuite de la base seule ne permet pas
// de retrouver un code de dix chiffres en les essayant tous.
const recoveryHash = (userId: string, code: string) => sign(`recovery:${userId}:${code}`)
const resetHash = (userId: string, code: string) => sign(`reset:${userId}:${code}`)

/** Accepte un code du téléphone ou un code de secours ; chacun ne sert qu'une fois. */
async function consumeSecondFactor(
  user: { id: string; totpSecret: string | null; totpLastStep: number },
  input: string,
): Promise<boolean> {
  if (!user.totpSecret) return false
  const code = cleanCode(input)
  if (code.length === LONG_CODE) {
    const hash = recoveryHash(user.id, code)
    const used = await db.$executeRaw`
      UPDATE users SET recovery_codes = array_remove(recovery_codes, ${hash})
      WHERE id = ${user.id}::uuid AND ${hash} = ANY(recovery_codes)`
    return used === 1
  }
  const step = verifyTotp(user.totpSecret, code, user.totpLastStep)
  if (step === null) return false
  // La condition sur l'ancien intervalle empêche deux connexions simultanées
  // avec le même code.
  const claimed = await db.user.updateMany({
    where: { id: user.id, totpLastStep: { lt: step } },
    data: { totpLastStep: step },
  })
  return claimed.count === 1
}

/** Renvoie les codes de secours : c'est la seule fois où ils sont lisibles. */
export async function enableTotp(userId: string, secret: string, code: string): Promise<string[]> {
  const step = verifyTotp(secret, cleanCode(code), 0)
  if (step === null) throw new UserError('Code incorrect. Vérifie l’heure de ton téléphone.')
  const codes = Array.from({ length: RECOVERY_CODES }, () => randomDigits(LONG_CODE))
  const enabled = await db.user.updateMany({
    where: { id: userId, totpSecret: null },
    data: {
      totpSecret: secret,
      totpLastStep: step,
      recoveryCodes: codes.map((value) => recoveryHash(userId, value)),
    },
  })
  if (enabled.count === 0) throw new UserError('La double authentification est déjà active.')
  return codes
}

export async function countRecoveryCodes(userId: string): Promise<number> {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { recoveryCodes: true },
  })
  return user.recoveryCodes.length
}

export async function disableTotp(userId: string, code: string): Promise<void> {
  if (!(await allowAttempt(`totp:${userId}`, 10, 900)))
    throw new UserError('Trop d’essais. Réessaie dans 15 minutes.')
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { id: true, totpSecret: true, totpLastStep: true },
  })
  if (!(await consumeSecondFactor(user, code))) throw new UserError('Code incorrect.')
  await db.user.update({ where: { id: userId }, data: { totpSecret: null, recoveryCodes: [] } })
}

export const RESET_MINUTES = 30

/**
 * Prépare un code de mot de passe oublié. `null` si le compte n'existe pas ou a
 * trop demandé : l'appelant doit répondre la même chose dans tous les cas.
 */
export async function createPasswordReset(
  input: string,
): Promise<{ email: string; code: string } | null> {
  const email = input.trim().toLowerCase()
  if (isDemoAccount(email)) return null
  if (!(await allowAttempt(`forgot:account:${sha256(email)}`, 5, 3600))) return null
  const user = await db.user.findFirst({
    where: { email, deletedAt: null },
    select: { id: true, email: true },
  })
  if (!user) return null
  const code = randomDigits(LONG_CODE)
  const data = {
    codeHash: resetHash(user.id, code),
    expiresAt: new Date(Date.now() + RESET_MINUTES * 60 * 1000),
  }
  // Une nouvelle demande remplace la précédente.
  await db.passwordReset.upsert({
    where: { userId: user.id },
    create: { userId: user.id, ...data },
    update: data,
  })
  return { email: user.email, code }
}

/** Ne connecte pas : la double authentification reste demandée ensuite. */
export async function resetPassword(
  input: { email: string; code: string; password: string },
  ip: string,
): Promise<void> {
  const email = input.email.trim().toLowerCase()
  const [byAccount, byIp] = await Promise.all([
    allowAttempt(`reset:account:${sha256(email)}`, 10, 900),
    allowAttempt(`reset:ip:${ip}`, 30, 900),
  ])
  if (!byAccount || !byIp) throw new UserError('Trop d’essais. Réessaie dans 15 minutes.')
  // Calculé avant de chercher le compte, pour une durée de réponse semblable.
  const passwordHash = await hashPassword(passwordSchema.parse(input.password))
  const user = await db.user.findFirst({
    where: { email, deletedAt: null },
    select: { id: true },
  })
  const codeHash = resetHash(user?.id ?? '', cleanCode(input.code))
  const done = await db.$transaction(async (tx) => {
    if (!user) return false
    const used = await tx.passwordReset.deleteMany({
      where: { userId: user.id, codeHash, expiresAt: { gt: new Date() } },
    })
    if (used.count === 0) return false
    await tx.user.update({ where: { id: user.id }, data: { passwordHash } })
    await tx.session.deleteMany({ where: { userId: user.id } })
    return true
  })
  if (!done) throw new UserError('Code incorrect ou expiré.')
  await clearAttempts(`login:account:${sha256(email)}`)
}

export type LoginResult = { status: 'ok'; token: string; expiresAt: Date } | { status: 'totp' }

export async function login(
  input: { email: string; password: string; code: string },
  ip: string,
): Promise<LoginResult> {
  const email = input.email.trim().toLowerCase()
  const accountKey = `login:account:${sha256(email)}`
  // Le compte de démonstration est partagé : un visiteur qui se trompe dix fois
  // ne doit pas le bloquer pour tous. La limite par adresse IP reste.
  const [byAccount, byIp] = await Promise.all([
    isDemoAccount(email) || allowAttempt(accountKey, 10, 900),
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
    if (!(await consumeSecondFactor(user, input.code))) throw new UserError(BAD_LOGIN)
  }

  await clearAttempts(accountKey)
  await purgeAttempts()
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
  return { id, name, email, role, hasTotp: totpSecret !== null, visitor: isDemoAccount(email) }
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
