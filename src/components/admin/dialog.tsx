'use client'

import { X } from 'lucide-react'
import { type MouseEvent, type ReactNode, useEffect, useRef } from 'react'

type Props = { title: string; onClose: () => void; children: ReactNode; side?: boolean }

/** Le clic tombe-t-il à côté de la fenêtre, sur le voile ? */
function isOutside(event: MouseEvent<HTMLDialogElement>): boolean {
  // Le voile appartient à la fenêtre, comme ses zones vides : seule la position les distingue.
  if (event.target !== event.currentTarget) return false
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect()
  const { clientX: x, clientY: y } = event
  return x < left || x > right || y < top || y > bottom
}

/** Fenêtre native : elle gère seule le clavier, la touche Échap et le focus. */
export function Dialog({ title, onClose, children, side = false }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])
  // Le geste doit commencer et finir dehors : sélectionner un texte en débordant ne ferme rien.
  const pressedOutside = useRef(false)
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: au clavier, Échap et le bouton « Fermer » font la même chose.
    <dialog
      ref={ref}
      className={side ? 'dialog dialog-side' : 'dialog'}
      onClose={onClose}
      onMouseDown={(event) => {
        pressedOutside.current = isOutside(event)
      }}
      onClick={(event) => {
        if (pressedOutside.current && isOutside(event)) onClose()
      }}
      aria-label={title}
    >
      <header>
        <h2>{title}</h2>
        <button type="button" className="icon" onClick={onClose} aria-label="Fermer">
          <X size={20} aria-hidden="true" />
        </button>
      </header>
      <div className="dialog-body">{children}</div>
    </dialog>
  )
}
