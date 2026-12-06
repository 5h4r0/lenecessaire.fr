'use client'

import { createContext, type ReactNode, useContext, useMemo, useState } from 'react'
import type { MediaInfo } from '@/core/media'

export type LinkTarget = {
  id: string
  title: string
  path: string
  online: boolean
  locale: string
}

type EditorData = {
  media: Record<string, MediaInfo>
  remember: (items: MediaInfo[]) => void
  targets: LinkTarget[]
}

const Context = createContext<EditorData | null>(null)

type Props = { media: Record<string, MediaInfo>; targets: LinkTarget[]; children: ReactNode }

/** Médias et pages connus des formulaires. Un fichier envoyé y entre aussitôt. */
export function EditorDataProvider({ media: initial, targets, children }: Props) {
  const [media, setMedia] = useState(initial)
  const value = useMemo(
    () => ({
      media,
      targets,
      remember: (items: MediaInfo[]) =>
        setMedia((current) => ({ ...current, ...Object.fromEntries(items.map((m) => [m.id, m])) })),
    }),
    [media, targets],
  )
  return <Context value={value}>{children}</Context>
}

export function useEditorData(): EditorData {
  const value = useContext(Context)
  if (!value) throw new Error('EditorDataProvider manquant')
  return value
}
