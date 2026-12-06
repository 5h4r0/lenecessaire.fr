'use server'

import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { after } from 'next/server'
import { z } from 'zod'
import { documentContentSchema } from '@/blocks/schema'
import { PRODUCT_NAME } from '@/core/brand'
import { UserError } from '@/core/errors'
import { siteSettingsSchema } from '@/core/settings'
import { clientIp, errorMessage } from '@/lib/request'
import { clearSessionCookie, readToken, requireAction, setSessionCookie } from '@/lib/session'
import * as auth from '@/server/auth'
import { db } from '@/server/db'
import * as documents from '@/server/documents'
import { isMailReady, sendMail } from '@/server/mail'
import * as media from '@/server/media'
import { allowAttempt } from '@/server/rate-limit'
import { patchSettings } from '@/server/settings'
import { applyStarter } from '@/server/starter'
import { createTotpSecret, totpUri } from '@/server/totp'

export type Result<T = null> = { ok: true; data: T } | { ok: false; error: string }

async function run<T>(
  role: auth.CurrentUser['role'],
  work: (user: auth.CurrentUser) => Promise<T>,
): Promise<Result<T>> {
  try {
    return { ok: true, data: await work(await requireAction(role)) }
  } catch (error) {
    return { ok: false, error: errorMessage(error) }
  }
}

const id = z.uuid()
const locale = z.enum(['fr', 'en', 'es'])
const kind = z.enum(['PAGE', 'POST', 'SERVICE', 'PROJECT'])

/** Menus, horaires et listes apparaissent partout : tout le site est renouvelé. */
const refreshSite = () => revalidatePath('/', 'layout')

// --- Connexion -------------------------------------------------------------

const loginSchema = z.object({
  email: z.string().max(300),
  password: z.string().max(200),
  code: z.string().max(20).default(''),
})

export type LoginState = { error?: string; needsCode?: boolean; email?: string }

export async function loginAction(_state: LoginState, form: FormData): Promise<LoginState> {
  const input = loginSchema.safeParse(Object.fromEntries(form))
  if (!input.success) return { error: 'Saisie invalide.' }
  try {
    const result = await auth.login(input.data, clientIp(await headers()))
    if (result.status === 'totp') return { needsCode: true, email: input.data.email }
    await setSessionCookie(result.token, result.expiresAt)
  } catch (error) {
    return {
      error: errorMessage(error),
      email: input.data.email,
      needsCode: input.data.code !== '',
    }
  }
  redirect('/manage')
}

export async function logoutAction() {
  const token = await readToken()
  if (token) await auth.logout(token)
  await clearSessionCookie()
  redirect('/manage/login')
}

const emailInput = z.string().trim().min(1, 'Indique ton e-mail.').max(300)

async function sendResetCode(email: string) {
  const reset = await auth.createPasswordReset(email)
  if (!reset) return
  await sendMail({
    to: [reset.email],
    fromName: PRODUCT_NAME,
    subject: 'Ton code pour changer de mot de passe',
    text: [
      `Ton code : ${reset.code.slice(0, 5)} ${reset.code.slice(5)}`,
      '',
      `Recopie-le dans la page « Mot de passe oublié ». Il est valable ${auth.RESET_MINUTES} minutes et ne sert qu’une fois.`,
      '',
      'Si tu n’as rien demandé, ignore cet e-mail et ne donne ce code à personne : ton mot de passe ne change pas.',
    ].join('\n'),
  })
}

export async function forgotPasswordAction(input: unknown): Promise<Result> {
  try {
    const email = emailInput.parse(input)
    if (!isMailReady())
      throw new UserError(
        'L’envoi d’e-mails n’est pas encore réglé. Contacte la personne qui gère ton site.',
      )
    if (!(await allowAttempt(`forgot:ip:${clientIp(await headers())}`, 20, 3600)))
      throw new UserError('Trop de demandes. Réessaie dans une heure.')
    // Après la réponse : ni son contenu ni sa durée ne disent si le compte existe.
    after(() => sendResetCode(email).catch((error) => console.error('E-mail non envoyé :', error)))
    return { ok: true, data: null }
  } catch (error) {
    return { ok: false, error: errorMessage(error) }
  }
}

