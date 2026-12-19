'use client'

/**
 * Dernier recours, quand la mise en page elle-même échoue : la base ne répond pas,
 * par exemple. Aucune charte ni feuille de style n'est disponible ici.
 */
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <html lang="fr">
      <body style={{ font: '18px/1.6 system-ui, sans-serif', margin: 0 }}>
        <title>Site momentanément indisponible</title>
        <main style={{ maxWidth: '34rem', margin: '20vh auto 0', padding: '0 1.5rem' }}>
          <h1 style={{ fontSize: '1.8rem', lineHeight: 1.2 }}>Site momentanément indisponible</h1>
          <p>Un problème technique empêche l’affichage. Réessayez dans un instant.</p>
          <button
            type="button"
            onClick={retry}
            style={{ font: 'inherit', padding: '0.6rem 1.2rem' }}
          >
            Réessayer
          </button>
        </main>
      </body>
    </html>
  )
}
