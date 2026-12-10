import { exerciseById } from '../data/exercises/catalog'
import type { MuscleGroup } from '../data/types'
import type { HistoryEntry, PhaseLog } from './storage'

const PRIMARY_TARGETS: MuscleGroup[] = [
  'hamstrings',
  'hip_flexors',
  'quadriceps',
  'adductors',
  'glutes',
  'calves',
  'chest',
  'lats',
  'shoulders',
  'forearms',
]

export function volumeFromLog(log: PhaseLog[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const entry of log) {
    if (entry.status === 'skipped') continue
    if (entry.budgetMs == null && !entry.activeMs) continue
    const ex = exerciseById.get(entry.moveId)
    if (!ex) continue
    // Only count static stretching as direct volume
    if (ex.movementType !== 'static') continue
    const ms = entry.activeMs
    const key = ex.primaryTarget
    out[key] = (out[key] ?? 0) + ms
    for (const sec of ex.secondaryTargets) {
      // Distinguishing secondary exposure at half weight for awareness only
      const sk = `secondary:${sec}`
      out[sk] = (out[sk] ?? 0) + ms * 0.5
    }
  }
  return out
}

export function weeklyVolume(history: HistoryEntry[], now = Date.now()) {
  const weekAgo = now - 7 * 86400000
  const totals: Record<string, number> = {}
  for (const entry of history) {
    if (entry.at < weekAgo) continue
    const vol = entry.volumeByTarget ?? {}
    for (const [k, v] of Object.entries(vol)) {
      if (k.startsWith('secondary:')) continue
      totals[k] = (totals[k] ?? 0) + v
    }
  }
  return totals
}

export function abruptIncreaseWarning(
  history: HistoryEntry[],
  plannedDirectMs: number,
  target: MuscleGroup,
) {
  const weekly = weeklyVolume(history)
  const recent = weekly[target] ?? 0
  if (recent === 0 && plannedDirectMs > 10 * 60 * 1000) {
    return `This plan adds a large new block of ${target.replace('_', ' ')} stretching relative to your recent week.`
  }
  if (recent > 0 && plannedDirectMs > recent * 0.6) {
    return `This session’s ${target.replace('_', ' ')} volume is a large jump versus your last 7 days. Consider keeping dosage closer to recent history.`
  }
  return null
}

export function formatVolume(ms: number) {
  const minutes = Math.round(ms / 60000)
  if (minutes < 1) return `${Math.round(ms / 1000)}s`
  return `${minutes}m`
}

export function trackedTargets() {
  return PRIMARY_TARGETS
}