export async function resetPasswordAction(input: unknown): Promise<Result> {
  try {
    const data = z
      .object({ email: emailInput, code: z.string().max(20), password: auth.passwordSchema })
      .parse(input)
    await auth.resetPassword(data, clientIp(await headers()))
    return { ok: true, data: null }
  } catch (error) {
    return { ok: false, error: errorMessage(error) }
  }
}

// --- Contenus --------------------------------------------------------------

export async function createDocumentAction(input: unknown) {
  return run('EDITOR', async (user) => {
    const data = z.object({ type: kind, title: z.string() }).parse(input)
    if (data.type === 'PAGE' && user.role !== 'OWNER')
      throw new UserError('Seul le propriétaire peut créer une page.')
    return (await documents.createDocument(data)).id
  })
}

export async function saveDraftAction(input: unknown) {
  return run('EDITOR', async () => {
    const data = z
      .object({ id, revision: z.number().int(), title: z.string(), content: documentContentSchema })
      .parse(input)
    return documents.saveDraft(data.id, data.revision, data)
  })
}

export async function publishAction(input: unknown) {
  return run('EDITOR', async (user) => {
    const data = z.object({ id, at: z.iso.datetime().optional() }).parse(input)
    await documents.publishDocument(data.id, user.id, data.at ? new Date(data.at) : undefined)
    refreshSite()
    return null
  })
}

export async function unpublishAction(input: unknown) {
  return run('EDITOR', async () => {
    await documents.unpublishDocument(id.parse(input))
    refreshSite()
    return null
  })
}

export async function restoreVersionAction(input: unknown) {
  return run('EDITOR', async (user) => {
    const data = z.object({ id, versionId: id }).parse(input)
    await documents.restoreVersion(data.id, data.versionId, user.id)
    refreshSite()
    return null
  })
}

export async function trashAction(input: unknown) {
  return run('EDITOR', async () => {
    await documents.trashDocument(id.parse(input))
    refreshSite()
    return null
  })
}

export async function untrashAction(input: unknown) {
  return run('EDITOR', async () => {
    await documents.untrashDocument(id.parse(input))
    refreshSite()
    return null
  })
}

export async function changeSlugAction(input: unknown) {
  return run('EDITOR', async () => {
    const data = z.object({ id, slug: z.string().min(1).max(200) }).parse(input)
    const slug = await documents.changeSlug(data.id, data.slug)
    refreshSite()
    return slug
  })
}

export async function translateAction(input: unknown) {
  return run('EDITOR', async () => {
    const data = z.object({ id, locale }).parse(input)
    return (await documents.createTranslation(data.id, data.locale)).id
  })
}

export async function setTermsAction(input: unknown) {
  return run('EDITOR', async () => {
    const names = z.array(z.string().max(80)).max(30)
    const data = z.object({ id, categories: names, tags: names }).parse(input)
    await documents.setTerms(data.id, 'CATEGORY', data.categories)
    await documents.setTerms(data.id, 'TAG', data.tags)
    refreshSite()
    return null
  })
}

// --- Médias ----------------------------------------------------------------

export async function listMediaAction(input: unknown) {
  return run('EDITOR', () =>
    media.listMedia(z.enum(['IMAGE', 'AUDIO', 'VIDEO', 'PDF']).optional().parse(input)),
  )
}

export async function updateAltAction(input: unknown) {
  return run('EDITOR', async () => {
    const data = z.object({ id, alt: z.string().max(300) }).parse(input)
    await media.updateAlt(data.id, data.alt)
    refreshSite()
    return null
  })
}

export async function trashMediaAction(input: unknown) {
  return run('EDITOR', async () => {
    await media.trashMedia(id.parse(input))
    return null
  })
}

// --- Réglages --------------------------------------------------------------

const shape = siteSettingsSchema.shape

/**
 * Ne valide que les rubriques envoyées. Sans ce tri, Zod remplirait les absentes
 * avec leur valeur par défaut : enregistrer les horaires effacerait l'équipe.
 */
