import { db } from '@/server/db'

/** Vide la base, après avoir vérifié qu'il s'agit bien de celle de test. */
export async function resetDatabase() {
  const rows = await db.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`
  if (!rows[0]?.name.endsWith('_test')) throw new Error('Refus : ce n’est pas une base de test.')
  await db.$executeRaw`TRUNCATE users, sessions, password_resets, products, orders, order_items, rate_limits, documents, versions, redirects, terms,
    document_terms, media, site_settings, contact_messages, used_challenges, imported_items CASCADE`
}
