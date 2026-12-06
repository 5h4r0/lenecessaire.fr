import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  countRecoveryCodes,
  createPasswordReset,
  createUser,
  disableTotp,
  enableTotp,
  login,
  resetPassword,
  userFromToken,
} from '@/server/auth'
import { notifyMessage } from '@/server/contact'
import { db } from '@/server/db'
import { isMailReady } from '@/server/mail'
import { patchSettings, saveSettings } from '@/server/settings'
import { createTotpSecret, totpCode } from '@/server/totp'
import { resetDatabase } from '../reset'
import { startSmtp } from '../smtp'

const email = 'a@test.fr'
const password = 'motdepasse-solide'
const next = 'nouveau-motdepasse'
let userId = ''

beforeEach(async () => {
  await resetDatabase()
  userId = (await createUser({ name: 'A', email, password, role: 'OWNER' })).id
})
afterEach(() => vi.unstubAllEnvs())

const open = async (code = '', secret = password) => {
  const result = await login({ email, password: secret, code }, 'ip')
  if (result.status !== 'ok') throw new Error('code demandé')
  return result.token
}
const request = async () => {
  const reset = await createPasswordReset(email)
  if (!reset) throw new Error('code attendu')
  return reset.code
}

describe('mot de passe oublié', () => {
  it('change le mot de passe une seule fois et ferme les sessions', async () => {
    const token = await open()
    const code = await request()
    await resetPassword(
      { email, code: `${code.slice(0, 5)} ${code.slice(5)}`, password: next },
      'ip',
    )
    expect(await userFromToken(token)).toBeNull()
    await expect(open()).rejects.toThrow('incorrect')
    await open('', next)
    await expect(resetPassword({ email, code, password }, 'ip')).rejects.toThrow('expiré')
  })

  it('refuse un code expiré, remplacé ou destiné à un autre compte', async () => {
    const first = await request()
    const second = await request()
    await expect(resetPassword({ email, code: first, password: next }, 'ip')).rejects.toThrow(
      'expiré',
    )
    await createUser({ name: 'B', email: 'b@test.fr', password, role: 'EDITOR' })
    await createPasswordReset('b@test.fr')
    await expect(
      resetPassword({ email: 'b@test.fr', code: second, password: next }, 'ip'),
    ).rejects.toThrow('expiré')
    await db.passwordReset.updateMany({ data: { expiresAt: new Date(0) } })
    await expect(resetPassword({ email, code: second, password: next }, 'ip')).rejects.toThrow(
      'expiré',
    )
    await open()
  })

  it('ne prépare rien pour un compte inconnu ou supprimé, et limite les demandes', async () => {
    expect(await createPasswordReset('inconnu@test.fr')).toBeNull()
    for (let i = 0; i < 5; i++) expect(await createPasswordReset(email)).not.toBeNull()
    expect(await createPasswordReset(email)).toBeNull()
    await db.rateLimit.deleteMany()
    await db.user.update({ where: { id: userId }, data: { deletedAt: new Date() } })
    expect(await createPasswordReset(email)).toBeNull()
  })

  it('bloque les essais répétés, même avec le bon code ensuite', async () => {
    const code = await request()
    for (let i = 0; i < 10; i++)
      await expect(
        resetPassword({ email, code: 'faux', password: next }, `ip${i}`),
      ).rejects.toThrow('expiré')
    await expect(resetPassword({ email, code, password: next }, 'x')).rejects.toThrow(
      'Trop d’essais',
    )
  })
})

describe('codes de secours', () => {
  const enable = async () => {
    const secret = createTotpSecret()
    return enableTotp(userId, secret, totpCode(secret, Math.floor(Date.now() / 30_000)))
  }

  it('remplacent le téléphone, une seule fois chacun', async () => {
    const [first = '', second = ''] = await enable()
    await open(first)
    await expect(open(first)).rejects.toThrow('incorrect')
    expect(await countRecoveryCodes(userId)).toBe(7)
    await expect(open('0000000000')).rejects.toThrow('incorrect')
    await disableTotp(userId, second)
    expect(await countRecoveryCodes(userId)).toBe(0)
    await open()
  })

  it('ne sont pas lisibles en base', async () => {
    const codes = await enable()
    const row = await db.user.findUniqueOrThrow({
      where: { id: userId },
      select: { recoveryCodes: true },
    })
    for (const code of codes) expect(row.recoveryCodes.join()).not.toContain(code)
  })

  it('restent demandés après un mot de passe oublié', async () => {
    await enable()
    await resetPassword({ email, code: await request(), password: next }, 'ip')
    expect((await login({ email, password: next, code: '' }, 'ip')).status).toBe('totp')
  })
})

describe('e-mail du formulaire', () => {
  const message = {
    name: 'Zoé\r\nBcc: pirate@test.fr',
    email: 'zoe@test.fr',
    phone: '',
    message: 'Bonjour, un devis pour l’été ?',
  }

  it('prévient l’entreprise, répond au visiteur et n’ajoute aucun destinataire', async () => {
    vi.stubEnv('SMTP_HOST', '127.0.0.1')
    vi.stubEnv('SMTP_PORT', '2526')
    vi.stubEnv('MAIL_FROM', 'contact@site.test')
    const smtp = await startSmtp(2526)
    try {
      await saveSettings({ name: 'Maçonnerie' })
      await notifyMessage(message)
      await patchSettings({
        business: {
          ...(await saveSettings({ name: 'Maçonnerie' })).business,
          email: 'pro@test.fr',
        },
      })
      await notifyMessage(message)
    } finally {
      await smtp.close()
    }
    expect(smtp.received.map((mail) => mail.to)).toEqual([[email], ['pro@test.fr']])
    const mail = smtp.received[1]
    expect(mail?.text).toContain('un devis pour l’été ?')
    expect(mail?.raw).toMatch(/^From: .*<contact@site\.test>/m)
    expect(mail?.raw).toMatch(/^Reply-To:[\s\S]*?<zoe@test\.fr>/m)
    const [headers = ''] = mail?.raw.split('\r\n\r\n') ?? []
    expect(headers).toMatch(/^Subject:/m)
    expect(headers).not.toMatch(/^Bcc:/im)
  })

  it('n’est pas considéré comme réglé sans mot de passe', () => {
    expect(isMailReady()).toBe(false)
    vi.stubEnv('SMTP_HOST', 'smtp.test')
    vi.stubEnv('MAIL_FROM', 'contact@site.test')
    vi.stubEnv('SMTP_USER', 'contact@site.test')
    expect(isMailReady()).toBe(false)
    vi.stubEnv('SMTP_PASSWORD', 'x')
    expect(isMailReady()).toBe(true)
  })
})
