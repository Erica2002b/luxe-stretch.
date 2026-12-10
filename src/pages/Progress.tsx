import { Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import {
  STAGE_LABELS,
  applyStageAdvance,
  blockExercise,
  evaluateProgression,
} from '../lib/progression'
import {
  addMeasurement,
  loadBaselines,
  loadHistory,
  loadMeasurements,
  loadSettings,
  upsertBaseline,
} from '../lib/storage'
import { formatVolume, trackedTargets, weeklyVolume } from '../lib/volume'
import type { ExerciseBaseline, ProgressionStage, SideKey } from '../data/types'
import { exerciseById } from '../data/exercises/catalog'

const PRIORITY_IDS = [
  'front-split-supported',
  'half-split-supported',
  'middle-split-supported',
  'seated-straddle',
  'pancake-straddle',
  'hip-flexor-half-kneeling',
  'hamstring-supine',
]

export function ProgressPage() {
  const [baselines, setBaselines] = useState(() => loadBaselines())
  const [measurements, setMeasurements] = useState(() => loadMeasurements())
  const history = useMemo(() => loadHistory(), [])
  const weekly = useMemo(() => weeklyVolume(history), [history])
  const settings = useMemo(() => loadSettings(), [])

  const [form, setForm] = useState({
    exerciseId: 'front-split-supported',
    side: 'right' as SideKey,
    note: '',
    supportHeightCm: '',
    holdSeconds: '30',
    stage: 'intermediate' as ProgressionStage,
  })

  const [measure, setMeasure] = useState({
    rightFront: '',
    leftFront: '',
    middle: '',
    straddle: '',
    pancake: '',
    supportNotes: '',
  })

  function refresh() {
    setBaselines(loadBaselines())
    setMeasurements(loadMeasurements())
  }

  function saveBaseline() {
    const baseline: ExerciseBaseline = {
      exerciseId: form.exerciseId,
      side: form.side,
      comfortableRangeNote: form.note,
      supportHeightCm: form.supportHeightCm ? Number(form.supportHeightCm) : null,
      holdSeconds: Number(form.holdSeconds) || 30,
      stage: form.stage,
      exposuresAtStage:
        baselines.find((b) => b.exerciseId === form.exerciseId && b.side === form.side)
          ?.exposuresAtStage ?? 0,
      lastComfortableAt:
        baselines.find((b) => b.exerciseId === form.exerciseId && b.side === form.side)
          ?.lastComfortableAt ?? null,
      blocked: false,
    }
    upsertBaseline(baseline)
    refresh()
  }

  return (
    <main className="app-shell">
      <Link to="/" className="muted">
        Luxe Stretch
      </Link>
      <h1 className="font-display" style={{ margin: 0, fontSize: '2.3rem', lineHeight: 1 }}>
        Progress
      </h1>
      <p style={{ margin: 0 }}>
        Track your current comfortable range — do not reset to beginner defaults. Measure about every two weeks with the same warm-up, camera, landmarks, and support.
      </p>
      <p className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>
        Photos are notes only. Joint angles are never auto-measured from images here.
      </p>

      <section className="card">
        <h2 className="font-display" style={{ margin: 0, fontSize: '1.4rem' }}>
          Current baselines
        </h2>
        <div style={{ display: 'grid', gap: '0.45rem', marginTop: '0.7rem' }}>
          <select value={form.exerciseId} onChange={(e) => setForm({ ...form, exerciseId: e.target.value })}>
            {PRIORITY_IDS.map((id) => (
              <option key={id} value={id}>
                {exerciseById.get(id)?.name ?? id}
              </option>
            ))}
          </select>
          <select value={form.side} onChange={(e) => setForm({ ...form, side: e.target.value as SideKey })}>
            <option value="right">Right</option>
            <option value="left">Left</option>
            <option value="both">Both / center</option>
          </select>
          <input
            placeholder="Comfortable range note"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
          />
          <input
            placeholder="Support height (cm)"
            value={form.supportHeightCm}
            onChange={(e) => setForm({ ...form, supportHeightCm: e.target.value })}
          />
          <input
            placeholder="Hold seconds"
            value={form.holdSeconds}
            onChange={(e) => setForm({ ...form, holdSeconds: e.target.value })}
          />
          <select
            value={form.stage}
            onChange={(e) => setForm({ ...form, stage: e.target.value as ProgressionStage })}
          >
            {(Object.keys(STAGE_LABELS) as ProgressionStage[]).map((s) => (
              <option key={s} value={s}>
                {STAGE_LABELS[s]}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-primary" onClick={saveBaseline}>
            Save baseline
          </button>
        </div>
      </section>

      <div style={{ display: 'grid', gap: '0.55rem' }}>
        {baselines.length === 0 ? (
          <p className="card muted" style={{ margin: 0 }}>
            No baselines yet. Enter your current level above.
          </p>
        ) : (
          baselines.map((b) => {
            const check = evaluateProgression(b, {
              stableTechnique: true,
              sharpPain: false,
              nerveLike: false,
              worsenedLater: false,
              userConfirms: false,
              rangeImproving: false,
              plateaued: b.exposuresAtStage >= 3,
              sore: false,
            })
            return (
              <article key={`${b.exerciseId}-${b.side}`} className="card">
                <p style={{ margin: 0, fontWeight: 700 }}>
                  {exerciseById.get(b.exerciseId)?.name ?? b.exerciseId} · {b.side}
                </p>
                <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.92rem' }}>
                  {STAGE_LABELS[b.stage]} · {b.holdSeconds}s · exposures {b.exposuresAtStage}
                  {b.supportHeightCm != null ? ` · support ${b.supportHeightCm}cm` : ''}
                </p>
                {b.comfortableRangeNote ? <p style={{ margin: '0.35rem 0 0' }}>{b.comfortableRangeNote}</p> : null}
                <p style={{ margin: '0.5rem 0 0', fontSize: '0.92rem' }}>{check.suggestion}</p>
                <div className="row" style={{ marginTop: '0.55rem' }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={!check.eligible}
                    onClick={() => {
                      const ok = window.confirm('Advance one stage for this side only?')
                      if (!ok) return
                      applyStageAdvance(b.exerciseId, b.side)
                      refresh()
                    }}
                  >
                    Advance stage
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={() => {
                      blockExercise(b.exerciseId, b.side, 'Blocked after sharp pain / nerve-like symptoms.')
                      refresh()
                    }}
                  >
                    Block
                  </button>
                </div>
              </article>
            )
          })
        )}
      </div>

      <section className="card">
        <h2 className="font-display" style={{ margin: 0, fontSize: '1.4rem' }}>
          Biweekly measurement
        </h2>
        <p className="muted" style={{ margin: '0.4rem 0 0', fontSize: '0.92rem' }}>
          Support heights in cm. Keep straddle width consistent for pancake comparisons.
        </p>
        <div style={{ display: 'grid', gap: '0.45rem', marginTop: '0.7rem' }}>
          <input placeholder="Right front-split support cm" value={measure.rightFront} onChange={(e) => setMeasure({ ...measure, rightFront: e.target.value })} />
          <input placeholder="Left front-split support cm" value={measure.leftFront} onChange={(e) => setMeasure({ ...measure, leftFront: e.target.value })} />
          <input placeholder="Middle-split support cm" value={measure.middle} onChange={(e) => setMeasure({ ...measure, middle: e.target.value })} />
          <input placeholder="Seated straddle angle (deg)" value={measure.straddle} onChange={(e) => setMeasure({ ...measure, straddle: e.target.value })} />
          <input placeholder="Pancake depth note" value={measure.pancake} onChange={(e) => setMeasure({ ...measure, pancake: e.target.value })} />
          <input placeholder="Support / setup notes" value={measure.supportNotes} onChange={(e) => setMeasure({ ...measure, supportNotes: e.target.value })} />
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              addMeasurement({
                id: `m-${Date.now()}`,
                at: Date.now(),
                rightFrontSplitSupportCm: measure.rightFront ? Number(measure.rightFront) : null,
                leftFrontSplitSupportCm: measure.leftFront ? Number(measure.leftFront) : null,
                middleSplitSupportCm: measure.middle ? Number(measure.middle) : null,
                seatedStraddleAngleDeg: measure.straddle ? Number(measure.straddle) : null,
                pancakeDepthNote: measure.pancake,
                supportNotes: measure.supportNotes,
              })
              setMeasure({ rightFront: '', leftFront: '', middle: '', straddle: '', pancake: '', supportNotes: '' })
              refresh()
            }}
          >
            Save measurement
          </button>
        </div>
      </section>

      {measurements.slice(0, 5).map((m) => (
        <article key={m.id} className="card">
          <p style={{ margin: 0, fontWeight: 700 }}>{new Date(m.at).toLocaleDateString()}</p>
          <p className="muted" style={{ margin: '0.35rem 0 0', fontSize: '0.92rem' }}>
            R {m.rightFrontSplitSupportCm ?? '—'} · L {m.leftFrontSplitSupportCm ?? '—'} · Mid {m.middleSplitSupportCm ?? '—'} · Straddle {m.seatedStraddleAngleDeg ?? '—'}°
          </p>
          {m.pancakeDepthNote ? <p style={{ margin: '0.35rem 0 0' }}>{m.pancakeDepthNote}</p> : null}
        </article>
      ))}

      <section className="card">
        <h2 className="font-display" style={{ margin: 0, fontSize: '1.4rem' }}>
          Weekly static volume
        </h2>
        <p className="muted" style={{ margin: '0.4rem 0 0', fontSize: '0.92rem' }}>
          Direct static stretching time by primary target. Warm-ups and rest are not counted. Research guides volume thinking — it is not a hard personal safety limit.
        </p>
        <div style={{ display: 'grid', gap: '0.35rem', marginTop: '0.7rem' }}>
          {trackedTargets().map((t) => (
            <div key={t} style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{t.replace('_', ' ')}</span>
              <strong>{formatVolume(weekly[t] ?? 0)}</strong>
            </div>
          ))}
        </div>
      </section>

      <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
        Get-set {settings.getSet}s · left first {String(settings.leftFirst)}
      </p>
    </main>
  )
}
