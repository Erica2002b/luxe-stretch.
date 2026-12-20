import type { Routine, RoutineItem } from '../types'

const item = (
  exerciseId: string,
  extras: Omit<RoutineItem, 'exerciseId'> = {},
): RoutineItem => ({ exerciseId, ...extras })

const dailyItems: RoutineItem[] = [
  item('pre-walk', { doseOverride: { kind: 'warmup', seconds: 240, warmup: true, sides: false, rounds: 1 } }),
  item('hip-circles-standing', { doseOverride: { target: '5 each direction', sides: false, rounds: 1 } }),
  item('leg-swings-sagittal', { doseOverride: { target: '10 each side', sides: true, rounds: 1 } }),
  item('leg-swings-lateral', { doseOverride: { target: '10 each side', sides: true, rounds: 1 } }),
  item('shoulder-circles', { doseOverride: { target: '6 each direction', sides: false, rounds: 1 } }),
  item('wrist-circles', { doseOverride: { target: '6 each direction', sides: false, rounds: 1 } }),
  item('ankle-knee-to-wall', { doseOverride: { target: '8 each side', sides: true, rounds: 1 } }),
  item('cossack-prep', { doseOverride: { target: '5 each side', sides: true, rounds: 1 } }),
  item('calf-wall-gastroc', { doseOverride: { seconds: 25, sides: true, rounds: 1 } }),
  item('calf-wall-soleus', { doseOverride: { seconds: 25, sides: true, rounds: 1 } }),
  item('chest-doorway', { doseOverride: { seconds: 25, sides: true, rounds: 1 } }),
  item('cross-body-shoulder', { doseOverride: { seconds: 20, sides: true, rounds: 1 } }),
  item('triceps-overhead', { doseOverride: { seconds: 20, sides: true, rounds: 1 } }),
  item('wrist-flexor', { doseOverride: { seconds: 20, sides: true, rounds: 1 } }),
  item('wrist-extensor', { doseOverride: { seconds: 20, sides: true, rounds: 1 } }),
  item('lat-kneeling-supported', { doseOverride: { seconds: 30, sides: false, rounds: 1 } }),
  item('gentle-cat-neutral', { doseOverride: { target: '6 slow cycles', sides: false, rounds: 1 } }),
  item('gentle-hip-rock-back', { doseOverride: { target: '6 slow reps', sides: false, rounds: 1 } }),
  item('rock-back-adductor', { doseOverride: { target: '8 each side', sides: true, rounds: 1 } }),
  item('frog-rock-backs', { doseOverride: { target: '8 slow reps', sides: false, rounds: 1 } }),
  item('frog-adductor', { doseOverride: { seconds: 30, sides: false, rounds: 2 } }),
  item('hip-flexor-half-kneeling', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
  item('half-split-supported', { doseOverride: { seconds: 30, sides: true, rounds: 2 } }),
  item('upper-trapezius-seated', { doseOverride: { seconds: 15, sides: true, rounds: 1 } }),
  item('ninety-ninety-hips', { doseOverride: { target: '10 total switches', sides: false, rounds: 1 } }),
  item('ninety-ninety-hinge', { doseOverride: { seconds: 20, sides: true, rounds: 1 } }),
  item('straddle-side-reach', { doseOverride: { seconds: 20, sides: true, rounds: 1 } }),
  item('pancake-straddle', { doseOverride: { seconds: 45, sides: false, rounds: 2 } }),
  item('seated-point-flex', { doseOverride: { target: '10 cycles', sides: false, rounds: 1 } }),
  item('quad-side-lying', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
  item('open-book-twist', { doseOverride: { target: '5 each side', sides: true, rounds: 1 } }),
  item('figure-four-supine', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
]

const beforePoleBase: RoutineItem[] = [
  item('pre-walk', { doseOverride: { kind: 'warmup', seconds: 240, warmup: true, sides: false, rounds: 1 } }),
  item('shoulder-circles', { doseOverride: { target: '10 each direction', sides: false, rounds: 1 } }),
  item('standing-arm-circles', { doseOverride: { target: '8 each way', sides: true, rounds: 1 } }),
  item('wrist-circles', { doseOverride: { target: '10 each direction', sides: false, rounds: 1 } }),
  item('finger-opens', { doseOverride: { target: '15 cycles', sides: false, rounds: 1 } }),
  item('shoulder-wall-slides', { doseOverride: { target: '8 slides', sides: false, rounds: 1 } }),
  item('wall-scap-glides', { doseOverride: { target: '8 glides', sides: false, rounds: 1 } }),
  item('scapular-pulls-feet', { doseOverride: { target: '5 easy reps', sides: false, rounds: 1 } }),
  item('leg-swings-sagittal', { doseOverride: { target: '10 each side', sides: true, rounds: 1 } }),
  item('leg-swings-lateral', { doseOverride: { target: '10 each side', sides: true, rounds: 1 } }),
  item('lateral-lunge-adductor', { doseOverride: { target: '6 each side', sides: true, rounds: 1, kind: 'reps' } }),
  item('calf-raises', { doseOverride: { target: '12 slow raises', sides: false, rounds: 1 } }),
  item('pole-step-arounds', { doseOverride: { seconds: 30, sides: true, rounds: 1, kind: 'hold' } }),
  item('wrist-rocks', { doseOverride: { target: '10 rocks', sides: false, rounds: 1 } }),
  item('rock-back-adductor', { doseOverride: { target: '6 each side', sides: true, rounds: 1 } }),
  item('low-fan-kick', { doseOverride: { target: '4 each leg', sides: true, rounds: 1 } }),
]

function replaceItem(list: RoutineItem[], from: string, to: RoutineItem): RoutineItem[] {
  return list.map((entry) => (entry.exerciseId === from ? to : entry))
}

function insertBefore(list: RoutineItem[], beforeId: string, extra: RoutineItem[]): RoutineItem[] {
  const index = list.findIndex((entry) => entry.exerciseId === beforeId)
  if (index < 0) return [...list, ...extra]
  return [...list.slice(0, index), ...extra, ...list.slice(index)]
}

/** Combine Before Pole focuses. Each focus changes a different part of the warm-up. */
export function beforePoleItemsForModes(modeIds: string[]): RoutineItem[] {
  const ids = new Set(modeIds.filter(Boolean))
  let items = [...beforePoleBase]
  if (ids.has('climb')) items = replaceItem(items, 'scapular-pulls-feet', item('grounded-climb-prep'))
  if (ids.has('heels')) items = replaceItem(items, 'calf-raises', item('heels-prep'))
  const extras: RoutineItem[] = []
  if (ids.has('pole-sit')) extras.push(item('pole-sit-squeeze'))
  if (ids.has('floorwork')) {
    extras.push(
      item('ninety-ninety-hips', { doseOverride: { target: '6 switches', sides: false, rounds: 1 } }),
      item('seated-straddle-lifts', { doseOverride: { target: '4 each leg', sides: true, rounds: 1 } }),
    )
  }
  if (extras.length) items = insertBefore(items, 'low-fan-kick', extras)
  return items
}

function withSplitOptions(items: RoutineItem[]): RoutineItem[] {
  const out: RoutineItem[] = []
  for (const entry of items) {
    out.push(entry)
    if (entry.exerciseId === 'cross-body-shoulder') {
      out.push(
        item('middle-split-prep', {
          optional: true,
          doseOverride: { seconds: 20, sides: false, rounds: 2 },
        }),
      )
    }
    if (entry.exerciseId === 'half-split-supported') {
      out.push(
        item('front-split-prep', {
          optional: true,
          doseOverride: { seconds: 30, sides: true, rounds: 2 },
        }),
      )
    }
  }
  return out
}

const dailyWithSplits = withSplitOptions(dailyItems)
const strengthWarmup = dailyWithSplits.slice(0, 8)
const strengthWallAndKneel = dailyWithSplits.slice(8, 26)

export const primaryRoutines: Routine[] = [
  {
    id: 'daily-mobility',
    title: 'Daily Mobility',
    kicker: '25–35 min',
    line: 'Warm up standing, then knees, seat, side, and back.',
    purpose:
      'Full daily mobility. March until warm before swinging the legs. On easy days, halve the reps and do one hold.',
    estimatedMinutes: [25, 35],
    safety:
      'Warm first. Keep stretches gentle to moderate. Stop for sharp pain, pinching, numbness, or tingling.',
    category: 'primary',
    preserveOrder: true,
    items: dailyWithSplits,
  },
  {
    id: 'before-pole',
    title: 'Before Pole',
    kicker: '12–15 min',
    line: 'Get warm, then add any focuses you want that day.',
    purpose:
      'Before-pole warm-up. Increase effort until warm and still able to talk. Keep both feet down on pole drills.',
    estimatedMinutes: [12, 15],
    safety: 'Check the pole is secure and in static mode before loading it. Leave grip strength for the session.',
    category: 'primary',
    preserveOrder: true,
    items: beforePoleBase,
    modes: [
      { id: 'standard', label: 'Standard warm-up', items: beforePoleBase },
      {
        id: 'climb',
        label: 'Climb focus',
        items: replaceItem(beforePoleBase, 'scapular-pulls-feet', item('grounded-climb-prep')),
      },
      {
        id: 'heels',
        label: 'Heels focus',
        items: replaceItem(beforePoleBase, 'calf-raises', item('heels-prep')),
      },
      {
        id: 'pole-sit',
        label: 'Pole-sit focus',
        items: insertBefore(beforePoleBase, 'low-fan-kick', [item('pole-sit-squeeze')]),
      },
      {
        id: 'floorwork',
        label: 'Floorwork or straddle focus',
        items: insertBefore(beforePoleBase, 'low-fan-kick', [
          item('ninety-ninety-hips', { doseOverride: { target: '6 switches', sides: false, rounds: 1 } }),
          item('seated-straddle-lifts', { doseOverride: { target: '4 each leg', sides: true, rounds: 1 } }),
        ]),
      },
    ],
  },
  {
    id: 'after-pole',
    title: 'After Pole',
    kicker: '12–16 min',
    line: 'Easy cool-down after practice. Leave deep split testing for another day.',
    purpose: 'After-pole stretching in the listed order. Remove heels and let breathing settle first.',
    estimatedMinutes: [12, 16],
    safety: 'Keep holds mild after a demanding grip session. Use a narrower frog and an easy pancake.',
    category: 'primary',
    preserveOrder: true,
    items: [
      item('easy-walk', { doseOverride: { kind: 'warmup', seconds: 120, warmup: true, sides: false, rounds: 1 } }),
      item('calf-wall-gastroc', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
      item('calf-wall-soleus', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
      item('chest-doorway', { doseOverride: { seconds: 25, sides: true, rounds: 1 } }),
      item('cross-body-shoulder', { doseOverride: { seconds: 25, sides: true, rounds: 1 } }),
      item('wrist-flexor', { doseOverride: { seconds: 25, sides: true, rounds: 1 } }),
      item('wrist-extensor', { doseOverride: { seconds: 25, sides: true, rounds: 1 } }),
      item('lat-kneeling-supported', { doseOverride: { seconds: 40, sides: false, rounds: 1 } }),
      item('hip-flexor-half-kneeling', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
      item('half-split-supported', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
      item('frog-adductor', { doseOverride: { seconds: 30, sides: false, rounds: 1 } }),
      item('pancake-straddle', { doseOverride: { seconds: 30, sides: false, rounds: 1 } }),
      item('quad-side-lying', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
      item('open-book-twist', { doseOverride: { target: '5 each side', sides: true, rounds: 1 } }),
      item('figure-four-supine', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
      item('relaxed-breathing', { doseOverride: { kind: 'warmup', seconds: 60, warmup: true, sides: false, rounds: 1 } }),
    ],
  },
  {
    id: 'back-discomfort',
    title: 'Back Discomfort',
    kicker: 'Mild stiffness',
    line: 'Replace training today. Skip anything that makes symptoms worse.',
    purpose:
      'For mild, familiar stiffness only. Start walking. Lower to the mat only if comfortable. This does not diagnose back pain.',
    estimatedMinutes: [8, 15],
    safety:
      'Stop if symptoms worsen or spread down a leg. Seek emergency care for saddle numbness, bladder or bowel change, or new leg weakness.',
    category: 'primary',
    preserveOrder: true,
    items: [
      item('easy-walk', { doseOverride: { kind: 'warmup', seconds: 180, warmup: true, sides: false, rounds: 1 } }),
      item('gentle-cat-neutral', { doseOverride: { target: '8 cycles', sides: false, rounds: 1 } }),
      item('gentle-hip-rock-back', { doseOverride: { target: '8 reps', sides: false, rounds: 1 } }),
      item('bird-dog-slides', { doseOverride: { target: '6 each side', sides: true, rounds: 1 } }),
      item('open-book-twist', { doseOverride: { target: '5 each side', sides: true, rounds: 1 } }),
      item('relaxed-breathing', { doseOverride: { kind: 'warmup', seconds: 60, warmup: true, sides: false, rounds: 1 } }),
      item('pelvic-tilts-supine', { doseOverride: { target: '10 small tilts', sides: false, rounds: 1 } }),
      item('heel-slides', { doseOverride: { target: '6 each side', sides: true, rounds: 1 } }),
      item('glute-bridge', { optional: true, doseOverride: { target: '8 low lifts', sides: false, rounds: 1 } }),
      item('side-plank-knees', { optional: true, doseOverride: { seconds: 12, sides: true, rounds: 1 } }),
      item('relaxed-breathing', { optional: true, doseOverride: { kind: 'warmup', seconds: 60, warmup: true, sides: false, rounds: 1 } }),
    ],
  },
  {
    id: 'floorwork',
    title: 'Floorwork',
    kicker: '5 min',
    line: 'Five-minute floor sequence after you are warm.',
    purpose: 'After warming up, follow the clock: forearms, side, then back. Finish with one foot down at a time.',
    estimatedMinutes: [5, 6],
    safety: 'Keep the range small if the pelvis rocks or the low back arches.',
    category: 'primary',
    preserveOrder: true,
    items: [
      item('pointed-extensions', { doseOverride: { kind: 'warmup', seconds: 45, warmup: true, sides: false, rounds: 1 } }),
      item('bicycle-legs', { doseOverride: { kind: 'warmup', seconds: 30, warmup: true, sides: false, rounds: 1 } }),
      item('side-lying-circles', { doseOverride: { target: 'about 15 seconds each side', sides: true, rounds: 1 } }),
      item('low-fan-kick', { doseOverride: { kind: 'warmup', seconds: 45, warmup: true, sides: false, rounds: 1 } }),
      item('supine-straddle-open-close', { doseOverride: { kind: 'warmup', seconds: 45, warmup: true, sides: false, rounds: 1 } }),
      item('freestyle-combination', { doseOverride: { kind: 'warmup', seconds: 45, warmup: true, sides: false, rounds: 1 } }),
    ],
  },
  {
    id: 'strength-a',
    title: 'Strength A + Mobility',
    kicker: 'Monday',
    line: 'Daily mobility with grounded pole rows, calf raises, and mat strength.',
    purpose: 'Monday session: mobility plus strength. Start with one set and rest 45–90 seconds between sets.',
    estimatedMinutes: [45, 65],
    safety: 'Check pole stability and grip before the strength block. Keep both feet supported on pole drills.',
    category: 'primary',
    preserveOrder: true,
    items: [
      ...strengthWarmup,
      item('grounded-pole-row', { doseOverride: { target: '8 rows', sides: false, rounds: 2 } }),
      item('calf-raises', { doseOverride: { target: '12 slow raises', sides: false, rounds: 2 } }),
      ...strengthWallAndKneel,
      item('ninety-ninety-hips', { doseOverride: { target: '10 total switches', sides: false, rounds: 1 } }),
      item('seated-straddle-lifts', { doseOverride: { target: '6 each leg', sides: true, rounds: 3 } }),
      item('seated-pike-compression', { doseOverride: { target: '6 each leg', sides: true, rounds: 2 } }),
      item('ninety-ninety-hinge', { doseOverride: { seconds: 20, sides: true, rounds: 1 } }),
      item('straddle-side-reach', { doseOverride: { seconds: 20, sides: true, rounds: 1 } }),
      item('pancake-straddle', { doseOverride: { seconds: 45, sides: false, rounds: 2 } }),
      item('seated-point-flex', { doseOverride: { target: '10 cycles', sides: false, rounds: 1 } }),
      item('inner-thigh-raises', { doseOverride: { target: '10 each leg', sides: true, rounds: 2 } }),
      item('dead-bug', { doseOverride: { target: '6 each side', sides: true, rounds: 2 } }),
      item('supine-straddle-open-close', { doseOverride: { target: '8 open-close', sides: false, rounds: 2 } }),
      item('quad-side-lying', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
      item('open-book-twist', { doseOverride: { target: '5 each side', sides: true, rounds: 1 } }),
      item('figure-four-supine', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
    ],
  },
  {
    id: 'strength-b',
    title: 'Strength B + Mobility',
    kicker: 'Thursday',
    line: 'Daily mobility with scapular pulls, shoulder-blade glides, and mat strength.',
    purpose: 'Thursday session: mobility plus strength. Start with one set and rest 45–90 seconds between sets.',
    estimatedMinutes: [45, 65],
    safety: 'Check pole stability and grip before the strength block. Keep both feet supported on pole pulls.',
    category: 'primary',
    preserveOrder: true,
    items: [
      ...strengthWarmup,
      item('scapular-pulls-feet', { doseOverride: { target: '6 pulls', sides: false, rounds: 2 } }),
      item('wall-scap-glides', { doseOverride: { target: '10 glides', sides: false, rounds: 2 } }),
      ...strengthWallAndKneel,
      item('ninety-ninety-hips', { doseOverride: { target: '10 total switches', sides: false, rounds: 1 } }),
      item('seated-straddle-lifts', { doseOverride: { target: '6 each leg', sides: true, rounds: 2 } }),
      item('ninety-ninety-hinge', { doseOverride: { seconds: 20, sides: true, rounds: 1 } }),
      item('straddle-side-reach', { doseOverride: { seconds: 20, sides: true, rounds: 1 } }),
      item('pancake-straddle', { doseOverride: { seconds: 45, sides: false, rounds: 2 } }),
      item('seated-point-flex', { doseOverride: { target: '10 cycles', sides: false, rounds: 1 } }),
      item('side-plank-knees', { doseOverride: { seconds: 20, sides: true, rounds: 2 } }),
      item('side-lying-leg-raises', { doseOverride: { target: '10 each side', sides: true, rounds: 2 } }),
      item('supine-fan-kick', { doseOverride: { target: '5 each leg', sides: true, rounds: 2 } }),
      item('glute-bridge', { doseOverride: { target: '12 bridges', sides: false, rounds: 2 } }),
      item('quad-side-lying', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
      item('open-book-twist', { doseOverride: { target: '5 each side', sides: true, rounds: 1 } }),
      item('figure-four-supine', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
    ],
  },
  {
    id: 'quick-stretch',
    title: 'Quick Daily',
    kicker: '6 min',
    line: 'Busy-day stand-in for full daily mobility. No deep holds.',
    purpose: 'Six-minute daily sequence. Follow the clock. Skip deep holds and strength work.',
    estimatedMinutes: [6, 8],
    safety: 'Keep the next moves small if you are just warming up. You should still be able to talk.',
    category: 'optional',
    preserveOrder: true,
    items: [
      item('pre-walk', { doseOverride: { kind: 'warmup', seconds: 90, warmup: true, sides: false, rounds: 1 } }),
      item('standing-arm-circles', { doseOverride: { target: '15 seconds each way', sides: true, rounds: 1 } }),
      item('ankle-knee-to-wall', { doseOverride: { target: '15 seconds each side', sides: true, rounds: 1 } }),
      item('gentle-cat-neutral', { doseOverride: { target: '2 or 3 easy cycles', sides: false, rounds: 1 } }),
      item('rock-back-adductor', { doseOverride: { target: 'about 25 seconds each side', sides: true, rounds: 1 } }),
      item('ninety-ninety-hips', { doseOverride: { target: 'slow switches for 40 seconds', sides: false, rounds: 1 } }),
      item('easy-straddle-hinge', { doseOverride: { target: '3 to 5 hinges', sides: false, rounds: 1 } }),
      item('open-book-twist', { doseOverride: { target: 'about 25 seconds each side', sides: true, rounds: 1 } }),
    ],
  },
  {
    id: 'stretch-swaps',
    title: 'Stretch Swaps',
    kicker: 'Optional',
    line: 'Comfortable replacements for a similar movement.',
    purpose: 'Use one swap in place of a similar stretch, then return to the routine. Skip the others.',
    estimatedMinutes: [3, 6],
    safety: 'Choose only the replacement that feels comfortable. Stop for sharp pain, numbness, or tingling.',
    category: 'optional',
    preserveOrder: true,
    items: [
      item('overhead-arm-sweeps', { doseOverride: { target: '6 slow cycles', sides: false, rounds: 1 } }),
      item('wrist-range-bends', { doseOverride: { target: '8 slow cycles', sides: false, rounds: 1 } }),
      item('hamstring-supine', { doseOverride: { seconds: 30, sides: true, rounds: 1 } }),
      item('knee-to-chest', { doseOverride: { seconds: 18, sides: true, rounds: 1 } }),
    ],
  },
]
