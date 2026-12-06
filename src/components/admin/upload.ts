import type { MediaInfo } from '@/core/media'

export async function uploadFile(file: File): Promise<MediaInfo> {
  const body = new FormData()
  body.set('file', file)
  const response = await fetch('/manage/upload', { method: 'POST', body })
  const result = (await response.json().catch(() => ({}))) as MediaInfo & { error?: string }
  if (!response.ok) throw new Error(`${file.name} : ${result.error ?? "l'envoi a échoué."}`)
  return result
}