function parsePresent<T extends object>(schema: z.ZodType<T>, input: unknown): Partial<T> {
  const present = new Set(Object.keys(z.record(z.string(), z.unknown()).parse(input)))
  const parsed = Object.entries(schema.parse(input)).filter(([key]) => present.has(key))
  return Object.fromEntries(parsed) as Partial<T>
}

const activityPatch = z
  .object({ hours: shape.hours, team: shape.team, reviews: shape.reviews })
  .partial()

/** Ce qu'un rédacteur peut changer : horaires, équipe, avis. */
export async function saveActivityAction(input: unknown) {
  return run('EDITOR', async () => {
    await patchSettings(parsePresent(activityPatch, input))
    refreshSite()
    return null
  })
}

const sitePatch = z
  .object({
    name: shape.name,
    tagline: shape.tagline,
    logo: shape.logo,
    demo: shape.demo,
    locales: shape.locales,
    business: shape.business,
    theme: shape.theme,
    menus: shape.menus,
  })
  .partial()

export async function saveSiteAction(input: unknown) {
  return run('OWNER', async () => {
    await patchSettings(parsePresent(sitePatch, input))
    refreshSite()
    return null
  })
}

export async function applyStarterAction(input: unknown) {
  return run('OWNER', async (user) => {
    const data = z
      .object({ trade: z.string().max(50), name: shape.name, demo: z.boolean() })
      .parse(input)
    await applyStarter({ ...data, authorId: user.id })
    refreshSite()
    return null
  })
}

// --- Messages --------------------------------------------------------------

export async function readMessageAction(input: unknown) {
  return run('EDITOR', async () => {
    await db.contactMessage.update({ where: { id: id.parse(input) }, data: { readAt: new Date() } })
    revalidatePath('/manage', 'layout')
    return null
  })
}

export async function trashMessageAction(input: unknown) {
  return run('EDITOR', async () => {
    await db.contactMessage.update({
      where: { id: id.parse(input) },
      data: { deletedAt: new Date() },
    })
    revalidatePath('/manage', 'layout')
    return null
  })
}

// --- Comptes ---------------------------------------------------------------

export async function createUserAction(input: unknown) {
  return run('OWNER', async () => {
    await auth.createUser(auth.newUserSchema.parse(input))
    revalidatePath('/manage/users')
    return null
  })
}

export async function removeUserAction(input: unknown) {
  return run('OWNER', async (user) => {
    const target = id.parse(input)
    if (target === user.id) throw new UserError('Tu ne peux pas supprimer ton propre compte.')
    await db.$transaction([
      db.user.update({
        where: { id: target },
        // L'e-mail est libéré pour pouvoir recréer un compte plus tard.
        data: { deletedAt: new Date(), email: `supprime-${target}` },
      }),
      db.session.deleteMany({ where: { userId: target } }),
    ])
    revalidatePath('/manage/users')
    return null
  })
}

export async function changePasswordAction(input: unknown) {
  return run('EDITOR', async (user) => {
    const data = z.object({ current: z.string().max(200), next: z.string() }).parse(input)
    await auth.changePassword(user.id, data.current, data.next)
    return null
  })
}

export async function startTotpAction() {
  return run('EDITOR', async (user) => {
    const { toString: renderQr } = await import('qrcode')
    const secret = createTotpSecret()
    const svg = await renderQr(totpUri(secret, user.email, PRODUCT_NAME), {
      type: 'svg',
      margin: 1,
    })
    return { secret, qr: `data:image/svg+xml;utf8,${encodeURIComponent(svg)}` }
  })
}

export async function enableTotpAction(input: unknown) {
  return run('EDITOR', async (user) => {
    const data = z
      .object({ secret: z.string().regex(/^[A-Z2-7]{32}$/), code: z.string().max(20) })
      .parse(input)
    const codes = await auth.enableTotp(user.id, data.secret, data.code)
    revalidatePath('/manage/account')
    return codes
  })
}

export async function disableTotpAction(input: unknown) {
  return run('EDITOR', async (user) => {
    await auth.disableTotp(user.id, z.string().max(20).parse(input))
    revalidatePath('/manage/account')
    return null
  })
}
