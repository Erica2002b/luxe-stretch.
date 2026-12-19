import { exerciseCatalog } from '../data/exercises/catalog'
import { routineById } from '../data/routines'
import type { ExerciseRecord, Routine } from '../data/types'
import { loadCustomRoutine } from './storage'

export const MY_ROUTINE_ID = 'my-routine'

export function getRoutine(id: string): Routine | undefined {
  if (id !== MY_ROUTINE_ID) return routineById.get(id)
  const saved = loadCustomRoutine()
  const count = saved?.exerciseIds.length ?? 0
  return {
    id: MY_ROUTINE_ID,
    title: saved?.title || 'My routine',
    kicker: 'Yours',
    line: count ? `${count} saved ${count === 1 ? 'move' : 'moves'}` : 'Build your own from every move',
    purpose: 'Your own routine. Start with every saved move, or pick only the ones you want today.',
    estimatedMinutes: [5, 30],
    safety: 'Move only as far as feels comfortable. Stop for sharp pain, numbness, or tingling.',
    items: (saved?.exerciseIds ?? []).map((exerciseId) => ({ exerciseId })),
    preserveOrder: true,
    category: 'optional',
  }
}

export function moveDoseLabel(exercise: ExerciseRecord) {
  const dose = exercise.dose
  if (dose.kind === 'reps') return dose.target ?? 'Reps'
  const seconds =
    dose.seconds ??
    (dose.secondsMin != null && dose.secondsMax != null
      ? Math.round((dose.secondsMin + dose.secondsMax) / 2)
      : dose.secondsMin)
  const side = dose.sides ? ' each side' : ''
  if (dose.kind === 'warmup') return seconds ? `${seconds}s warm-up` : 'Warm-up'
  return seconds ? `${seconds}s hold${side}` : `Hold${side}`
}

export function allMoveIds() {
  return exerciseCatalog.map((exercise) => exercise.id)
}
