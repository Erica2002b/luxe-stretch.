import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { beforePoleItemsForModes, routineById } from '../data/routines'
import { exerciseById } from '../data/exercises/catalog'
import { appendHistory, loadSession, saveSession, sessionPlayPath } from '../lib/storage'

function Toggle({
  on,
  title,
  body,
  onToggle,
}: {
  on: boolean
  title: string
  body: string
  onToggle: () => void
}) {
  return (
    <button type="button" className="toggle" aria-pressed={on} onClick={onToggle}>
      <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
        <span className="toggle-check" aria-hidden>
          ✓
        </span>
        <span>
          <p style={{ margin: 0, fontSize: '1.05rem', fontWeight: 650 }}>{title}</p>
          <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.92rem' }}>
            {body}
          </p>
        </span>
      </div>
    </button>
  )
}

export function Setup() {
  const [params] = useSearchParams()
  const kind = params.get('kind') ?? 'before-pole'
  const navigate = useNavigate()
  const routine = routineById.get(kind)

  const [modeId, setModeId] = useState(routine?.modes?.[0]?.id ?? '')
  const [modeIds, setModeIds] = useState<string[]>(['standard'])
  const [picked, setPicked] = useState<string[]>([])
  const [easyPace, setEasyPace] = useState(false)
  const splitStyle = kind === 'daily-mobility' || kind === 'strength-a' || kind === 'strength-b'

  const mode = useMemo(
    () => routine?.modes?.find((m) => m.id === modeId) ?? routine?.modes?.[0],
    [routine, modeId],
  )

  const selectable = useMemo(() => {
    const items = mode?.items ?? routine?.items ?? []
    return items.filter(
      (i) =>
        i.optional ||
        kind === 'after-pole' ||
        kind === 'gentle-back' ||
        kind === 'back-discomfort' ||
        kind === 'daily-mobility' ||
        kind === 'strength-a' ||
        kind === 'strength-b',
    )
  }, [mode, routine, kind])

  if (!routine) {
    return (
      <main className="app-shell">
        <p>Unknown setup.</p>
        <Link to="/">Home</Link>
      </main>
    )
  }

  function goPlay(flow: string, extra: Record<string, string | undefined> = {}) {
    const active = loadSession()
    if (active && active.routineId !== flow) {
      const ok = window.confirm(
        `You have an unfinished “${active.title}” session. Start this one and leave that one paused?`,
      )
      if (!ok) {
        navigate(sessionPlayPath(active))
        return
      }
    }
    const qs = new URLSearchParams({ flow })
    Object.entries(extra).forEach(([k, v]) => {
      if (v) qs.set(k, v)
    })
    navigate(`/play?${qs.toString()}`)
  }

  function skipStretchingToday() {
    saveSession(null)
    appendHistory({
      id: `rest-${Date.now()}`,
      at: Date.now(),
      routineId: 'rest',
      title: 'Rest day · skipped stretching',
      completed: 0,
      partial: 0,
      skipped: 0,
      activeMs: 0,
      note: 'Chose not to stretch for recovery or lower-back comfort.',
    })
    navigate('/?rest=1')
  }

  // rest entries intentionally keep activeMs at 0 for history totals

  const showModePicker = Boolean(routine.modes?.length)
  const multiFocus = kind === 'before-pole'
  const selectedModeKey = multiFocus ? (modeIds.length ? modeIds.join(',') : 'standard') : modeId
  const combinedCount = multiFocus ? beforePoleItemsForModes(modeIds.length ? modeIds : ['standard']).length : 0
  const afterStyle = kind === 'after-pole'
  const gentleStyle = kind === 'gentle-back' || kind === 'back-discomfort'

  return (
    <main className="app-shell">
      <Link to="/" className="muted">
        Luxe Stretch
      </Link>
      <h1 className="font-display" style={{ margin: 0, fontSize: '2.2rem', lineHeight: 1 }}>
        {routine.title}
      </h1>
      <p style={{ margin: 0 }}>{routine.purpose}</p>
      <p className="muted" style={{ margin: 0 }}>
        {routine.safety}
      </p>

      {showModePicker ? (
        <div style={{ display: 'grid', gap: '0.5rem' }}>
          <p style={{ margin: 0, fontWeight: 700 }}>{multiFocus ? 'Choose one or more focuses' : 'Choose a mode'}</p>
          {multiFocus ? (
            <p className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>
              Pick all of the above, or any combination. The warm-up stays, and each focus adds or swaps its own moves.
            </p>
          ) : null}
          {multiFocus ? (
            <div className="row">
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setModeIds(routine.modes!.map((mode) => mode.id))}
              >
                All of the above
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setModeIds(['standard'])}>
                Standard only
              </button>
            </div>
          ) : null}
          {routine.modes!.map((m) => (
            <Toggle
              key={m.id}
              on={multiFocus ? modeIds.includes(m.id) : modeId === m.id}
              title={m.label}
              body={`${m.items.length} movements`}
              onToggle={() => {
                if (multiFocus) {
                  setModeIds((current) =>
                    current.includes(m.id) ? current.filter((id) => id !== m.id) : [...current, m.id],
                  )
                  return
                }
                setModeId(m.id)
                setPicked([])
              }}
            />
          ))}
          {multiFocus ? (
            <p className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>
              {combinedCount} movements in this combination
            </p>
          ) : null}
        </div>
      ) : null}

      {(afterStyle || gentleStyle) && (mode || routine.items.length) ? (
        <>
          <p style={{ margin: 0, fontWeight: 700 }}>
            {afterStyle
              ? 'Select modules / stretches to include'
              : kind === 'back-discomfort'
                ? 'Optional finish — only if the earlier moves felt comfortable'
                : 'Optional movements — only what feels good'}
          </p>
          {(mode?.items ?? routine.items)
            .filter((entry) => kind !== 'back-discomfort' || entry.optional)
            .map((entry) => {
            const ex = exerciseById.get(entry.exerciseId)
            if (!ex) return null
            const on = picked.includes(entry.exerciseId)
            return (
              <Toggle
                key={entry.exerciseId}
                on={on}
                title={ex.name}
                body={entry.optional ? 'Optional' : ex.expectedFeel}
                onToggle={() =>
                  setPicked((list) =>
                    list.includes(entry.exerciseId)
                      ? list.filter((id) => id !== entry.exerciseId)
                      : [...list, entry.exerciseId],
                  )
                }
              />
            )
          })}
        </>
      ) : null}

      {splitStyle ? (
        <>
          <Toggle
            on={easyPace}
            title="Easy day"
            body="Halve the repetitions and do one hold."
            onToggle={() => setEasyPace((v) => !v)}
          />
          <p style={{ margin: 0, fontWeight: 700 }}>Optional split preparation</p>
          {selectable
            .filter((entry) => entry.optional)
            .map((entry) => {
              const ex = exerciseById.get(entry.exerciseId)
              if (!ex) return null
              const on = picked.includes(entry.exerciseId)
              return (
                <Toggle
                  key={entry.exerciseId}
                  on={on}
                  title={ex.name}
                  body={entry.exerciseId === 'middle-split-prep' ? 'Use after the cross-body shoulder stretch.' : 'Use after the half split.'}
                  onToggle={() =>
                    setPicked((list) =>
                      list.includes(entry.exerciseId)
                        ? list.filter((id) => id !== entry.exerciseId)
                        : [...list, entry.exerciseId],
                    )
                  }
                />
              )
            })}
        </>
      ) : null}

      {kind === 'before-pole' ? (
        <p className="card muted" style={{ margin: 0 }}>
          Dynamic mobility alone does not replace movement-specific preparation and gradual skill rehearsal before demanding pole activity.
        </p>
      ) : null}

      {gentleStyle ? (
        <button type="button" className="btn btn-ghost" onClick={skipStretchingToday}>
          Skip stretching today
        </button>
      ) : null}

      <button
        type="button"
        className="btn btn-primary"
        style={{ width: '100%', minHeight: '3.3rem' }}
        disabled={afterStyle && picked.length === 0}
        onClick={() => {
          if (afterStyle || gentleStyle) {
            const picks =
              gentleStyle && modeId === 'sore-day' && picked.length === 0
                ? (mode?.items.filter((i) => !i.optional).map((i) => i.exerciseId) ?? ['easy-walk'])
                : picked
            if (afterStyle && picks.length === 0) return
            goPlay(kind, {
              mode: selectedModeKey || undefined,
              picks: picks.length ? picks.join(',') : undefined,
            })
            return
          }
          goPlay(kind, {
            mode: selectedModeKey || undefined,
            picks: picked.length ? picked.join(',') : undefined,
            pace: easyPace ? 'easy' : undefined,
          })
        }}
      >
        {afterStyle && picked.length === 0 ? 'Pick at least one' : 'Start'}
      </button>

      {selectable.length === 0 && !afterStyle && !gentleStyle ? (
        <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
          Duration is calculated from holds, reps, sides, get-set, and transitions in Settings.
        </p>
      ) : null}
    </main>
  )
}
