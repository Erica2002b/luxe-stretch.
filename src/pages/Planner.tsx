import { Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { routineById } from '../data/routines'
import { cycleFocus, weekNumberFromHistory } from '../lib/progression'
import { loadData, loadHistory, saveSettings, type Settings } from '../lib/storage'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const DEFAULT_FOCUS = [
  'Strength A with mobility',
  'Before Pole, practice, then After Pole',
  'Daily Mobility, easy pace',
  'Strength B with mobility',
  'Before Pole, practice, then After Pole',
  'Daily Mobility, easy pace',
  'Rest, or Back Discomfort if stiff',
]

export function Planner() {
  const data = useMemo(() => loadData(), [])
  const [settings, setSettings] = useState<Settings>(data.settings)
  const history = useMemo(() => loadHistory(), [])
  const week = weekNumberFromHistory(history, settings.cycleStartedAt)
  const focus = cycleFocus(settings.cycleWeek || week)

  function update(patch: Partial<Settings>) {
    const next = { ...settings, ...patch }
    setSettings(next)
    saveSettings(next)
  }

  function setDay(index: number, routineId: string) {
    const weekPlan = settings.weekPlan.slice()
    weekPlan[index] = routineId
    update({ weekPlan })
  }

  const saturdayId =
    settings.saturdayTrack === 'A' ? 'floorwork' : 'before-pole'

  return (
    <main className="app-shell">
      <Link to="/" className="muted">
        Luxe Stretch
      </Link>
      <h1 className="font-display" style={{ margin: 0, fontSize: '2.3rem', lineHeight: 1 }}>
        Weekly plan
      </h1>
      <p style={{ margin: 0 }}>
        Monday is Strength A and Thursday is Strength B. Tuesday and Friday are pole days. Wednesday and Saturday are easy daily mobility. Sunday is rest.
      </p>

      <section className="card">
        <p className="pill">8-week framework · week {settings.cycleWeek}</p>
        <h2 className="font-display" style={{ margin: '0.6rem 0 0', fontSize: '1.4rem', lineHeight: 1.1 }}>
          {focus.title}
        </h2>
        <p style={{ margin: '0.5rem 0 0' }}>{focus.body}</p>
        <div className="row" style={{ marginTop: '0.75rem' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              update({
                cycleWeek: Math.max(1, settings.cycleWeek - 1),
              })
            }
          >
            − Week
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() =>
              update({
                cycleWeek: Math.min(8, settings.cycleWeek + 1),
              })
            }
          >
            + Week
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => update({ cycleStartedAt: Date.now(), cycleWeek: 1 })}
          >
            Start / reset cycle
          </button>
        </div>
      </section>

      <label className="card" style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', alignItems: 'center' }}>
        <span>
          <strong>Saturday track</strong>
          <span className="muted" style={{ display: 'block', fontSize: '0.92rem' }}>
            Week A floorwork · Week B before pole
          </span>
        </span>
        <select
          value={settings.saturdayTrack}
          onChange={(e) => {
            const saturdayTrack = e.target.value as 'A' | 'B'
            const weekPlan = settings.weekPlan.slice()
            weekPlan[5] = saturdayTrack === 'A' ? 'floorwork' : 'before-pole'
            update({ saturdayTrack, weekPlan })
          }}
          style={{ minHeight: '2.75rem', borderRadius: '0.75rem', border: '1px solid var(--line)', background: 'var(--paper)' }}
        >
          <option value="A">A · Front split</option>
          <option value="B">B · Straddle & pancake</option>
        </select>
      </label>

      <div style={{ display: 'grid', gap: '0.55rem' }}>
        {DAYS.map((day, index) => {
          const id = index === 5 ? saturdayId : settings.weekPlan[index] ?? 'daily-mobility'
          const routine = routineById.get(id)
          return (
            <article key={day} className="card">
              <p style={{ margin: 0, fontWeight: 700 }}>
                {day} · {DEFAULT_FOCUS[index]}
              </p>
              <select
                value={id}
                onChange={(e) => setDay(index, e.target.value)}
                style={{
                  marginTop: '0.55rem',
                  width: '100%',
                  minHeight: '2.8rem',
                  borderRadius: '0.75rem',
                  border: '1px solid var(--line)',
                  background: 'var(--paper)',
                  padding: '0 0.6rem',
                }}
              >
                {[
                  'daily-mobility',
                  'quick-stretch',
                  'before-pole',
                  'after-pole',
                  'back-discomfort',
                  'floorwork',
                  'strength-a',
                  'strength-b',
                  'rest',
                ].map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'rest' ? 'Rest' : routineById.get(opt)?.title ?? opt}
                  </option>
                ))}
              </select>
              {routine ? (
                <p className="muted" style={{ margin: '0.4rem 0 0', fontSize: '0.9rem' }}>
                  {routine.line}
                </p>
              ) : null}
            </article>
          )
        })}
      </div>

      <p className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>
        Strength days already include daily mobility. Keep back-discomfort days easy, and do not stack both strength sessions back to back.
      </p>
    </main>
  )
}
