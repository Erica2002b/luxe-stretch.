/**
 * Archived Luxe Stretch V1/V2 guide routines and conditioning/workout cards.
 * Preserved as reference shells — items are empty; conditioning stays separate
 * from V3 stretch progression.
 */
import type { Routine } from '../types'

const archivedGuide = (
  id: string,
  title: string,
  kicker: string,
  line: string,
  purpose: string,
  safety: string,
): Routine => ({
  id,
  title,
  kicker,
  line,
  purpose,
  estimatedMinutes: [0, 0],
  safety,
  items: [],
  archived: true,
  category: 'archived',
})

const conditioningCard = (
  id: string,
  title: string,
  kicker: string,
  line: string,
): Routine => ({
  id,
  title,
  kicker,
  line,
  purpose:
    'Archived reference card preserved from Luxe Stretch V1/V2. Conditioning and pole technique stay separate from stretch progression; item lists are intentionally empty.',
  estimatedMinutes: [0, 0],
  safety: 'Archived conditioning placeholder. Not an active V3 stretch routine.',
  items: [],
  archived: true,
  category: 'conditioning',
})

export const archivedGuideRoutines: Routine[] = [
  archivedGuide(
    'guide-everyday',
    'Everyday stretch (archived)',
    'Archived',
    'Original Crystal everyday four-hold guide.',
    'Archived; successor is Quick Stretch (`quick-stretch`). Preserved from Luxe Stretch V1/V2 for history and backup compatibility.',
    'Breathe normally and keep each hold gentle. Ease out of any stretch that hurts.',
  ),
  archivedGuide(
    'guide-before',
    'Before pole (archived)',
    'Archived',
    'Original guide warm-up: walk, then moving stretches.',
    'Archived reference card preserved from Luxe Stretch V1/V2. Successor modes live on `before-pole`.',
    'Start with a small range. Use a stable support for leg swings. This is not strength work.',
  ),
  archivedGuide(
    'guide-after',
    'After pole (archived)',
    'Archived',
    'Original guide cool-down with practice-based picks.',
    'Archived reference card preserved from Luxe Stretch V1/V2. Successor modules live on `after-pole`.',
    'Grip work uses both forearm stretches. Climbs or spins add the chest stretch. Heels or floorwork: choose one lower-body stretch.',
  ),
  archivedGuide(
    'guide-splits',
    'Straddle and front splits (archived)',
    'Archived',
    'Original combined splits guide.',
    'Archived reference card preserved from Luxe Stretch V1/V2. Succeeded by `front-split`, `middle-split`, and `straddle-pancake`.',
    'Change one thing at a time. A second half-split hold is optional, not automatic.',
  ),
  archivedGuide(
    'guide-sore',
    'Sore or stiff today (archived)',
    'Archived',
    'Original easy-day walk plus light holds.',
    'Archived reference card preserved from Luxe Stretch V1/V2. Succeeded by `gentle-back` sore-day mode.',
    'Leave the split session out today. Finish when you feel looser. This does not explain the soreness.',
  ),
  archivedGuide(
    'guide-back',
    'Lower-back ache (archived)',
    'Archived',
    'Original choose-first lower-back flow.',
    'Archived reference card preserved from Luxe Stretch V1/V2. Succeeded by `gentle-back` lower-back mode.',
    'Stop if pain increases or travels farther down a leg. Urgent care for new numbness around the groin or anus, new trouble urinating, or loss of bladder or bowel control.',
  ),
]

export const conditioningRoutines: Routine[] = [
  conditioningCard('glute-a', 'Glute A + short straddle', 'Monday', 'Warm-up then glute strength with a short straddle finish.'),
  conditioningCard('glute-b', 'Glute B + short front split', 'Thursday', 'Bridge and squat pattern with a short front-split piece.'),
  conditioningCard('glutes', 'Glutes', 'Strength', 'Standing then floor glute conditioning.'),
  conditioningCard('pole-tue', 'Pole technique', 'Tuesday', 'Pre-pole, technique block, then post-pole reset.'),
  conditioningCard('prepole', 'Pre-pole warm-up', 'Before pole', 'About 10 minutes of wrists, shoulders, hips, and easy step-arounds.'),
  conditioningCard('floorwork', 'Friday floorwork', 'Pads on', 'Floor control drills. Pause; do not add speed.'),
  conditioningCard('friday', 'Floorwork and front splits', 'Friday', 'Pre-pole, floor drills, front splits, post-pole reset.'),
  conditioningCard('drills-source', 'Floor drills', 'Reference', 'Control drills from the floor card. Not the glutes plan.'),
  conditioningCard('mobility', 'Daily mobility', 'Every day', 'Hips, shoulders, wrists, and spine. No forced splits.'),
  conditioningCard('daily', 'Daily + Straddle', 'Everyday', 'Stand-first position flow with straddle kept in.'),
  conditioningCard('before', 'Before pole', 'Warm up', 'Wrists, spine, and hips. Stay springy.'),
  conditioningCard('pole', 'After pole', 'Cool down', 'Wrists and chest, then puppy and a short straddle.'),
  conditioningCard('recovery', 'Recovery', 'Easy day', 'Gentle movement — not injury rehabilitation.'),
  conditioningCard('straddle', 'Straddle and middle splits', 'Wednesday', 'Switches, cossacks, butterfly, frog, pancake, middle split.'),
  conditioningCard('front', 'Front splits', 'Friday', 'Swings, lunge, couch, half split, active raises, supported split.'),
  conditioningCard('postpole', 'Post-pole reset', 'After pole', 'A gentle reset. Not a second flexibility workout.'),
]

export const legacyRoutines: Routine[] = [...archivedGuideRoutines, ...conditioningRoutines]
