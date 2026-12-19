import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useEffect, useMemo, useState } from 'react'
import { exerciseById, exerciseCatalog } from '../data/exercises/catalog'
import { allMoveIds, moveDoseLabel, MY_ROUTINE_ID } from '../lib/customRoutine'
import { estimateDurationMs, formatMinutes } from '../lib/session'
import {
  loadCustomRoutine,
  loadSession,
  loadSettings,
  saveCustomRoutine,
  sessionPlayPath,
} from '../lib/storage'

function moveMatches(query: string, id: string) {
  const exercise = exerciseById.get(id)
  if (!exercise) return false
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return (
    exercise.name.toLowerCase().includes(needle) ||
    exercise.id.includes(needle) ||
    exercise.primaryTarget.includes(needle) ||
    exercise.aliases.some((alias) => alias.toLowerCase().includes(needle))
  )
}

export function MyRoutine() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const startMode = params.get('start') === '1'
  const settings = useMemo(() => loadSettings(), [])
  const saved = loadCustomRoutine()
  const [title, setTitle] = useState(saved?.title || 'My routine')
  const [exerciseIds, setExerciseIds] = useState<string[]>(saved?.exerciseIds ?? [])
  const [query, setQuery] = useState('')
  const [todayIds, setTodayIds] = useState<string[]>(saved?.exerciseIds ?? [])
  const [savedNote, setSavedNote] = useState('')

  useEffect(() => {
    if (startMode) setTodayIds(exerciseIds)
  }, [startMode, exerciseIds])

  const available = useMemo(
    () => exerciseCatalog.filter((exercise) => !exerciseIds.includes(exercise.id) && moveMatches(query, exercise.id)),
    [exerciseIds, query],
  )

  function persist(nextTitle: string, nextIds: string[]) {
    const cleanTitle = nextTitle.trim() || 'My routine'
    saveCustomRoutine({ title: cleanTitle, exerciseIds: nextIds })
    setSavedNote('Saved on this device')
  }

  function updateIds(nextIds: string[]) {
    setExerciseIds(nextIds)
    persist(title, nextIds)
  }

  function move(index: number, delta: number) {
    const target = index + delta
    if (target < 0 || target >= exerciseIds.length) return
    const next = [...exerciseIds]
    const [row] = next.splice(index, 1)
    next.splice(target, 0, row)
    updateIds(next)
  }

  function startSession(picks: string[]) {
    if (!picks.length) return
    persist(title, exerciseIds)
    const active = loadSession()
    if (active && active.routineId !== MY_ROUTINE_ID) {
      const ok = window.confirm(
        `You have an unfinished “${active.title}” session. Start this one and leave that one paused?`,
      )
      if (!ok) {
        navigate(sessionPlayPath(active))
        return
      }
    }
    const allSaved = picks.length === exerciseIds.length && picks.every((id, index) => id === exerciseIds[index])
    const qs = new URLSearchParams({ flow: MY_ROUTINE_ID })
    if (!allSaved) qs.set('picks', picks.join(','))
    navigate(`/play?${qs.toString()}`)
  }

  if (startMode) {
    const chosen = exerciseIds.filter((id) => todayIds.includes(id))
    const duration =
      chosen.length > 0
        ? formatMinutes(estimateDurationMs(MY_ROUTINE_ID, settings, { picks: chosen }))
        : '0 min'
    return (
      <main className="app-shell">
        <Link to="/" className="muted">
          Luxe Stretch
        </Link>
        <h1 className="font-display" style={{ margin: 0, fontSize: '2.2rem', lineHeight: 1 }}>
          {title.trim() || 'My routine'}
        </h1>
        <p style={{ margin: 0 }}>Every saved move is selected. Uncheck anything you want to skip today.</p>
        {exerciseIds.length === 0 ? (
          <p className="card" style={{ margin: 0 }}>
            No moves saved yet. <Link to="/my-routine">Build your routine</Link> from the full move list first.
          </p>
        ) : (
          <>
            <div className="row">
              <button type="button" className="btn btn-ghost" onClick={() => setTodayIds(exerciseIds)}>
                Select all
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setTodayIds([])}>
                Clear
              </button>
            </div>
            {exerciseIds.map((id) => {
              const exercise = exerciseById.get(id)
              if (!exercise) return null
              const on = todayIds.includes(id)
              return (
                <button
                  key={id}
                  type="button"
                  className="toggle"
                  aria-pressed={on}
                  onClick={() =>
                    setTodayIds((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]))
                  }
                >
                  <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                    <span className="toggle-check" aria-hidden>
                      ✓
                    </span>
                    <span>
                      <p style={{ margin: 0, fontSize: '1.05rem', fontWeight: 650 }}>{exercise.name}</p>
                      <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.92rem' }}>
                        {moveDoseLabel(exercise)}
                      </p>
                    </span>
                  </div>
                </button>
              )
            })}
            <p className="muted" style={{ margin: 0 }}>
              {chosen.length} selected · ~{duration}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', minHeight: '3.3rem' }}
              disabled={chosen.length === 0}
              onClick={() => startSession(chosen)}
            >
              {chosen.length === 0 ? 'Pick at least one' : chosen.length === exerciseIds.length ? 'Start all' : 'Start selected'}
            </button>
          </>
        )}
        <Link to="/my-routine" className="btn btn-secondary" style={{ width: '100%' }}>
          Edit saved moves
        </Link>
      </main>
    )
  }

  return (
    <main className="app-shell">
      <Link to="/" className="muted">
        Luxe Stretch
      </Link>
      <h1 className="font-display" style={{ margin: 0, fontSize: '2.2rem', lineHeight: 1 }}>
        My routine
      </h1>
      <p style={{ margin: 0 }}>
        Build a routine from every move in the library. Save it, then pick which of those moves you want on a given day.
      </p>

      <label style={{ display: 'grid', gap: '0.35rem' }}>
        <span style={{ fontWeight: 700 }}>Routine name</span>
        <input
          value={title}
          onChange={(event) => {
            const next = event.target.value
            setTitle(next)
            persist(next, exerciseIds)
          }}
          style={{
            minHeight: '3rem',
            borderRadius: '0.85rem',
            border: '1px solid var(--line)',
            background: 'var(--paper)',
            padding: '0 0.9rem',
          }}
        />
      </label>

      <div className="row">
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => updateIds([...exerciseIds, ...allMoveIds().filter((id) => !exerciseIds.includes(id))])}
        >
          Add every move
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => updateIds([])} disabled={exerciseIds.length === 0}>
          Clear saved moves
        </button>
      </div>

      <p style={{ margin: 0, fontWeight: 700 }}>Saved moves · {exerciseIds.length}</p>
      {savedNote ? (
        <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
          {savedNote}
        </p>
      ) : null}
      {exerciseIds.length === 0 ? (
        <p className="muted" style={{ margin: 0 }}>
          Nothing saved yet. Add moves below, or add every move and remove the ones you do not want.
        </p>
      ) : (
        exerciseIds.map((id, index) => {
          const exercise = exerciseById.get(id)
          if (!exercise) return null
          return (
            <article key={id} className="card" style={{ display: 'grid', gap: '0.55rem' }}>
              <div>
                <p style={{ margin: 0, fontWeight: 700 }}>
                  {index + 1}. {exercise.name}
                </p>
                <p className="muted" style={{ margin: '0.25rem 0 0', fontSize: '0.9rem' }}>
                  {moveDoseLabel(exercise)}
                </p>
              </div>
              <div className="row">
                <button type="button" className="btn btn-ghost" onClick={() => move(index, -1)} disabled={index === 0}>
                  Up
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => move(index, 1)}
                  disabled={index === exerciseIds.length - 1}
                >
                  Down
                </button>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => updateIds(exerciseIds.filter((item) => item !== id))}
                >
                  Remove
                </button>
              </div>
            </article>
          )
        })
      )}

      <p style={{ margin: 0, fontWeight: 700 }}>Add from the library</p>
      <input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search moves"
        style={{
          minHeight: '3rem',
          borderRadius: '0.85rem',
          border: '1px solid var(--line)',
          background: 'var(--paper)',
          padding: '0 0.9rem',
        }}
      />
      {available.length === 0 ? (
        <p className="muted" style={{ margin: 0 }}>
          {query.trim() ? 'No matching moves left to add.' : 'Every move is already in your routine.'}
        </p>
      ) : (
        available.map((exercise) => (
          <button
            key={exercise.id}
            type="button"
            className="card card-link"
            onClick={() => updateIds([...exerciseIds, exercise.id])}
            style={{ textAlign: 'left', width: '100%' }}
          >
            <p style={{ margin: 0, fontWeight: 700 }}>{exercise.name}</p>
            <p className="muted" style={{ margin: '0.25rem 0 0', fontSize: '0.9rem' }}>
              {moveDoseLabel(exercise)} · Add
            </p>
          </button>
        ))
      )}

      <button
        type="button"
        className="btn btn-primary"
        style={{ width: '100%', minHeight: '3.3rem' }}
        disabled={exerciseIds.length === 0}
        onClick={() => {
          persist(title, exerciseIds)
          navigate('/my-routine?start=1')
        }}
      >
        {exerciseIds.length === 0 ? 'Add a move to start' : 'Choose today’s moves'}
      </button>
    </main>
  )
}
