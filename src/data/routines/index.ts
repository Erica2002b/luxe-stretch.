import { legacyRoutines } from '../archive/legacyRoutines'
import type { Routine, RoutineId } from '../types'
import { primaryRoutines } from './primary'

export type { Routine, RoutineId, RoutineItem } from '../types'
export { primaryRoutines } from './primary'
export { legacyRoutines, archivedGuideRoutines, conditioningRoutines as archivedConditioningRoutines } from '../archive/legacyRoutines'

export const allRoutines: Routine[] = [...primaryRoutines, ...legacyRoutines]

export const routineById = new Map(allRoutines.map((r) => [r.id, r]))

/** Active stretch flows: primary progressions plus Quick Stretch. */
export const activeStretchRoutines: Routine[] = primaryRoutines.filter(
  (r) => r.category === 'primary' || r.category === 'optional',
)

export const archivedRoutines: Routine[] = legacyRoutines.filter((r) => r.category === 'archived')

export const conditioningRoutines: Routine[] = legacyRoutines.filter(
  (r) => r.category === 'conditioning',
)

export function isRoutineId(value: string): value is RoutineId {
  return routineById.has(value)
}
