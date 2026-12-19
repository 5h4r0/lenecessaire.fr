'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Result } from '@/lib/run'

export type SaveState =
  | { kind: 'saved' | 'pending' | 'saving' }
  | { kind: 'error'; message: string }

/**
 * Enregistre une seconde après la dernière frappe, un envoi à la fois : deux
 * envois simultanés porteraient le même numéro de révision et se gêneraient.
 */
export function useAutosave<T>(
  value: T,
  initialRevision: number,
  save: (value: T, revision: number) => Promise<Result<number>>,
  /** Appelé après le dernier enregistrement, si on quitte l'écran après une modification. */
  onLeave: () => void,
) {
  const [state, setState] = useState<SaveState>({ kind: 'saved' })
  const latest = useRef(value)
  const saved = useRef(value)
  const revision = useRef(initialRevision)
  const running = useRef<Promise<boolean> | null>(null)
  const saveRef = useRef(save)
  saveRef.current = save
  const first = useRef(value)
  const leaveRef = useRef(onLeave)
  leaveRef.current = onLeave
  latest.current = value

  const flush = useCallback(async (): Promise<boolean> => {
    while (running.current) await running.current
    if (latest.current === saved.current) return true
    const job = (async () => {
      while (latest.current !== saved.current) {
        const sending = latest.current
        setState({ kind: 'saving' })
        const result = await saveRef.current(sending, revision.current).catch(() => ({
          ok: false as const,
          error: 'Connexion perdue. Ton texte reste à l’écran.',
        }))
        if (!result.ok) {
          setState({ kind: 'error', message: result.error })
          return false
        }
        revision.current = result.data
        saved.current = sending
      }
      setState({ kind: 'saved' })
      return true
    })()
    running.current = job
    const success = await job
    running.current = null
    return success
  }, [])

  useEffect(() => {
    if (value === saved.current) return
    setState((current) => (current.kind === 'saving' ? current : { kind: 'pending' }))
    const timer = setTimeout(flush, 1000)
    return () => clearTimeout(timer)
  }, [value, flush])

  // Un lien de l'application ne déclenche pas `beforeunload` : sans cet envoi, la
  // dernière seconde de frappe était perdue.
  useEffect(
    () => () => {
      if (latest.current !== first.current) void flush().then(() => leaveRef.current())
    },
    [flush],
  )

  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (latest.current !== saved.current) event.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  return { state, flush }
}
