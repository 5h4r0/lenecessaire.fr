// Seul fichier d'ici sans `server-only` : calcul pur, sans base ni secret, que les
// tests du navigateur importent directement.
import { createHmac, randomBytes } from 'node:crypto'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
const STEP_SECONDS = 30

export function createTotpSecret(): string {
  return Array.from(randomBytes(32), (byte) => ALPHABET[byte % 32]).join('')
}

function decodeBase32(secret: string): Buffer {
  let bits = ''
  for (const char of secret) bits += ALPHABET.indexOf(char).toString(2).padStart(5, '0')
  const bytes = bits.match(/.{8}/g) ?? []
  return Buffer.from(bytes.map((byte) => Number.parseInt(byte, 2)))
}

/** Code à 6 chiffres de la RFC 6238 (SHA-1, 30 secondes). */
export function totpCode(secret: string, step: number): string {
  const counter = Buffer.alloc(8)
  counter.writeBigUInt64BE(BigInt(step))
  const digest = createHmac('sha1', decodeBase32(secret)).update(counter).digest()
  const offset = (digest.at(-1) as number) & 0xf
  return String((digest.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0')
}

/**
 * Renvoie l'intervalle accepté, ou `null`. Un intervalle déjà utilisé est
 * refusé : un code intercepté ne peut pas resservir.
 */
export function verifyTotp(secret: string, code: string, lastStep: number, now = Date.now()) {
  const current = Math.floor(now / 1000 / STEP_SECONDS)
  for (const step of [current, current - 1, current + 1]) {
    if (step > lastStep && totpCode(secret, step) === code) return step
  }
  return null
}

export const totpUri = (secret: string, email: string, issuer: string): string =>
  `otpauth://totp/${encodeURIComponent(`${issuer}:${email}`)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`
