export type MuscleGroup =
  | 'hamstrings'
  | 'hip_flexors'
  | 'quadriceps'
  | 'adductors'
  | 'glutes'
  | 'calves'
  | 'chest'
  | 'lats'
  | 'shoulders'
  | 'forearms'
  | 'spine'
  | 'ankles'
  | 'wrists'
  | 'traps'
  | 'general'

export type MovementType = 'static' | 'dynamic' | 'reps' | 'warmup' | 'mobility'

export type TutorialMedia = 'video' | 'illustrated' | 'article' | 'none'

export type VerificationStatus =
  | 'form_instructions_checked'
  | 'illustrated_reference_checked'
  | 'video_visually_verified'
  | 'component_reference_only'
  | 'pending_verification'
  | 'unavailable'

export type ImageVerification = 'approved' | 'draft' | 'pending' | 'missing' | 'closest_available'

export type DoseKind = 'hold' | 'reps' | 'warmup'

export type ExerciseDose = {
  kind: DoseKind
  seconds?: number
  secondsMin?: number
  secondsMax?: number
  target?: string
  sides: boolean
  rounds: number
  optional?: boolean
  adjustable?: boolean
  warmup?: boolean
}

export type ExerciseRecord = {
  id: string
  name: string
  aliases: string[]
  primaryTarget: MuscleGroup
  secondaryTargets: MuscleGroup[]
  equipment: string[]
  movementType: MovementType
  setup: string
  movement: string
  expectedFeel: string
  alignmentCues: string[]
  commonMistakes: string[]
  safety: string[]
  regression: string
  progression: string
  dose: ExerciseDose
  tutorialProvider: string
  tutorialUrl: string
  tutorialSection?: string
  tutorialMedia: TutorialMedia
  verificationStatus: VerificationStatus
  verificationDate: string
  verificationNotes: string
  photo: string
  imageVerification: ImageVerification
  imageNotes?: string
  watchLabel: string
}

export type RoutineId =
  | 'quick-stretch'
  | 'daily-full-body'
  | 'front-split'
  | 'middle-split'
  | 'straddle-pancake'
  | 'pole-shoulder'
  | 'before-pole'
  | 'after-pole'
  | 'gentle-back'
  | string

export type RoutineItem = {
  exerciseId: string
  doseOverride?: Partial<ExerciseDose>
  optional?: boolean
  module?: string
}

export type Routine = {
  id: RoutineId
  title: string
  kicker: string
  line: string
  purpose: string
  estimatedMinutes: [number, number]
  safety: string
  items: RoutineItem[]
  modes?: { id: string; label: string; items: RoutineItem[] }[]
  archived?: boolean
  /** Keep the listed card order instead of regrouping by body position. */
  preserveOrder?: boolean
  category: 'primary' | 'optional' | 'archived' | 'conditioning'
}

export type ProgressionStage = 'recovery' | 'intermediate' | 'developing' | 'higher'

export type SideKey = 'left' | 'right' | 'both'

export type ExerciseBaseline = {
  exerciseId: string
  side: SideKey
  comfortableRangeNote: string
  supportHeightCm: number | null
  holdSeconds: number
  stage: ProgressionStage
  exposuresAtStage: number
  lastComfortableAt: number | null
  blocked: boolean
  blockReason?: string
}

export type ProgressMeasurement = {
  id: string
  at: number
  rightFrontSplitSupportCm: number | null
  leftFrontSplitSupportCm: number | null
  middleSplitSupportCm: number | null
  seatedStraddleAngleDeg: number | null
  pancakeDepthNote: string
  supportNotes: string
  photoNote?: string
}
