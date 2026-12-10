import type { ExerciseBaseline, ProgressionStage, SideKey } from '../data/types'
import { STAGE_SECONDS, loadBaselines, upsertBaseline, type HistoryEntry } from './storage'

export const STAGE_LABELS: Record<ProgressionStage, string> = {
  recovery: 'Recovery · 1×20–30s',
  intermediate: 'Intermediate · 2×30s',
  developing: 'Developing · 2×40–45s',
  higher: 'Higher-volume option · up to 2×60s',
}

const ORDER: ProgressionStage[] = ['recovery', 'intermediate', 'developing', 'higher']

export function nextStage(stage: ProgressionStage): ProgressionStage | null {
  const i = ORDER.indexOf(stage)
  if (i < 0 || i === ORDER.length - 1) return null
  return ORDER[i + 1]
}

export type ProgressionCheck = {
  eligible: boolean
  reasons: string[]
  suggestion: string
}

/**
 * Conservative application rule: at least 3 comfortable exposures at the current
 * setting before recommending progression. Not a scientifically universal threshold.
 */
export function evaluateProgression(
  baseline: ExerciseBaseline,
  opts: {
    stableTechnique: boolean
    sharpPain: boolean
    nerveLike: boolean
    worsenedLater: boolean
    userConfirms: boolean
    rangeImproving: boolean
    plateaued: boolean
    sore: boolean
  },
): ProgressionCheck {
  const reasons: string[] = []
  if (baseline.blocked) reasons.push(baseline.blockReason || 'Progression disabled for this exercise.')
  if (opts.sharpPain) reasons.push('Sharp pain reported — stop the exercise and disable progression.')
  if (opts.nerveLike) reasons.push('Nerve-like symptoms reported — stop and disable progression.')
  if (opts.worsenedLater) reasons.push('Symptoms worsened later that day or the next day.')
  if (baseline.exposuresAtStage < 3) {
    reasons.push(
      `Only ${baseline.exposuresAtStage} comfortable exposure(s) at this setting (need 3).`,
    )
  }
  if (!opts.stableTechnique) reasons.push('Technique not marked stable yet.')
  if (!opts.userConfirms) reasons.push('Waiting for your confirmation.')

  if (opts.sharpPain || opts.nerveLike) {
    return {
      eligible: false,
      reasons,
      suggestion: 'Stop this exercise for now. Keep it blocked until symptoms settle and you choose to reopen it.',
    }
  }

  if (opts.sore) {
    return {
      eligible: false,
      reasons: [...reasons, 'Soreness or reduced tolerance reported.'],
      suggestion: 'Maintain or reduce dosage. Prefer a recovery modification.',
    }
  }

  if (reasons.length) {
    return {
      eligible: false,
      reasons,
      suggestion: 'Stay at the current setting. Change only one variable at a time when you do progress.',
    }
  }

  if (opts.rangeImproving) {
    return {
      eligible: false,
      reasons: ['Range is still improving at the current dosage.'],
      suggestion: 'Maintain current dosage while range and recovery stay good.',
    }
  }

  if (opts.plateaued) {
    const nxt = nextStage(baseline.stage)
    return {
      eligible: Boolean(nxt),
      reasons: [],
      suggestion: nxt
        ? `Consider a small step to ${STAGE_LABELS[nxt]} — change only duration/volume/support, not everything at once.`
        : 'You are already at the highest optional volume stage. Focus on alignment and supported depth instead.',
    }
  }

  return {
    eligible: false,
    reasons: ['No clear plateau signal.'],
    suggestion: 'Keep logging exposures. Progress is not required on a schedule.',
  }
}

export function recordComfortableExposure(exerciseId: string, side: SideKey, holdSeconds?: number) {
  const existing =
    loadBaselines().find((b) => b.exerciseId === exerciseId && b.side === side) ??
    ({
      exerciseId,
      side,
      comfortableRangeNote: '',
      supportHeightCm: null,
      holdSeconds: holdSeconds ?? STAGE_SECONDS.intermediate,
      stage: 'intermediate' as ProgressionStage,
      exposuresAtStage: 0,
      lastComfortableAt: null,
      blocked: false,
    } satisfies ExerciseBaseline)

  upsertBaseline({
    ...existing,
    exposuresAtStage: existing.exposuresAtStage + 1,
    lastComfortableAt: Date.now(),
    holdSeconds: holdSeconds ?? existing.holdSeconds,
  })
}

export function applyStageAdvance(exerciseId: string, side: SideKey) {
  const existing = loadBaselines().find((b) => b.exerciseId === exerciseId && b.side === side)
  if (!existing) return
  const nxt = nextStage(existing.stage)
  if (!nxt) return
  upsertBaseline({
    ...existing,
    stage: nxt,
    holdSeconds: STAGE_SECONDS[nxt],
    exposuresAtStage: 0,
  })
}

export function blockExercise(exerciseId: string, side: SideKey, reason: string) {
  const existing =
    loadBaselines().find((b) => b.exerciseId === exerciseId && b.side === side) ??
    ({
      exerciseId,
      side,
      comfortableRangeNote: '',
      supportHeightCm: null,
      holdSeconds: 30,
      stage: 'intermediate' as ProgressionStage,
      exposuresAtStage: 0,
      lastComfortableAt: null,
      blocked: false,
    } satisfies ExerciseBaseline)
  upsertBaseline({ ...existing, blocked: true, blockReason: reason })
}

export function weekNumberFromHistory(_history: HistoryEntry[], startedAt: number | null) {
  if (!startedAt) return 1
  const weeks = Math.floor((Date.now() - startedAt) / (7 * 86400000)) + 1
  return Math.min(8, Math.max(1, weeks))
}

export function cycleFocus(week: number) {
  if (week <= 2) {
    return {
      title: 'Weeks 1–2 · Current-level calibration',
      body: 'Record your existing flexibility, preferred variations, and tolerated volume. Do not decrease comfortable training just to finish an intro phase.',
    }
  }
  if (week <= 4) {
    return {
      title: 'Weeks 3–4 · Targeted development',
      body: 'Progress only movements that meet eligibility. Change one variable at a time.',
    }
  }
  if (week <= 6) {
    return {
      title: 'Weeks 5–6 · Range and alignment',
      body: 'Prioritize improvements in the actual split or pancake position over random volume increases.',
    }
  }
  if (week === 7) {
    return {
      title: 'Week 7 · Consolidation',
      body: 'Maintain improved range and consistent alignment.',
    }
  }
  return {
    title: 'Week 8 · Reassessment',
    body: 'Compare standardized measurements. Reduce volume if recovery warrants it. Exercises may stay or progress independently of this week number.',
  }
}
