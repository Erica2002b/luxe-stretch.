import { exerciseById } from '../data/exercises/catalog'
import type {
  ExerciseBaseline,
  ProgressMeasurement,
  ProgressionStage,
  SideKey,
} from '../data/types'
import type { RoutineId } from '../data/routines'

const PREFIX = 'luxe-stretch.v3'
const LEGACY_KEYS = [
  'luxe-stretch.settings.v2',
  'luxe-stretch.session.v2',
  'luxe-stretch.history.v2',
  'luxe-stretch.backup-nudge.v2',
]

export type SpokenCueLevel = 'full' | 'minimal' | 'off'

export type Settings = {
  leftFirst: boolean
  getSet: 0 | 3 | 5 | 10
  transitionSec: 3 | 5 | 8
  voiceEnabled: boolean
  spokenCues: SpokenCueLevel
  pacedReps: boolean
  autoAdvanceHolds: boolean
  weekPlan: string[]
  saturdayTrack: 'A' | 'B'
  cycleWeek: number
  cycleStartedAt: number | null
}

export type PhaseLogStatus = 'completed' | 'partial' | 'skipped'

export type PhaseLog = {
  moveId: string
  moveName: string
  label: string
  side: SideKey
  status: PhaseLogStatus
  activeMs: number
  budgetMs: number | null
  primaryTarget?: string
}

export type ActiveSession = {
  routineId: string
  title: string
  modeId?: string
  picks?: string[]
  index: number
  sideStep?: number
  remainingMs: number | null
  stage: 'ready' | 'getset' | 'running' | 'paused' | 'reps'
  log: PhaseLog[]
  updatedAt: number
}

export type HistoryEntry = {
  id: string
  at: number
  routineId: string
  title: string
  completed: number
  partial: number
  skipped: number
  activeMs: number
  volumeByTarget?: Record<string, number>
  note?: string
  intensity?: 1 | 2 | 3 | 4 | 5
  nextDayRecovery?: 'good' | 'sore' | 'worse' | 'unknown'
}

export type CustomRoutine = {
  title: string
  exerciseIds: string[]
}

export type AppData = {
  version: 3
  settings: Settings
  history: HistoryEntry[]
  session: ActiveSession | null
  baselines: ExerciseBaseline[]
  measurements: ProgressMeasurement[]
  archivedNoticeSeen: boolean
  migratedFrom?: string
  lastBackupAt: number | null
  customRoutine: CustomRoutine | null
}

export const defaultSettings: Settings = {
  leftFirst: false,
  getSet: 5,
  transitionSec: 5,
  voiceEnabled: true,
  spokenCues: 'full',
  pacedReps: false,
  autoAdvanceHolds: true,
  weekPlan: [
    'strength-a',
    'before-pole',
    'daily-mobility',
    'strength-b',
    'before-pole',
    'daily-mobility',
    'rest',
  ],
  saturdayTrack: 'A',
  cycleWeek: 1,
  cycleStartedAt: null,
}

export const defaultData: AppData = {
  version: 3,
  settings: defaultSettings,
  history: [],
  session: null,
  baselines: [],
  measurements: [],
  archivedNoticeSeen: false,
  lastBackupAt: null,
  customRoutine: null,
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  localStorage.setItem(key, JSON.stringify(value))
}

/** Create a one-time backup of legacy keys before migration. */
export function backupLegacyData(): string | null {
  const bag: Record<string, unknown> = { at: new Date().toISOString(), keys: {} }
  let found = false
  for (const key of LEGACY_KEYS) {
    const raw = localStorage.getItem(key)
    if (raw) {
      found = true
      ;(bag.keys as Record<string, string>)[key] = raw
    }
  }
  // Also capture original live-app keys if present
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i)
    if (!key) continue
    if (key.startsWith('luxe') || key.startsWith('stand') || key.includes('stretch')) {
      if (!(bag.keys as Record<string, string>)[key]) {
        ;(bag.keys as Record<string, string>)[key] = localStorage.getItem(key) ?? ''
        found = true
      }
    }
  }
  if (!found) return null
  const payload = JSON.stringify(bag)
  writeJson(`${PREFIX}.pre-migration-backup`, bag)
  return payload
}

function normalizeSpokenCues(value: unknown): SpokenCueLevel {
  return value === 'minimal' || value === 'off' ? value : 'full'
}

const WEEK_PLAN_IDS = new Set([
  'strength-a',
  'daily-mobility',
  'quick-stretch',
  'strength-b',
  'floorwork',
  'back-discomfort',
  'before-pole',
  'after-pole',
  'rest',
])

function normalizeWeekPlan(plan: unknown): string[] {
  if (!Array.isArray(plan) || plan.length !== 7) return defaultSettings.weekPlan.slice()
  return plan.map((id, index) =>
    typeof id === 'string' && WEEK_PLAN_IDS.has(id) ? id : defaultSettings.weekPlan[index],
  )
}

function normalizeCustomRoutine(value: CustomRoutine | null | undefined): CustomRoutine | null {
  if (!value || typeof value !== 'object') return null
  const title = typeof value.title === 'string' && value.title.trim() ? value.title.trim().slice(0, 60) : 'My routine'
  const seen = new Set<string>()
  const exerciseIds: string[] = []
  for (const id of Array.isArray(value.exerciseIds) ? value.exerciseIds : []) {
    if (typeof id !== 'string' || seen.has(id) || !exerciseById.has(id)) continue
    seen.add(id)
    exerciseIds.push(id)
  }
  return { title, exerciseIds }
}

