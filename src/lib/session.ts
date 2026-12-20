import { exerciseById } from '../data/exercises/catalog'
import { BODY_POSITION_LABEL, positionForExercise, positionRank } from '../data/positions'
import { beforePoleItemsForModes } from '../data/routines'
import { getRoutine, MY_ROUTINE_ID } from './customRoutine'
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
  /** Both sides share one card. Play walks these in order before leaving the card. */
  pairedSides?: SideKey[]
  sideSeconds?: Partial<Record<SideKey, number>>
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

/** Pull a countdown length out of targets like "15 seconds each side". */
export function secondsFromTarget(target: string | undefined): number | null {
  if (!target) return null
  const match = target.match(/(\d+)\s*(?:seconds|second|sec)\b/i)
  if (!match) return null
  const seconds = Number(match[1])
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null
}

function resolveSeconds(dose: ExerciseDose, exerciseId: string, side: SideKey): number | null {
  if (dose.kind === 'reps') return secondsFromTarget(dose.target)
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
  options: { picks?: string[]; modeId?: string; easy?: boolean } = {},
): Phase[] {
  const routine = getRoutine(routineId)
  if (!routine) return []

  let items = routine.items
  if (routineId === 'before-pole') {
    items = beforePoleItemsForModes((options.modeId ?? 'standard').split(','))
  } else if (options.modeId && routine.modes) {
    const mode = routine.modes.find((m) => m.id === options.modeId)
    if (mode) items = mode.items
  }

  const pickSet = options.picks?.length ? new Set(options.picks) : null
  const phases: Phase[] = []

  const orderedItems = routine.preserveOrder
    ? items
    : items
        .map((entry, index) => ({ entry, index }))
        .sort((a, b) => {
          const rank = positionRank(a.entry.exerciseId) - positionRank(b.entry.exerciseId)
          return rank !== 0 ? rank : a.index - b.index
        })
        .map((row) => row.entry)

  for (const item of orderedItems) {
    if (item.optional && !pickSet?.has(item.exerciseId)) continue
    if (
      pickSet &&
      (routineId === 'after-pole' || routineId === 'gentle-back' || routineId === MY_ROUTINE_ID) &&
      !pickSet.has(item.exerciseId)
    ) {
      continue
    }

    const exercise = exerciseById.get(item.exerciseId)
    if (!exercise) continue

    const dose = mergeDose(exercise.dose, item.doseOverride)
    if (options.easy) {
      if (dose.kind === 'hold' || dose.kind === 'warmup') dose.rounds = 1
      if (dose.kind === 'reps' && dose.target) {
        dose.target = dose.target.replace(/\d+/, (n) => String(Math.max(1, Math.round(Number(n) / 2))))
      }
    }
    const sideOrder: SideKey[] = dose.sides
      ? settings.leftFirst
        ? ['left', 'right']
        : ['right', 'left']
      : ['both']
    const rounds = Math.max(1, dose.rounds)
    const section = BODY_POSITION_LABEL[positionForExercise(exercise.id)]

    for (let round = 0; round < rounds; round += 1) {
        const paired = dose.sides
        const firstSide = paired ? sideOrder[0] : 'both'
        const sidesLabel = sideOrder[0] === 'left' ? '(left and right)' : '(right and left)'
        const label = paired
          ? rounds > 1
            ? `${sidesLabel} · ${round + 1} of ${rounds}`
            : sidesLabel
          : rounds > 1
            ? `${round + 1} of ${rounds}`
            : dose.kind === 'warmup'
              ? 'Warm-up'
              : 'Hold'
        const sideSeconds = paired
          ? {
              left: resolveSeconds(dose, exercise.id, 'left') ?? undefined,
              right: resolveSeconds(dose, exercise.id, 'right') ?? undefined,
            }
          : undefined
        const seconds = resolveSeconds(dose, exercise.id, firstSide)
        const timedReps = dose.kind === 'reps' && seconds != null
        const tutorial = tutorialById.get(exercise.id)
        phases.push({
          id: `${exercise.id}-${paired ? 'both' : firstSide}-${round}-${phases.length}`,
          moveId: exercise.id,
          moveName: exercise.name,
          section,
          label,
          side: paired ? 'both' : firstSide,
          pairedSides: paired ? sideOrder : undefined,
          sideSeconds,
          kind: timedReps ? 'hold' : dose.kind === 'warmup' ? 'warmup' : dose.kind,
          seconds,
          target: dose.kind === 'reps' ? dose.target : undefined,
          exercise: dose.kind === 'hold' && !dose.warmup,
          cue: exercise.alignmentCues.slice(0, 3).join('. ') + '.',
          avoid: exercise.commonMistakes[0] ? `Avoid: ${exercise.commonMistakes[0]}` : '',
          help: `${exercise.setup} ${exercise.movement}`,
          expectedFeel: exercise.expectedFeel,
          photo: exercise.photo,
          watch: exercise.tutorialUrl || undefined,
          watchLabel: exercise.watchLabel,
          watchEmbed: /youtube\.com|youtu\.be/.test(exercise.tutorialUrl) ? tutorial?.embedUrl : undefined,
          watchProvider: exercise.tutorialProvider,
          watchStartSeconds: /youtube\.com|youtu\.be/.test(exercise.tutorialUrl) ? tutorial?.startSeconds : 0,
          watchPlayback: /youtube\.com|youtu\.be/.test(exercise.tutorialUrl)
            ? 'youtube-embed'
            : exercise.tutorialUrl
              ? 'external-page'
              : 'none',
          note: exercise.imageNotes,
          primaryTarget: exercise.primaryTarget,
        })
    }
  }

  return phases
}

export function estimateDurationMs(
  routineId: string,
  settings: Settings,
  options: { picks?: string[]; modeId?: string; easy?: boolean } = {},
) {
  const phases = buildPhases(routineId, settings, options)
  const transition = settings.transitionSec * 1000
  let total = 0
  for (const phase of phases) {
    if (phase.kind === 'reps') total += 25_000 * (phase.pairedSides?.length ?? 1)
    else if (phase.pairedSides?.length) {
      for (const side of phase.pairedSides) total += (phase.sideSeconds?.[side] ?? phase.seconds ?? 30) * 1000
    } else total += (phase.seconds ?? 30) * 1000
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
