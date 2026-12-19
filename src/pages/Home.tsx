import { Link, useNavigate } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { activeStretchRoutines } from '../data/routines'
import { evidencePrinciples, principleReferences, principlesDisclaimer } from '../data/principles'
import { MY_ROUTINE_ID } from '../lib/customRoutine'
import {
  loadCustomRoutine,
  loadSession,
  loadSettings,
  needsBackupNudge,
  sessionPlayPath,
  type ActiveSession,
} from '../lib/storage'
import { estimateDurationMs, formatMinutes } from '../lib/session'

export function Home() {
  const navigate = useNavigate()
  const [session, setSession] = useState<ActiveSession | null>(null)
  const [backupNudge, setBackupNudge] = useState(false)
  const [customCount, setCustomCount] = useState(0)
  const [customTitle, setCustomTitle] = useState('My routine')
  const settings = useMemo(() => loadSettings(), [])

  useEffect(() => {
    setSession(loadSession())
    setBackupNudge(needsBackupNudge())
    const custom = loadCustomRoutine()
    setCustomCount(custom?.exerciseIds.length ?? 0)
    setCustomTitle(custom?.title || 'My routine')
  }, [])

  function startFresh(path: string) {
    const active = loadSession()
    if (active) {
      const ok = window.confirm(
        `You have an unfinished “${active.title}” session. Start something else and leave that one paused?`,
      )
      if (!ok) {
        navigate(sessionPlayPath(active))
        return
      }
    }
    navigate(path)
  }

  const quick = activeStretchRoutines.find((r) => r.id === 'quick-stretch')
  const featured = activeStretchRoutines.filter((r) => r.category === 'primary')

  return (
    <main className="app-shell">
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
        <div>
          <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
            Crystal’s current routines
          </p>
          <h1 className="brand">Luxe Stretch</h1>
        </div>
        <Link to="/settings" className="muted" style={{ fontSize: '0.95rem' }}>
          Settings
        </Link>
      </header>

      <p style={{ margin: 0 }}>
        Daily mobility, quick daily, before and after pole, back discomfort, floorwork, and strength A/B.
        Each routine follows the card order, with the same timers, voice, and form cues.
      </p>

      {backupNudge ? (
        <Link to="/backup" className="banner banner-warn">
          It’s been a while. Save a backup before you migrate or clear anything.
        </Link>
      ) : null}

      {session ? (
        <Link
          to={sessionPlayPath(session)}
          className="banner banner-resume"
        >
          Resume {session.title} · step {session.index + 1}
        </Link>
      ) : null}

      {quick ? (
        <button
          type="button"
          className="hero-cta"
          onClick={() => startFresh('/play?flow=quick-stretch')}
          style={{ border: 0, textAlign: 'left', width: '100%' }}
        >
          <h2>Quick Daily</h2>
          <p>
            {quick.line} · ~{formatMinutes(estimateDurationMs(quick.id, settings))}
          </p>
        </button>
      ) : null}

      <section className="card" style={{ display: 'grid', gap: '0.65rem' }}>
        <div>
          <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
            Your own list
          </p>
          <h2 className="font-display" style={{ margin: '0.15rem 0 0', fontSize: '1.55rem', lineHeight: 1 }}>
            {customTitle}
          </h2>
          <p className="muted" style={{ margin: '0.4rem 0 0', fontSize: '0.95rem' }}>
            {customCount
              ? `${customCount} saved ${customCount === 1 ? 'move' : 'moves'} from the full library. Pick which ones to do today.`
              : 'Make a routine with any of your moves, then choose which ones to do that day.'}
            {customCount
              ? ` · ~${formatMinutes(estimateDurationMs(MY_ROUTINE_ID, settings))}`
              : ''}
          </p>
        </div>
        <div className="row">
          {customCount ? (
            <button type="button" className="btn btn-primary" onClick={() => startFresh('/my-routine?start=1')}>
              Start or pick today
            </button>
          ) : null}
          <button
            type="button"
            className={customCount ? 'btn btn-secondary' : 'btn btn-primary'}
            onClick={() => navigate('/my-routine')}
          >
            {customCount ? 'Edit moves' : 'Build my routine'}
          </button>
        </div>
      </section>

      <div style={{ display: 'grid', gap: '0.55rem' }}>
        {featured.map((routine) => {
          const needsSetup =
            Boolean(routine.modes?.length) ||
            routine.id === 'back-discomfort' ||
            routine.id === 'daily-mobility' ||
            routine.id === 'strength-a' ||
            routine.id === 'strength-b' ||
            false
          const to = needsSetup ? `/setup?kind=${routine.id}` : `/play?flow=${routine.id}`
          const est = formatMinutes(estimateDurationMs(routine.id, settings, { modeId: routine.modes?.[0]?.id }))
          return (
            <button
              key={routine.id}
              type="button"
              className="card card-link"
              onClick={() => startFresh(to)}
              style={{ textAlign: 'left', width: '100%' }}
            >
              <p className="font-display" style={{ margin: 0, fontSize: '1.4rem', lineHeight: 1 }}>
                {routine.title}
              </p>
              <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.95rem' }}>
                {routine.line} · ~{est}
              </p>
            </button>
          )
        })}
      </div>

      <button
        type="button"
        className="card card-link"
        onClick={() => startFresh('/play?flow=stretch-swaps')}
        style={{ textAlign: 'left', width: '100%' }}
      >
        <p className="font-display" style={{ margin: 0, fontSize: '1.4rem', lineHeight: 1 }}>
          Stretch Swaps
        </p>
        <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.95rem' }}>
          Optional replacements for a similar stretch.
        </p>
      </button>

      <details className="card">
        <summary className="font-display" style={{ fontSize: '1.25rem', cursor: 'pointer' }}>
          How this program thinks
        </summary>
        <ul style={{ margin: '0.75rem 0 0', paddingLeft: '1.1rem' }}>
          {evidencePrinciples.slice(0, 6).map((p) => (
            <li key={p} style={{ marginBottom: '0.35rem' }}>
              {p}
            </li>
          ))}
        </ul>
        <p className="muted" style={{ margin: '0.75rem 0 0', fontSize: '0.9rem' }}>
          {principlesDisclaimer}
        </p>
        <div style={{ display: 'grid', gap: '0.35rem', marginTop: '0.4rem' }}>
          {principleReferences.slice(0, 4).map((ref) => (
            <a key={ref.url} href={ref.url} target="_blank" rel="noreferrer" className="muted" style={{ fontSize: '0.9rem' }}>
              {ref.label}
            </a>
          ))}
        </div>
      </details>

      <nav className="footer-nav">
        <Link to="/planner">Weekly plan</Link>
        <Link to="/progress">Progress</Link>
        <Link to="/history">History</Link>
        <Link to="/my-routine">My routine</Link>
        <Link to="/library">Exercise library</Link>
        <Link to="/archive">Archive</Link>
        <Link to="/backup">Backup</Link>
        <Link to="/settings">Settings</Link>
      </nav>
    </main>
  )
}
