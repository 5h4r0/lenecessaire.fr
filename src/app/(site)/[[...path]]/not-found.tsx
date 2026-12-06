import { LABELS } from '@/blocks/labels'

export default function NotFound() {
  return (
    <main className="page-head missing">
      <div className="wrap">
        <h1>{LABELS.fr.missingTitle}</h1>
        <p className="lead">{LABELS.fr.missingText}</p>
        <a className="btn" href="/">
          {LABELS.fr.home}
        </a>
      </div>
    </main>
  )
}
