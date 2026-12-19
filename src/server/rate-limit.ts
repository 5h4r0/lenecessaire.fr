import 'server-only'
import { db } from './db'

/** Compte un essai ; `false` si la limite est dépassée. Atomique en base. */
export async function allowAttempt(key: string, max: number, windowSeconds: number) {
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO rate_limits (key, count, reset_at)
    VALUES (${key}, 1, now() + make_interval(secs => ${windowSeconds}))
    ON CONFLICT (key) DO UPDATE SET
      count = CASE WHEN rate_limits.reset_at < now() THEN 1 ELSE rate_limits.count + 1 END,
      reset_at = CASE WHEN rate_limits.reset_at < now()
        THEN now() + make_interval(secs => ${windowSeconds}) ELSE rate_limits.reset_at END
    RETURNING count`
  return (rows[0]?.count ?? 1) <= max
}

/** Les clés contiennent des adresses IP : pas de raison de les garder après coup. */
export const purgeAttempts = () =>
  db.$executeRaw`DELETE FROM rate_limits WHERE reset_at < now() - interval '1 day'`

export const clearAttempts = (key: string) => db.rateLimit.deleteMany({ where: { key } })