function withSettingsDefaults(data: AppData): AppData {
  return {
    ...data,
    settings: {
      ...defaultSettings,
      ...data.settings,
      spokenCues: normalizeSpokenCues(data.settings?.spokenCues),
      weekPlan: normalizeWeekPlan(data.settings?.weekPlan),
    },
    customRoutine: normalizeCustomRoutine(data.customRoutine),
  }
}

export function migrateIfNeeded(): AppData {
  const existing = readJson<AppData | null>(`${PREFIX}.data`, null)
  if (existing?.version === 3) return withSettingsDefaults(existing)

  backupLegacyData()

  const legacySettings = readJson<Partial<Settings>>('luxe-stretch.settings.v2', {})
  const legacyHistory = readJson<HistoryEntry[]>('luxe-stretch.history.v2', [])
  const legacySession = readJson<ActiveSession | null>('luxe-stretch.session.v2', null)

  const mappedHistory = (Array.isArray(legacyHistory) ? legacyHistory : []).map((entry) => {
    const routineId =
      entry.routineId === 'guide-everyday' || entry.routineId === ('daily' as RoutineId)
        ? 'quick-stretch'
        : entry.routineId
    return {
      ...entry,
      routineId,
      title:
        entry.routineId === 'guide-everyday' || entry.title === 'Everyday stretch'
          ? 'Quick Stretch'
          : entry.title,
    }
  })

  const data: AppData = {
    ...defaultData,
    settings: {
      ...defaultSettings,
      leftFirst: Boolean(legacySettings.leftFirst),
      getSet: ([0, 3, 5, 10] as const).includes(legacySettings.getSet as 0 | 3 | 5 | 10)
        ? (legacySettings.getSet as 0 | 3 | 5 | 10)
        : 5,
    },
    history: mappedHistory,
    session: legacySession
      ? {
          ...legacySession,
          routineId:
            legacySession.routineId === 'guide-everyday' ? 'quick-stretch' : legacySession.routineId,
          title:
            legacySession.routineId === 'guide-everyday' || legacySession.title === 'Everyday stretch'
              ? 'Quick Stretch'
              : legacySession.title,
        }
      : null,
    migratedFrom: existing ? `v${(existing as { version?: number }).version}` : 'v2-or-empty',
  }

  saveData(data)
  return data
}

export function loadData(): AppData {
  return migrateIfNeeded()
}

export function saveData(data: AppData) {
  writeJson(`${PREFIX}.data`, data)
}

export function updateData(patch: Partial<AppData> | ((prev: AppData) => AppData)) {
  const prev = loadData()
  const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch }
  saveData(next)
  return next
}

export function loadSettings(): Settings {
  return loadData().settings
}

export function saveSettings(settings: Settings) {
  updateData({ settings })
}

export function loadCustomRoutine(): CustomRoutine | null {
  return loadData().customRoutine
}

export function saveCustomRoutine(customRoutine: CustomRoutine | null) {
  updateData({ customRoutine: normalizeCustomRoutine(customRoutine) })
}

export function sessionPlayPath(session: Pick<ActiveSession, 'routineId' | 'modeId' | 'picks'>) {
  const qs = new URLSearchParams({ flow: session.routineId })
  if (session.modeId) qs.set('mode', session.modeId)
  if (session.picks?.length) qs.set('picks', session.picks.join(','))
  return `/play?${qs.toString()}`
}

export function loadSession(): ActiveSession | null {
  return loadData().session
}

export function saveSession(session: ActiveSession | null) {
  updateData({ session })
}

export function loadHistory(): HistoryEntry[] {
  return loadData().history
}

export function appendHistory(entry: HistoryEntry) {
  return updateData((prev) => ({
    ...prev,
    history: [entry, ...prev.history].slice(0, 200),
  })).history
}

export function clearHistory() {
  updateData({ history: [] })
}

export function loadBaselines(): ExerciseBaseline[] {
  return loadData().baselines
}

export function upsertBaseline(baseline: ExerciseBaseline) {
  updateData((prev) => {
    const rest = prev.baselines.filter(
      (b) => !(b.exerciseId === baseline.exerciseId && b.side === baseline.side),
    )
    return { ...prev, baselines: [...rest, baseline] }
  })
}

export function loadMeasurements(): ProgressMeasurement[] {
  return loadData().measurements
}

export function addMeasurement(m: ProgressMeasurement) {
  updateData((prev) => ({
    ...prev,
    measurements: [m, ...prev.measurements].slice(0, 60),
  }))
}

export function needsBackupNudge() {
  const data = loadData()
  // Wait until there is real accumulated history before nagging.
  if (data.history.length < 5) return false
  if (!data.lastBackupAt) return true
  return Date.now() - data.lastBackupAt > 14 * 24 * 60 * 60 * 1000
}

export function markBackupNow() {
  updateData({ lastBackupAt: Date.now() })
}

export type BackupPayload = {
  version: 3
  exportedAt: string
  data: AppData
  legacyBackup: unknown
}

export function exportBackup(): BackupPayload {
  return {
    version: 3,
    exportedAt: new Date().toISOString(),
    data: loadData(),
    legacyBackup: readJson(`${PREFIX}.pre-migration-backup`, null),
  }
}

export function importBackup(payload: BackupPayload) {
  if (!payload || payload.version !== 3 || !payload.data) {
    throw new Error('This backup file is not a Luxe Stretch V3 backup.')
  }
  saveData(withSettingsDefaults(payload.data))
  markBackupNow()
}

export const STAGE_SECONDS: Record<ProgressionStage, number> = {
  recovery: 25,
  intermediate: 30,
  developing: 42,
  higher: 60,
}
