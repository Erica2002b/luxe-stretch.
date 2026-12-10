import { Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { exerciseCatalog } from '../data/exercises/catalog'

export function Library() {
  const [q, setQ] = useState('')
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase()
    if (!needle) return exerciseCatalog
    return exerciseCatalog.filter(
      (e) =>
        e.name.toLowerCase().includes(needle) ||
        e.id.includes(needle) ||
        e.primaryTarget.includes(needle) ||
        e.aliases.some((a) => a.toLowerCase().includes(needle)),
    )
  }, [q])

  return (
    <main className="app-shell">
      <Link to="/" className="muted">
        Luxe Stretch
      </Link>
      <h1 className="font-display" style={{ margin: 0, fontSize: '2.3rem', lineHeight: 1 }}>
        Exercise library
      </h1>
      <p className="muted" style={{ margin: 0 }}>
        Central records with tutorial verification status. Videos are not marked visually verified unless actually watched.
      </p>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search exercises"
        style={{
          minHeight: '3rem',
          borderRadius: '0.85rem',
          border: '1px solid var(--line)',
          background: 'var(--paper)',
          padding: '0 0.9rem',
        }}
      />
      <div style={{ display: 'grid', gap: '0.55rem' }}>
        {filtered.map((e) => (
          <article key={e.id} className="card">
            <div style={{ display: 'grid', gridTemplateColumns: '5.5rem 1fr', gap: '0.75rem' }}>
              <img
                src={e.photo}
                alt=""
                style={{ width: '5.5rem', height: '5.5rem', objectFit: 'cover', borderRadius: '0.75rem' }}
              />
              <div>
                <p style={{ margin: 0, fontWeight: 700 }}>{e.name}</p>
                <p className="muted" style={{ margin: '0.25rem 0 0', fontSize: '0.88rem' }}>
                  {e.primaryTarget.replace('_', ' ')} · {e.movementType} · image {e.imageVerification}
                </p>
                <p style={{ margin: '0.35rem 0 0', fontSize: '0.92rem' }}>{e.expectedFeel}</p>
                {e.tutorialUrl ? (
                  <a href={e.tutorialUrl} target="_blank" rel="noreferrer" style={{ display: 'inline-block', marginTop: '0.4rem' }}>
                    {e.watchLabel}
                  </a>
                ) : (
                  <span className="muted" style={{ display: 'inline-block', marginTop: '0.4rem' }}>
                    No tutorial link
                  </span>
                )}
                <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.82rem' }}>
                  {e.verificationStatus.replaceAll('_', ' ')} · {e.verificationDate}
                </p>
                <p className="muted" style={{ margin: '0.2rem 0 0', fontSize: '0.82rem' }}>
                  {e.verificationNotes}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </main>
  )
}
