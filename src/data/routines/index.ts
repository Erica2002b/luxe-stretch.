import { legacyRoutines } from '../archive/legacyRoutines'
import type { Routine, RoutineId } from '../types'
import { primaryRoutines } from './primary'
import { previousPrimaryRoutines } from './previousPrimary'

export type { Routine, RoutineId, RoutineItem } from '../types'
export { primaryRoutines, beforePoleItemsForModes } from './primary'
export { previousPrimaryRoutines } from './previousPrimary'
export { legacyRoutines, archivedGuideRoutines, conditioningRoutines as archivedConditioningRoutines } from '../archive/legacyRoutines'

// Current routines last so they win if an archived card reused an id.
export const allRoutines: Routine[] = [...legacyRoutines, ...previousPrimaryRoutines, ...primaryRoutines]

export const routineById = new Map(allRoutines.map((r) => [r.id, r]))

/** Active stretch flows: primary progressions plus Quick Stretch. */
export const activeStretchRoutines: Routine[] = primaryRoutines.filter(
  (r) => r.category === 'primary' || r.category === 'optional',
)

export const archivedRoutines: Routine[] = [
  ...previousPrimaryRoutines,
  ...legacyRoutines.filter((r) => r.category === 'archived'),
]

export const conditioningRoutines: Routine[] = legacyRoutines.filter(
  (r) => r.category === 'conditioning',
)

export function isRoutineId(value: string): value is RoutineId {
  return routineById.has(value)
}
