'use client'

import { readMessageAction, trashMessageAction } from '@/app/manage/actions'

export function MessageActions({ id, read }: { id: string; read: boolean }) {
  return (
    <div className="row">
      {!read && (
        <button type="button" onClick={() => readMessageAction(id)}>
          Marquer comme lu
        </button>
      )}
      <button type="button" onClick={() => trashMessageAction(id)}>
        Supprimer
      </button>
    </div>
  )
}
