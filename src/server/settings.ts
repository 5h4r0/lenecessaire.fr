import 'server-only'
import { type SiteSettingsData, siteSettingsSchema } from '@/core/settings'
import { db } from './db'

type Store = Pick<typeof db, 'siteSettings'>

async function read(store: Store): Promise<SiteSettingsData> {
  const row = await store.siteSettings.findUnique({ where: { id: 1 }, select: { data: true } })
  return siteSettingsSchema.parse(row?.data ?? { name: 'Mon site' })
}

async function write(store: Store, input: unknown): Promise<SiteSettingsData> {
  const data = siteSettingsSchema.parse(input)
  await store.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, data }, update: { data } })
  return data
}

export const getSettings = () => read(db)
export const saveSettings = (input: unknown) => write(db, input)

/** Ne remplace que les rubriques données, pour ne pas écraser les autres. */
export async function patchSettings(patch: Partial<SiteSettingsData>): Promise<SiteSettingsData> {
  return db.$transaction(async (tx) => {
    // Verrou : deux rubriques enregistrées en même temps s'effaceraient l'une l'autre.
    await tx.$queryRaw`SELECT id FROM site_settings WHERE id = 1 FOR UPDATE`
    return write(tx, { ...(await read(tx)), ...patch })
  })
}
