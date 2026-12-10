import { Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { clearHistory, loadHistory } from '../lib/storage'
import { dayStreak, formatMinutes } from '../lib/session'

export function History() {
  const [entries, setEntries] = useState(() => loadHistory())
  const streak = useMemo(
    () =>
      dayStreak(
        entries
          .filter((e) => e.routineId !== 'rest' && e.completed + e.partial > 0)
          .map((e) => e.at),
      ),
    [entries],
  )
  const weekCount = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86400000
    return entries.filter(
      (e) => e.at >= weekAgo && e.routineId !== 'rest' && e.completed + e.partial > 0,
    ).length
  }, [entries])
  const weekMs = useMemo(() => {
    const weekAgo = Date.now() - 7 * 86400000
    return entries.filter((e) => e.at >= weekAgo).reduce((sum, e) => sum + e.activeMs, 0)
  }, [entries])

  return (
    <main className="app-shell">
      <Link to="/" className="muted">
        Luxe Stretch
      </Link>
      <h1 className="font-display" style={{ margin: 0, fontSize: '2.4rem', lineHeight: 1 }}>
        History
      </h1>
      <div className="stat-grid">
        <div className="stat">
          <strong>{streak}</strong>
          <span className="muted">Day streak</span>
        </div>
        <div className="stat">
          <strong>{weekCount}</strong>
          <span className="muted">Last 7 days</span>
        </div>
        <div className="stat">
          <strong>{formatMinutes(weekMs)}</strong>
          <span className="muted">Active time</span>
        </div>
      </div>
      <p className="muted" style={{ margin: 0 }}>
        Only started holds count toward completed/partial. Skipping ahead without Start does not pad your streak.
      </p>
      <div style={{ display: 'grid', gap: '0.55rem' }}>
        {entries.length === 0 ? (
          <p className="card muted" style={{ margin: 0 }}>
            No sessions yet.
          </p>
        ) : (
          entries.map((entry) => (
            <article key={entry.id} className="card">
              <p style={{ margin: 0, fontWeight: 700 }}>{entry.title}</p>
              <p className="muted" style={{ margin: '0.3rem 0 0', fontSize: '0.92rem' }}>
                {new Date(entry.at).toLocaleString()} · done {entry.completed} · partial {entry.partial} · skipped{' '}
                {entry.skipped} · {formatMinutes(entry.activeMs)}
              </p>
              {entry.note ? <p style={{ margin: '0.35rem 0 0', fontSize: '0.92rem' }}>{entry.note}</p> : null}
            </article>
          ))
        )}
      </div>
      {entries.length ? (
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            if (window.confirm('Clear all history on this device? Export a backup first if you need it.')) {
              clearHistory()
              setEntries([])
            }
          }}
        >
          Clear history
        </button>
      ) : null}
    </main>
  )
}
