import type { Routine, RoutineItem } from '../types'
import { positionRank } from '../positions'

const item = (
  exerciseId: string,
  extras: Omit<RoutineItem, 'exerciseId'> = {},
): RoutineItem => ({ exerciseId, ...extras })

/** Keep listed order, but guarantee standing → kneeling → seated → side → back → stomach. */
function flow(...entries: RoutineItem[]): RoutineItem[] {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => {
      const rank = positionRank(a.entry.exerciseId) - positionRank(b.entry.exerciseId)
      return rank !== 0 ? rank : a.index - b.index
    })
    .map((row) => row.entry)
}

const beforePole = flow(
  item('pre-walk', {
    doseOverride: { kind: 'warmup', seconds: 300, warmup: true, sides: false, rounds: 1 },
  }),
  item('shoulder-circles'),
  item('overhead-arm-sweeps', { doseOverride: { target: '10 repetitions', sides: false, rounds: 1 } }),
  item('wrist-circles'),
  item('wrist-range-bends', { doseOverride: { target: '8 cycles', sides: false, rounds: 1 } }),
  item('forearm-rotations'),
  item('leg-swings-sagittal', { doseOverride: { target: '8 swings', sides: true, rounds: 1 } }),
  item('movement-rehearsal'),
)

const beforeFloorwork = flow(
  item('pre-walk', {
    doseOverride: { kind: 'warmup', seconds: 300, warmup: true, sides: false, rounds: 1 },
  }),
  item('wrist-range-bends'),
  item('leg-swings-sagittal', { doseOverride: { target: '8 swings', sides: true, rounds: 1 } }),
  item('cat-camel', { doseOverride: { target: '6 controlled cycles', sides: false, rounds: 1 } }),
  item('rock-back-adductor'),
  item('open-book-twist', { doseOverride: { target: '5 opens', sides: true, rounds: 1 } }),
  item('movement-rehearsal'),
)

const beforeHeels = flow(
  item('pre-walk', {
    doseOverride: { kind: 'warmup', seconds: 300, warmup: true, sides: false, rounds: 1 },
  }),
  item('ankle-knee-to-wall', { doseOverride: { target: '8 glides', sides: true, rounds: 1 } }),
  item('leg-swings-sagittal', { doseOverride: { target: '8 swings', sides: true, rounds: 1 } }),
  item('leg-swings-lateral', { doseOverride: { target: '8 swings', sides: true, rounds: 1 } }),
  item('foot-articulation'),
  item('ankle-circles-seated'),
  item('movement-rehearsal'),
)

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
  return flow(...out)
}

