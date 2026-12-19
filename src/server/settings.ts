import 'server-only'
import { type SiteSettingsData, siteSettingsSchema } from '@/core/settings'
import { db } from './db'

export async function getSettings(): Promise<SiteSettingsData> {
  const row = await db.siteSettings.findUnique({ where: { id: 1 }, select: { data: true } })
  return siteSettingsSchema.parse(row?.data ?? { name: 'Mon site' })
}

export async function saveSettings(input: unknown): Promise<SiteSettingsData> {
  const data = siteSettingsSchema.parse(input)
  await db.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, data }, update: { data } })
  return data
}

/** Ne remplace que les rubriques données, pour ne pas écraser les autres. */
export async function patchSettings(patch: Partial<SiteSettingsData>): Promise<SiteSettingsData> {
  return saveSettings({ ...(await getSettings()), ...patch })
}
