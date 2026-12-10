import { Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { routineById } from '../data/routines'
import { cycleFocus, weekNumberFromHistory } from '../lib/progression'
import { loadData, loadHistory, saveSettings, type Settings } from '../lib/storage'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const DEFAULT_FOCUS = [
  'Front-split progression',
  'Daily mobility / optional upper body',
  'Middle splits + selected pancake work',
  'Daily mobility or pole prep',
  'Daily mobility or recovery',
  'Alternating priority session',
  'Gentle recovery or rest',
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
    settings.saturdayTrack === 'A' ? 'front-split' : 'straddle-pancake'

  return (
    <main className="app-shell">
      <Link to="/" className="muted">
        Luxe Stretch
      </Link>
      <h1 className="font-display" style={{ margin: 0, fontSize: '2.3rem', lineHeight: 1 }}>
        Weekly plan
      </h1>
      <p style={{ margin: 0 }}>
        Default three focused lower-body days with easy days between. Avoid stacking demanding overlapping sessions on consecutive days.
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
            Week A front splits · Week B straddle & pancake
          </span>
        </span>
        <select
          value={settings.saturdayTrack}
          onChange={(e) => {
            const saturdayTrack = e.target.value as 'A' | 'B'
            const weekPlan = settings.weekPlan.slice()
            weekPlan[5] = saturdayTrack === 'A' ? 'front-split' : 'straddle-pancake'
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
          const id = index === 5 ? saturdayId : settings.weekPlan[index] ?? 'daily-full-body'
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
                  'front-split',
                  'middle-split',
                  'straddle-pancake',
                  'daily-full-body',
                  'pole-shoulder',
                  'before-pole',
                  'after-pole',
                  'gentle-back',
                  'quick-stretch',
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
        When combining middle-split and pancake work, pick a reduced set from each rather than stacking both full routines. Heavy pole, floorwork, and filming days count toward recovery decisions.
      </p>
    </main>
  )
}
