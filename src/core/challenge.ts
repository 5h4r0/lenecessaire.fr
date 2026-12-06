/**
 * Anti-spam sans service externe : le navigateur cherche un nombre dont
 * l'empreinte commence par assez de zéros. Invisible pour une personne,
 * coûteux pour un robot qui envoie en masse.
 */
export const DIFFICULTY_BITS = 14

export function hasLeadingZeroBits(hash: Uint8Array, bits: number): boolean {
  const whole = Math.floor(bits / 8)
  for (let i = 0; i < whole; i++) if (hash[i] !== 0) return false
  const rest = bits % 8
  return rest === 0 || (hash[whole] as number) >> (8 - rest) === 0
}

export async function solves(challenge: string, answer: number, bits: number): Promise<boolean> {
  const bytes = new TextEncoder().encode(`${challenge}:${answer}`)
  return hasLeadingZeroBits(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), bits)
}
