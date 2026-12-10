/**
 * V3 primary stretch routines.
 *
 * Missing catalog ids referenced by the user spec (not present in
 * `src/data/exercises/catalog.ts`):
 * - upper-trapezius (optional add-on for daily-full-body / pole-shoulder)
 */
import type { Routine, RoutineItem } from '../types'

const item = (
  exerciseId: string,
  extras: Omit<RoutineItem, 'exerciseId'> = {},
): RoutineItem => ({ exerciseId, ...extras })

const beforePolePole: RoutineItem[] = [
  item('pre-walk'),
  item('wrist-range-bends'),
  item('overhead-arm-sweeps'),
  item('scapular-push-up'),
  item('cat-camel'),
  item('hip-circles-standing'),
  item('leg-swings-sagittal'),
  item('pole-step-arounds'),
]

const beforePoleFloorwork: RoutineItem[] = [
  item('pre-walk'),
  item('wrist-range-bends'),
  item('overhead-arm-sweeps'),
  item('cat-camel'),
  item('hip-circles-standing'),
  item('leg-swings-sagittal'),
  item('ankle-knee-to-wall'),
]

const beforePoleHeels: RoutineItem[] = [
  item('pre-walk'),
  item('ankle-knee-to-wall'),
  item('foot-articulation'),
  item('hip-circles-standing'),
  item('leg-swings-sagittal'),
  item('calf-wall-gastroc', {
    doseOverride: { secondsMin: 15, secondsMax: 20 },
    optional: true,
  }),
]

function unionItems(...lists: RoutineItem[][]): RoutineItem[] {
  const seen = new Set<string>()
  const out: RoutineItem[] = []
  for (const list of lists) {
    for (const entry of list) {
      if (seen.has(entry.exerciseId)) continue
      seen.add(entry.exerciseId)
      out.push(entry)
    }
  }
  return out
}

