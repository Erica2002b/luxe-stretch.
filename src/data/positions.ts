/**
 * Floor-flow order: finish all standing work first, then stay down —
 * knees → seated → side-lying → back → stomach.
 */
export type BodyPosition =
  | 'warmup'
  | 'standing'
  | 'kneeling'
  | 'seated'
  | 'sidelying'
  | 'supine'
  | 'prone'

export const BODY_POSITION_RANK: Record<BodyPosition, number> = {
  warmup: 0,
  standing: 1,
  kneeling: 2,
  seated: 3,
  sidelying: 4,
  supine: 5,
  prone: 6,
}

export const BODY_POSITION_LABEL: Record<BodyPosition, string> = {
  warmup: 'Warm-up',
  standing: 'Standing',
  kneeling: 'Kneeling',
  seated: 'Seated',
  sidelying: 'Side-lying',
  supine: 'On your back',
  prone: 'On your stomach',
}

/** Exact variation → body position for sequencing. */
export const exerciseBodyPosition: Record<string, BodyPosition> = {
  'easy-walk': 'warmup',
  'pre-walk': 'warmup',
  'movement-rehearsal': 'standing',

  'shoulder-circles': 'standing',
  'overhead-arm-sweeps': 'standing',
  'wrist-circles': 'standing',
  'wrist-range-bends': 'standing',
  'forearm-rotations': 'standing',
  'wrist-flexor': 'standing',
  'wrist-extensor': 'standing',
  'cross-body-shoulder': 'standing',
  'chest-doorway': 'standing',
  'triceps-overhead': 'standing',
  'leg-swings-sagittal': 'standing',
  'leg-swings-lateral': 'standing',
  'hip-circles-standing': 'standing',
  'calf-wall-gastroc': 'standing',
  'calf-wall-soleus': 'standing',
  'ankle-knee-to-wall': 'standing',
  'foot-articulation': 'standing',
  'lateral-lunge-adductor': 'standing',
  'wall-angels': 'standing',
  'pole-step-arounds': 'standing',
  'scapular-push-up': 'kneeling',

  'cat-camel': 'kneeling',
  'rock-back-adductor': 'kneeling',
  'lat-kneeling-supported': 'kneeling',
  'hip-flexor-half-kneeling': 'kneeling',
  'lunge-hip-opener': 'kneeling',
  'couch-stretch': 'kneeling',
  'half-split-supported': 'kneeling',
  'front-split-supported': 'kneeling',
  'front-split-deeper': 'kneeling',
  'frog-adductor': 'kneeling',
  'puppy-pose': 'kneeling',
  'thread-the-needle': 'kneeling',
  'childs-pose': 'kneeling',
  'middle-split-supported': 'seated',

  'upper-trapezius-seated': 'seated',
  'butterfly-seated': 'seated',
  'seated-straddle': 'seated',
  'straddle-side-reach': 'seated',
  'pancake-straddle': 'seated',
  'ninety-ninety-hips': 'seated',
  'ankle-circles-seated': 'seated',

  'open-book-twist': 'sidelying',
  'quad-side-lying': 'sidelying',
  'side-kick-active': 'sidelying',

  'figure-four-supine': 'supine',
  'hamstring-supine': 'supine',
  'knee-to-chest': 'supine',
  'pelvic-tilts-supine': 'supine',
  'knee-rolls-supine': 'supine',
  'active-leg-raise': 'supine',

  'sphinx-prone': 'prone',
  'back-mobility-nhs': 'supine',

  'standing-arm-circles': 'standing',
  'cossack-prep': 'standing',
  'finger-opens': 'standing',
  'shoulder-wall-slides': 'standing',
  'wall-scap-glides': 'standing',
  'scapular-pulls-feet': 'standing',
  'calf-raises': 'standing',
  'grounded-climb-prep': 'standing',
  'heels-prep': 'standing',
  'grounded-pole-row': 'standing',

  'gentle-cat-neutral': 'kneeling',
  'gentle-hip-rock-back': 'kneeling',
  'frog-rock-backs': 'kneeling',
  'wrist-rocks': 'kneeling',
  'bird-dog-slides': 'kneeling',

  'ninety-ninety-hinge': 'seated',
  'seated-point-flex': 'seated',
  'pole-sit-squeeze': 'seated',
  'seated-straddle-lifts': 'seated',
  'seated-pike-compression': 'seated',
  'easy-straddle-hinge': 'seated',

  'side-lying-circles': 'sidelying',
  'side-plank-knees': 'sidelying',
  'inner-thigh-raises': 'sidelying',
  'side-lying-leg-raises': 'sidelying',

  'low-fan-kick': 'supine',
  'relaxed-breathing': 'supine',
  'heel-slides': 'supine',
  'glute-bridge': 'supine',
  'supine-straddle-open-close': 'supine',
  'freestyle-combination': 'supine',
  'dead-bug': 'supine',
  'supine-fan-kick': 'supine',

  'pointed-extensions': 'prone',
  'bicycle-legs': 'prone',
  'middle-split-prep': 'standing',
  'front-split-prep': 'kneeling',
}

export function positionForExercise(id: string): BodyPosition {
  return exerciseBodyPosition[id] ?? 'standing'
}

export function positionRank(id: string): number {
  return BODY_POSITION_RANK[positionForExercise(id)]
}