export const previousPrimaryRoutines: Routine[] = [
  {
    id: 'daily-full-body',
    title: 'Daily Full-Body Flexibility',
    kicker: '15–20 min',
    line: 'Standing first, then knees, seat, side, and back — no hop-ups mid-flow.',
    purpose:
      'Maintain general mobility while supporting gradual improvement. Ordered so you finish standing work before you get on the floor.',
    estimatedMinutes: [15, 20],
    safety:
      'Warm first. Stretch to tolerable muscular tension, not sharp pain. Passive flexibility and active control are different abilities.',
    category: 'archived',
    archived: true,
    items: flow(
      // Standing
      item('wrist-range-bends'),
      item('cross-body-shoulder', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
      item('chest-doorway', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
      item('calf-wall-gastroc'),
      item('calf-wall-soleus'),
      // Kneeling
      item('cat-camel'),
      item('lat-kneeling-supported'),
      item('hip-flexor-half-kneeling', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
      // Seated
      item('upper-trapezius-seated', { optional: true }),
      item('butterfly-seated', { doseOverride: { seconds: 30, sides: false, rounds: 1 } }),
      item('seated-straddle', {
        doseOverride: { seconds: 30, sides: false, rounds: 1, kind: 'hold' },
      }),
      item('ankle-circles-seated'),
      // Side-lying
      item('open-book-twist', { doseOverride: { target: '6 repetitions', sides: true, rounds: 1 } }),
      item('quad-side-lying'),
      // Supine
      item('figure-four-supine'),
      item('hamstring-supine', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
    ),
  },
  {
    id: 'front-split',
    title: 'Front-Split Progression',
    kicker: '20–25 min',
    line: 'Right and left front splits with independent side tracking.',
    purpose:
      'Improve front-leg hamstring flexibility, rear-leg hip extension, and controlled split positioning. Standing prep, then floor support, then kneeling split work so you stay down.',
    estimatedMinutes: [20, 25],
    safety:
      'Keep the pelvis oriented forward. Avoid twisting to fake a flatter split, knee hyperextension, or bouncing. Enter and exit slowly. Never force oversplits or partner pressure.',
    category: 'archived',
    archived: true,
    items: flow(
      item('easy-walk', {
        optional: true,
        doseOverride: { kind: 'warmup', seconds: 300, warmup: true, sides: false, rounds: 1 },
      }),
      item('leg-swings-sagittal', { doseOverride: { target: '10 swings', sides: true, rounds: 1 } }),
      item('quad-side-lying', {
        doseOverride: { rounds: 1, secondsMin: 30, secondsMax: 45, sides: true },
      }),
      item('hamstring-supine', {
        doseOverride: { rounds: 1, secondsMin: 30, secondsMax: 45, sides: true },
      }),
      item('hip-flexor-half-kneeling', {
        doseOverride: { rounds: 2, secondsMin: 30, secondsMax: 45, sides: true },
      }),
      item('half-split-supported', {
        doseOverride: { rounds: 2, secondsMin: 30, secondsMax: 45, sides: true },
      }),
      item('front-split-supported', {
        doseOverride: { rounds: 2, secondsMin: 20, secondsMax: 40, sides: true },
      }),
    ),
  },
  {
    id: 'middle-split',
    title: 'Middle-Split Progression',
    kicker: '15–25 min',
    line: 'Supported hip abduction and adductor flexibility.',
    purpose:
      'Improve hip abduction and adductor flexibility in a supported middle-split position. Standing prep, then knees, then the middle-split seat.',
    estimatedMinutes: [15, 25],
    safety:
      'Stop for sharp groin pain, deep hip pinching, knee pain, or instability. Pad the knees in frog. Match the forward-facing knee/toe middle-split variation with torso inclined and hands supporting.',
    category: 'archived',
    archived: true,
    items: flow(
      item('easy-walk', {
        optional: true,
        doseOverride: { kind: 'warmup', seconds: 300, warmup: true, sides: false, rounds: 1 },
      }),
      item('leg-swings-lateral'),
      item('lateral-lunge-adductor', {
        doseOverride: { rounds: 2, secondsMin: 30, secondsMax: 45, sides: true },
      }),
      item('rock-back-adductor'),
      item('frog-adductor', {
        doseOverride: { rounds: 2, secondsMin: 30, secondsMax: 45, sides: false },
      }),
      item('middle-split-supported', {
        doseOverride: { rounds: 2, secondsMin: 20, secondsMax: 40, sides: false },
      }),
    ),
  },
  {
    id: 'straddle-pancake',
    title: 'Straddle & Pancake Progression',
    kicker: '15–20 min',
    line: 'Separate goal from middle splits: width then hinge depth.',
    purpose:
      'Improve seated straddle width and forward hip-hinge depth. Floor prep first, then stay seated for straddle and pancake.',
    estimatedMinutes: [15, 20],
    safety:
      'Keep both sitting bones supported. Use a cushion under the pelvis if needed. Avoid forcing the chest down by rounding the low back.',
    category: 'archived',
    archived: true,
    items: flow(
      item('easy-walk', {
        optional: true,
        doseOverride: { kind: 'warmup', seconds: 300, warmup: true, sides: false, rounds: 1 },
      }),
      item('rock-back-adductor'),
      item('hamstring-supine', {
        doseOverride: { rounds: 1, secondsMin: 30, secondsMax: 45, sides: true },
      }),
      item('butterfly-seated', {
        doseOverride: { rounds: 1, secondsMin: 30, secondsMax: 45, sides: false },
      }),
      item('seated-straddle', {
        doseOverride: { rounds: 2, seconds: 30, sides: false },
      }),
      item('pancake-straddle', {
        doseOverride: { rounds: 2, secondsMin: 30, secondsMax: 45, sides: false },
      }),
    ),
  },
  {
    id: 'pole-shoulder',
    title: 'Pole Shoulder & Upper-Body Mobility',
    kicker: '10–15 min',
    line: 'Overhead, thoracic rotation, chest, lats, and forearms.',
    purpose:
      'Support comfortable overhead positioning, shoulder mobility, thoracic rotation, and forearm flexibility for pole. Standing openers first, then kneeling lat, then side-lying rotation.',
    estimatedMinutes: [10, 15],
    safety:
      'Avoid excessive pressure, shoulder joint pinching, and passive hanging from the pole. Keep wrist flexor and extensor stretches correctly distinguished.',
    category: 'archived',
    archived: true,
    items: flow(
      item('overhead-arm-sweeps'),
      item('cross-body-shoulder', { doseOverride: { rounds: 2, seconds: 30, sides: true } }),
      item('chest-doorway', { doseOverride: { rounds: 2, seconds: 30, sides: true } }),
      item('triceps-overhead', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
      item('wrist-flexor', {
        doseOverride: { secondsMin: 20, secondsMax: 30, sides: true, rounds: 1 },
      }),
      item('wrist-extensor', {
        doseOverride: { secondsMin: 20, secondsMax: 30, sides: true, rounds: 1 },
      }),
      item('lat-kneeling-supported'),
      item('open-book-twist', { doseOverride: { target: '6 per side', sides: true, rounds: 1 } }),
    ),
  },
  {
    id: 'prev-before-pole',
    title: 'Before-Pole Dynamic Mobility',
    kicker: '10–15 min',
    line: 'Pole, floorwork, heels, or mixed—dynamic first.',
    purpose:
      'Dynamic mobility for demanding dance and pole activity. Dynamic mobility alone does not replace movement-specific preparation and gradual skill rehearsal before hard work.',
    estimatedMinutes: [10, 15],
    safety: 'Start small. Use stable support for swings. Keep intensity easy.',
    category: 'archived',
    archived: true,
    items: beforePole,
    modes: [
      { id: 'pole', label: 'Pole mode', items: beforePole },
      { id: 'floorwork', label: 'Floorwork mode', items: beforeFloorwork },
      { id: 'heels', label: 'Heels mode', items: beforeHeels },
      {
        id: 'mixed',
        label: 'Mixed mode',
        items: unionItems(beforePole, beforeFloorwork, beforeHeels),
      },
    ],
  },
  {
    id: 'prev-after-pole',
    title: 'After-Pole Stretching',
    kicker: '5–10 min',
    line: 'Optional modules for what you practiced. Not DOMS prevention.',
    purpose:
      'Optional cool-down. Post-exercise stretching is optional and is not a proven method of preventing delayed-onset muscle soreness. Do not add deep split training after an especially demanding session.',
    estimatedMinutes: [5, 10],
    safety: 'One comfortable 20–30 second hold per side for selected static stretches. Do not require every stretch after every session.',
    category: 'archived',
    archived: true,
    items: [],
    modes: [
      {
        id: 'grip',
        label: 'Pole & grip work',
        items: flow(
          item('wrist-flexor', { module: 'grip', doseOverride: { seconds: 25, sides: true, rounds: 1 } }),
          item('wrist-extensor', { module: 'grip', doseOverride: { seconds: 25, sides: true, rounds: 1 } }),
          item('chest-doorway', { module: 'grip', doseOverride: { seconds: 25, sides: true, rounds: 1 } }),
          item('lat-kneeling-supported', {
            module: 'grip',
            doseOverride: { seconds: 25, sides: false, rounds: 1 },
          }),
        ),
      },
      {
        id: 'floorwork',
        label: 'Floorwork',
        items: flow(
          item('lateral-lunge-adductor', {
            module: 'floorwork',
            doseOverride: { seconds: 25, sides: true, rounds: 1 },
          }),
          item('hip-flexor-half-kneeling', {
            module: 'floorwork',
            doseOverride: { seconds: 25, sides: true, rounds: 1 },
          }),
          item('quad-side-lying', {
            module: 'floorwork',
            doseOverride: { seconds: 25, sides: true, rounds: 1 },
          }),
          item('figure-four-supine', {
            module: 'floorwork',
            doseOverride: { seconds: 25, sides: true, rounds: 1 },
          }),
        ),
      },
      {
        id: 'heels',
        label: 'Heels',
        items: flow(
          item('calf-wall-gastroc', { module: 'heels', doseOverride: { seconds: 25, sides: true, rounds: 1 } }),
          item('calf-wall-soleus', { module: 'heels', doseOverride: { seconds: 25, sides: true, rounds: 1 } }),
          item('hip-flexor-half-kneeling', {
            module: 'heels',
            doseOverride: { seconds: 25, sides: true, rounds: 1 },
          }),
          item('ankle-circles-seated', { module: 'heels' }),
        ),
      },
    ],
  },
  {
    id: 'gentle-back',
    title: 'Gentle Back & Sore-Day Mobility',
    kicker: '5–10 min',
    line: 'Choose first. Optional movements only—not a forced sequence.',
    purpose:
      'Lower-back comfort or sore-day mobility. Do not diagnose the cause of stiffness or back pain. Do not prescribe max-range split work when recovery is inadequate.',
    estimatedMinutes: [5, 10],
    safety:
      'Remove flexion if bending aggravates symptoms, extension if arching aggravates, rotation if twisting aggravates. Stop for sharp pain, worsening radiating pain, numbness, or tingling. Seek urgent care for new saddle numbness, bladder/bowel dysfunction, or new severe progressive leg weakness.',
    category: 'archived',
    archived: true,
    items: [],
    modes: [
      {
        id: 'lower-back',
        label: 'Lower-back comfort',
        items: flow(
          item('easy-walk', {
            optional: true,
            doseOverride: { kind: 'warmup', seconds: 180, warmup: true, sides: false, rounds: 1 },
          }),
          item('cat-camel', {
            optional: true,
            doseOverride: { target: '6 cycles', sides: false, rounds: 1 },
          }),
          item('pelvic-tilts-supine', { optional: true }),
          item('knee-rolls-supine', { optional: true }),
          item('knee-to-chest', {
            optional: true,
            doseOverride: { seconds: 8, sides: true, rounds: 2 },
          }),
        ),
      },
      {
        id: 'sore-day',
        label: 'Sore-day mode',
        items: flow(
          item('easy-walk', {
            doseOverride: { kind: 'warmup', seconds: 300, warmup: true, sides: false, rounds: 1 },
          }),
          item('chest-doorway', {
            optional: true,
            doseOverride: { seconds: 20, sides: true, rounds: 1 },
          }),
          item('calf-wall-gastroc', {
            optional: true,
            doseOverride: { seconds: 20, sides: true, rounds: 1 },
          }),
          item('hip-flexor-half-kneeling', {
            optional: true,
            doseOverride: { seconds: 20, sides: true, rounds: 1 },
          }),
          item('hamstring-supine', {
            optional: true,
            doseOverride: { seconds: 20, sides: true, rounds: 1 },
          }),
        ),
      },
    ],
  },
  {
    id: 'prev-quick-stretch',
    title: 'Quick Stretch',
    kicker: '4–6 min',
    line: 'Standing openers, then kneeling, then back — stay down once you sit.',
    purpose:
      'Optional short maintenance. Renamed from Everyday stretch. Ordered to avoid standing back up mid-routine.',
    estimatedMinutes: [4, 6],
    safety: 'Breathe normally. Keep each hold gentle. Ease out of anything that hurts.',
    category: 'archived',
    archived: true,
    items: flow(
      item('chest-doorway'),
      item('calf-wall-gastroc'),
      item('hip-flexor-half-kneeling'),
      item('hamstring-supine'),
    ),
  },
]
