'use client'

/** Erreur imprévue : le menu reste affiché, le détail est dans le journal du serveur. */
export default function AppError({ retry }: { retry: () => void }) {
  return (
    <div className="admin-ui stack" role="alert">
      <h1>Un problème est survenu</h1>
      <p>Cette page ne peut pas s’afficher pour le moment. Réessaie dans un instant.</p>
      <div>
        <button className="primary" type="button" onClick={retry}>
          Réessayer
        </button>
      </div>
    </div>
  )
}
