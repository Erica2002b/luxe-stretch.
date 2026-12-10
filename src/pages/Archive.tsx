import { Link } from 'react-router-dom'
import { archivedRoutines, conditioningRoutines } from '../data/routines'

export function Archive() {
  return (
    <main className="app-shell">
      <Link to="/" className="muted">
        Luxe Stretch
      </Link>
      <h1 className="font-display" style={{ margin: 0, fontSize: '2.3rem', lineHeight: 1 }}>
        Archive
      </h1>
      <p style={{ margin: 0 }}>
        Older stretch guides are archived, not deleted. Conditioning and pole strength cards stay separate from the flexibility progression system.
      </p>

      <h2 className="font-display" style={{ margin: '0.5rem 0 0', fontSize: '1.5rem' }}>
        Archived stretch guides
      </h2>
      <div style={{ display: 'grid', gap: '0.5rem' }}>
        {archivedRoutines.map((r) => (
          <article key={r.id} className="card">
            <p style={{ margin: 0, fontWeight: 700 }}>{r.title}</p>
            <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.92rem' }}>
              {r.purpose}
            </p>
          </article>
        ))}
      </div>

      <h2 className="font-display" style={{ margin: '0.5rem 0 0', fontSize: '1.5rem' }}>
        Conditioning kept separate
      </h2>
      <p className="muted" style={{ margin: 0 }}>
        Strength, glute, and pole technique cards are preserved here so they are not mixed into stretch routines.
      </p>
      <div style={{ display: 'grid', gap: '0.5rem' }}>
        {conditioningRoutines.map((r) => (
          <article key={r.id} className="card">
            <p style={{ margin: 0, fontWeight: 700 }}>{r.title}</p>
            <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.92rem' }}>
              {r.line}
            </p>
          </article>
        ))}
      </div>
    </main>
  )
}
