import { exerciseById } from '../data/exercises/catalog'
import { BODY_POSITION_LABEL, positionForExercise, positionRank } from '../data/positions'
import { routineById } from '../data/routines'
import { tutorialById } from '../data/tutorials/registry'
import type { ExerciseDose, SideKey } from '../data/types'
import type { PhaseLog, PhaseLogStatus, Settings } from './storage'
import { loadBaselines } from './storage'

export type Phase = {
  id: string
  moveId: string
  moveName: string
  section: string
  label: string
  side: SideKey
  kind: 'hold' | 'reps' | 'warmup'
  seconds: number | null
  target?: string
  exercise: boolean
  cue: string
  avoid: string
  help: string
  expectedFeel: string
  photo: string
  watch?: string
  watchLabel: string
  watchEmbed?: string
  watchProvider?: string
  watchStartSeconds?: number
  watchPlayback?: 'youtube-embed' | 'external-page' | 'none'
  note?: string
  primaryTarget: string
}

function mergeDose(base: ExerciseDose, override?: Partial<ExerciseDose>): ExerciseDose {
  return { ...base, ...override }
}

function resolveSeconds(dose: ExerciseDose, exerciseId: string, side: SideKey): number | null {
  if (dose.kind === 'reps') return null
  const baseline = loadBaselines().find((b) => b.exerciseId === exerciseId && b.side === side)
  if (baseline?.holdSeconds) return baseline.holdSeconds
  if (dose.seconds != null) return dose.seconds
  if (dose.secondsMin != null && dose.secondsMax != null) {
    return Math.round((dose.secondsMin + dose.secondsMax) / 2)
  }
  if (dose.secondsMin != null) return dose.secondsMin
  return 30
}

export function buildPhases(
  routineId: string,
  settings: Settings,
  options: { picks?: string[]; modeId?: string } = {},
): Phase[] {
  const routine = routineById.get(routineId)
  if (!routine) return []

  let items = routine.items
  if (options.modeId && routine.modes) {
    const mode = routine.modes.find((m) => m.id === options.modeId)
    if (mode) items = mode.items
  }

  const pickSet = options.picks?.length ? new Set(options.picks) : null
  const phases: Phase[] = []

  const orderedItems = items
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => {
      const rank = positionRank(a.entry.exerciseId) - positionRank(b.entry.exerciseId)
      return rank !== 0 ? rank : a.index - b.index
    })
    .map((row) => row.entry)

  for (const item of orderedItems) {
    if (pickSet) {
      if (!pickSet.has(item.exerciseId)) {
        // Optional daily extras (e.g. upper trap) stay out unless picked.
        // After-pole / gentle-back only include explicit picks.
        if (item.optional || routineId === 'after-pole' || routineId === 'gentle-back') continue
      }
    } else if (item.optional && (routineId === 'daily-full-body' || routineId === 'pole-shoulder')) {
      // Optional catalog extras are off by default unless the user opts in via picks.
      continue
    }

    const exercise = exerciseById.get(item.exerciseId)
    if (!exercise) continue

    const dose = mergeDose(exercise.dose, item.doseOverride)
    const sideOrder: SideKey[] = dose.sides
      ? settings.leftFirst
        ? ['left', 'right']
        : ['right', 'left']
      : ['both']
    const rounds = Math.max(1, dose.rounds)
    const section = BODY_POSITION_LABEL[positionForExercise(exercise.id)]

    for (const side of sideOrder) {
      for (let round = 0; round < rounds; round += 1) {
        const sideLabel = side === 'both' ? 'Hold' : side === 'left' ? 'Left' : 'Right'
        const label =
          dose.sides
            ? rounds > 1
              ? `${sideLabel} ${round + 1}`
              : sideLabel
            : rounds > 1
              ? `${round + 1} of ${rounds}`
              : dose.kind === 'warmup'
                ? 'Warm-up'
                : 'Hold'
        const seconds = resolveSeconds(dose, exercise.id, side === 'both' ? 'both' : side)
        const tutorial = tutorialById.get(exercise.id)
        phases.push({
          id: `${exercise.id}-${side}-${round}-${phases.length}`,
          moveId: exercise.id,
          moveName: exercise.name,
          section,
          label,
          side,
          kind: dose.kind === 'warmup' ? 'warmup' : dose.kind,
          seconds: dose.kind === 'reps' ? null : seconds,
          target: dose.kind === 'reps' ? dose.target : undefined,
          exercise: dose.kind === 'hold' && !dose.warmup,
          cue: exercise.alignmentCues.slice(0, 2).join('. ') + '.',
          avoid: exercise.commonMistakes[0] ? `Avoid: ${exercise.commonMistakes[0]}` : '',
          help: `${exercise.setup} ${exercise.movement}`,
          expectedFeel: exercise.expectedFeel,
          photo: exercise.photo,
          watch: exercise.tutorialUrl || undefined,
          watchLabel: exercise.watchLabel,
          watchEmbed: tutorial?.embedUrl,
          watchProvider: tutorial?.videoProvider ?? exercise.tutorialProvider,
          watchStartSeconds: tutorial?.startSeconds,
          watchPlayback: tutorial?.playbackType,
          note: exercise.imageNotes,
          primaryTarget: exercise.primaryTarget,
        })
      }
    }
  }

  return phases
}

export function estimateDurationMs(
  routineId: string,
  settings: Settings,
  options: { picks?: string[]; modeId?: string } = {},
) {
  const phases = buildPhases(routineId, settings, options)
  const transition = settings.transitionSec * 1000
  let total = 0
  for (const phase of phases) {
    if (phase.kind === 'reps') total += 25_000
    else total += (phase.seconds ?? 30) * 1000
    total += transition + settings.getSet * 1000
  }
  return total
}

export function formatClock(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(total / 60)
  const s = total % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export function formatMinutes(ms: number) {
  if (ms <= 0) return '0m'
  const mins = Math.round(ms / 60000)
  if (mins < 1) return '<1m'
  return `${mins}m`
}

export function classifyPhase(activeMs: number, budgetMs: number | null): PhaseLogStatus {
  if (activeMs < 400) return 'skipped'
  if (budgetMs != null && activeMs + 900 >= budgetMs) return 'completed'
  if (activeMs >= 400) return 'partial'
  return 'skipped'
}

export function summarizeLog(log: PhaseLog[]) {
  return {
    completed: log.filter((e) => e.status === 'completed').length,
    partial: log.filter((e) => e.status === 'partial').length,
    skipped: log.filter((e) => e.status === 'skipped').length,
    activeMs: log
      .filter((e) => e.status !== 'skipped')
      .reduce((sum, e) => sum + e.activeMs, 0),
  }
}

export function dayStreak(dates: number[]) {
  if (!dates.length) return 0
  const days = [
    ...new Set(
      dates.map((d) => {
        const x = new Date(d)
        x.setHours(0, 0, 0, 0)
        return x.getTime()
      }),
    ),
  ].sort((a, b) => b - a)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const set = new Set(days)
  let t = today.getTime()
  if (!set.has(t)) t -= 86400000
  let streak = 0
  while (set.has(t)) {
    streak += 1
    t -= 86400000
  }
  return streak
}