export const primaryRoutines: Routine[] = [
  {
    id: 'daily-full-body',
    title: 'Daily Full-Body Flexibility',
    kicker: 'Every day',
    line: 'Spine and upper-body mobility, then lower-body openers. Keep every hold conversational.',
    purpose:
      'A full-body flexibility pass covering spinal mobility, shoulders, and the main hip openers without forcing splits.',
    estimatedMinutes: [12, 18],
    safety:
      'Warm up lightly first. Ease out of sharp joint pain. Upper-trapezius stretch is optional when a catalog entry exists.',
    category: 'primary',
    items: [
      // Spine / upper
      item('cat-camel'),
      item('thread-the-needle'),
      item('cross-body-shoulder', {
        doseOverride: { secondsMin: 20, secondsMax: 30 },
      }),
      item('triceps-overhead', {
        doseOverride: { secondsMin: 20, secondsMax: 30 },
      }),
      item('puppy-pose'),
      // Lower extras
      item('butterfly-seated'),
      item('frog-adductor'),
      item('ninety-ninety-hips'),
      // upper-trapezius optional — missing from catalog (see file header)
    ],
  },
  {
    id: 'front-split',
    title: 'Front-Split Progression',
    kicker: 'Twice a week',
    line: 'Walk optional, then swings, hip flexor ×2, quad, ham, half split ×2, front split ×2.',
    purpose:
      'Progress front-split range with warm dynamic work, then supported static holds. Change one variable at a time.',
    estimatedMinutes: [15, 25],
    safety:
      'Hands on blocks. Square hips. Never bounce into the split. Skip the deeper hold on sore days.',
    category: 'primary',
    items: [
      item('easy-walk', {
        optional: true,
        doseOverride: { kind: 'warmup', seconds: 120, warmup: true, sides: false, rounds: 1 },
      }),
      item('leg-swings-sagittal'),
      item('lunge-hip-opener', {
        doseOverride: { rounds: 2, secondsMin: 30, secondsMax: 45 },
      }),
      item('couch-stretch', {
        doseOverride: { secondsMin: 30, secondsMax: 45 },
      }),
      item('active-leg-raise'),
      item('half-split-supported', {
        doseOverride: { rounds: 2, secondsMin: 20, secondsMax: 30 },
      }),
      item('front-split-supported', {
        doseOverride: { rounds: 2, secondsMin: 20, secondsMax: 40 },
      }),
      item('front-split-deeper', {
        optional: true,
        doseOverride: { secondsMin: 15, secondsMax: 25 },
      }),
    ],
  },
  {
    id: 'middle-split',
    title: 'Middle-Split Progression',
    kicker: 'Twice a week',
    line: 'Adductor rocks and lunges into a supported middle split, then active side control.',
    purpose:
      'Build middle-split tolerance with progressive adductor loading and a calm supported hold.',
    estimatedMinutes: [15, 25],
    safety:
      'Kneecaps track kindly. Do not drop into end range. Stop for sharp groin or knee pain.',
    category: 'primary',
    items: [
      item('butterfly-seated'),
      item('rock-back-adductor'),
      item('lateral-lunge-adductor', {
        doseOverride: { secondsMin: 20, secondsMax: 30 },
      }),
      item('frog-adductor', {
        doseOverride: { secondsMin: 30, secondsMax: 45 },
      }),
      item('middle-split-supported', {
        doseOverride: { rounds: 2, secondsMin: 20, secondsMax: 40 },
      }),
      item('side-kick-active'),
    ],
  },
  {
    id: 'straddle-pancake',
    title: 'Straddle & Pancake Progression',
    kicker: 'Twice a week',
    line: 'Tall seated straddle, side reaches, then a supported pancake fold.',
    purpose:
      'Develop straddle sit height and forward-fold depth with a long spine, separate from middle-split end-range work.',
    estimatedMinutes: [12, 20],
    safety:
      'Sit on a cushion if you cannot sit tall. Hinge from the hips; do not round to chase the floor.',
    category: 'primary',
    items: [
      item('seated-straddle', {
        doseOverride: { rounds: 2, secondsMin: 20, secondsMax: 30 },
      }),
      item('straddle-side-reach', {
        doseOverride: { secondsMin: 15, secondsMax: 25 },
      }),
      item('pancake-straddle', {
        doseOverride: { secondsMin: 30, secondsMax: 60 },
      }),
    ],
  },
  {
    id: 'pole-shoulder',
    title: 'Pole Shoulder & Upper-Body Mobility',
    kicker: 'Before upper-heavy days',
    line: 'Sweeps, scapular control, wall angels, then soft shoulder and lat openers.',
    purpose:
      'Prep shoulders and upper back for overhead and grip-heavy pole work without long end-range forcing.',
    estimatedMinutes: [8, 14],
    safety:
      'Reduce overhead range if the shoulder pinches. This is mobility, not strength conditioning.',
    category: 'primary',
    items: [
      item('overhead-arm-sweeps'),
      item('scapular-push-up'),
      item('wall-angels'),
      item('cross-body-shoulder', {
        doseOverride: { secondsMin: 20, secondsMax: 30 },
      }),
      item('triceps-overhead', {
        doseOverride: { secondsMin: 20, secondsMax: 30 },
      }),
      item('chest-doorway'),
      item('puppy-pose'),
      // upper-trapezius optional — missing from catalog (see file header)
    ],
  },
  {
    id: 'before-pole',
    title: 'Before Pole',
    kicker: 'Warm up',
    line: 'Pick pole, floorwork, heels, or mixed. Stay springy—no long static holds.',
    purpose:
      'Dynamic mobility matched to the session type. Dynamic mobility alone does not replace movement-specific preparation for skills, climbs, or choreography.',
    estimatedMinutes: [6, 12],
    safety:
      'Start with a small range. Use stable support for swings. Mark skills easy; this is not strength work.',
    category: 'primary',
    items: beforePolePole,
    modes: [
      { id: 'pole', label: 'Pole', items: beforePolePole },
      { id: 'floorwork', label: 'Floorwork', items: beforePoleFloorwork },
      { id: 'heels', label: 'Heels', items: beforePoleHeels },
      {
        id: 'mixed',
        label: 'Mixed',
        items: unionItems(beforePolePole, beforePoleFloorwork, beforePoleHeels),
      },
    ],
  },
  {
    id: 'after-pole',
    title: 'After Pole',
    kicker: 'Cool down',
    line: 'Short reset. Turn on only the modules you practiced.',
    purpose:
      'Optional cool-down modules for grip, floorwork, and heels. Not a second flexibility workout.',
    estimatedMinutes: [3, 8],
    safety:
      'Do not pull hard on tired wrists or shoulders. Choose one lower-body stretch when both heels and floorwork were practiced.',
    category: 'primary',
    items: [
      item('easy-walk', {
        optional: true,
        doseOverride: { kind: 'warmup', seconds: 120, warmup: true, sides: false, rounds: 1 },
      }),
      item('chest-doorway', { optional: true }),
      item('childs-pose'),
    ],
    modes: [
      {
        id: 'grip',
        label: 'Grip',
        items: [
          item('wrist-flexor', { module: 'grip' }),
          item('wrist-extensor', { module: 'grip' }),
        ],
      },
      {
        id: 'floorwork',
        label: 'Floorwork',
        items: [
          item('hip-flexor-half-kneeling', { module: 'floorwork', optional: true }),
          item('hamstring-supine', { module: 'floorwork', optional: true }),
        ],
      },
      {
        id: 'heels',
        label: 'Heels',
        items: [item('calf-wall-gastroc', { module: 'heels', optional: true })],
      },
    ],
  },
  {
    id: 'gentle-back',
    title: 'Gentle Back & Sore-Day',
    kicker: 'Choose a mode',
    line: 'Lower-back mobility or an easy sore-day pass. Nothing starts until you pick.',
    purpose:
      'Two calm modes: symptom-easing lower-back mobility, or a short sore-day walk with optional light holds.',
    estimatedMinutes: [5, 12],
    safety:
      'Stop if pain increases or travels farther down a leg. Urgent care for new saddle numbness, new trouble urinating, or loss of bladder or bowel control. This does not diagnose or treat injury.',
    category: 'primary',
    items: [
      item('knee-to-chest'),
      item('easy-walk', {
        doseOverride: { kind: 'warmup', seconds: 300, warmup: true, sides: false, rounds: 1 },
      }),
    ],
    modes: [
      {
        id: 'lower-back',
        label: 'Lower-back ache',
        items: [
          item('knee-to-chest'),
          item('sphinx-prone'),
          item('open-book-twist'),
          item('cat-camel'),
          item('back-mobility-nhs'),
        ],
      },
      {
        id: 'sore-day',
        label: 'Sore or stiff today',
        items: [
          item('easy-walk', {
            doseOverride: { kind: 'warmup', seconds: 300, warmup: true, sides: false, rounds: 1 },
          }),
          item('hip-flexor-half-kneeling', {
            optional: true,
            doseOverride: { secondsMin: 15, secondsMax: 20 },
          }),
          item('hamstring-supine', {
            optional: true,
            doseOverride: { secondsMin: 15, secondsMax: 20 },
          }),
          item('calf-wall-gastroc', {
            optional: true,
            doseOverride: { secondsMin: 15, secondsMax: 20 },
          }),
          item('chest-doorway', {
            optional: true,
            doseOverride: { secondsMin: 15, secondsMax: 20 },
          }),
          item('childs-pose', { optional: true }),
        ],
      },
    ],
  },
  {
    id: 'quick-stretch',
    title: 'Quick Stretch',
    kicker: 'Every day',
    line: 'Four short holds. One round, both sides. Warm up on your own first.',
    purpose:
      'Renamed from Everyday stretch. The original Crystal four-hold guide: hip flexor, hamstring, calf, doorway chest.',
    estimatedMinutes: [4, 6],
    safety: 'Breathe normally and keep each hold gentle. Ease out of any stretch that hurts.',
    category: 'optional',
    items: [
      // Legacy guide ids g-hip, g-ham, g-calf, g-door → catalog ids
      item('hip-flexor-half-kneeling'),
      item('hamstring-supine'),
      item('calf-wall-gastroc'),
      item('chest-doorway'),
    ],
  },
]
