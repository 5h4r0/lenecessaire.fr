'use client'

import AppError from './(app)/error'

/** Quand même le menu ne peut pas s'afficher, par exemple si la base est arrêtée. */
export default function ManageError({ retry }: { retry: () => void }) {
  return (
    <main className="login">
      <AppError retry={retry} />
    </main>
  )
}
