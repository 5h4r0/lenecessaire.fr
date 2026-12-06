'use client'

import { useCallback, useState } from 'react'

type History<T> = { past: T[]; present: T; future: T[]; changedAt: number; generation: number }

const MERGE_MS = 800
const MAX_STEPS = 100

/** Annuler / rétablir. La frappe rapprochée compte pour une seule étape. */
export function useHistory<T>(initial: T) {
  const [state, setState] = useState<History<T>>({
    past: [],
    present: initial,
    future: [],
    changedAt: 0,
    generation: 0,
  })

  const set = useCallback((update: (current: T) => T, merge = false) => {
    const now = Date.now()
    setState((s) => {
      const present = update(s.present)
      if (present === s.present) return s
      const merged = merge && now - s.changedAt < MERGE_MS && s.past.length > 0
      return {
        past: merged ? s.past : [...s.past, s.present].slice(-MAX_STEPS),
        present,
        future: [],
        changedAt: merge ? now : 0,
        generation: s.generation,
      }
    })
  }, [])

  const undo = useCallback(
    () =>
      setState((s) => {
        const previous = s.past.at(-1)
        if (previous === undefined) return s
        return {
          past: s.past.slice(0, -1),
          present: previous,
          future: [s.present, ...s.future],
          changedAt: 0,
          generation: s.generation + 1,
        }
      }),
    [],
  )

  const redo = useCallback(
    () =>
      setState((s) => {
        const [next, ...future] = s.future
        if (next === undefined) return s
        return {
          past: [...s.past, s.present],
          present: next,
          future,
          changedAt: 0,
          generation: s.generation + 1,
        }
      }),
    [],
  )

  return {
    value: state.present,
    set,
    undo,
    redo,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    /** Change après annuler/rétablir : les champs de texte riche se rechargent. */
    generation: state.generation,
  }
}
