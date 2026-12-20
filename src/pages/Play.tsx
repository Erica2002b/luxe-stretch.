import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useEffect, useMemo, useRef, useState } from 'react'
import { getRoutine, MY_ROUTINE_ID } from '../lib/customRoutine'
import {
  buildPhases,
  classifyPhase,
  formatClock,
  formatMinutes,
  summarizeLog,
  type Phase,
} from '../lib/session'
import {
  appendHistory,
  loadSession,
  loadSettings,
  saveSettings,
  saveSession,
  type ActiveSession,
  type PhaseLog,
  type Settings,
} from '../lib/storage'
import { volumeFromLog } from '../lib/volume'
import { recordComfortableExposure } from '../lib/progression'
import {
  createVoiceListener,
  speak,
  type VoiceCommand,
  type VoiceListener,
} from '../lib/voice'
import {
  buildHoldPrompt,
  buildRepsPrompt,
  buildSetupPrompt,
  buildStatusPrompt,
} from '../lib/speakCues'
import { resolveEmbedUrl } from '../data/tutorials/types'

type Stage = 'ready' | 'getset' | 'running' | 'paused' | 'reps' | 'done'

export function Play() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const flow = params.get('flow') ?? 'quick-stretch'
  const modeId = params.get('mode') ?? undefined
  const picks = useMemo(
    () => (params.get('picks') ? params.get('picks')!.split(',').filter(Boolean) : undefined),
    [params],
  )
  const easy = params.get('pace') === 'easy'
  const routine = getRoutine(flow)
  const [settings, setSettings] = useState(() => loadSettings())

  const phases = useMemo(
    () => buildPhases(flow, settings, { picks, modeId, easy }),
    [flow, settings.leftFirst, picks, modeId, easy],
  )

  const [index, setIndex] = useState(0)
  const [sideStep, setSideStep] = useState(0)
  const [stage, setStage] = useState<Stage>('ready')
  const [remainingMs, setRemainingMs] = useState<number | null>(null)
  const [getSetLeft, setGetSetLeft] = useState(0)
  const [log, setLog] = useState<PhaseLog[]>([])
  const [helpOpen, setHelpOpen] = useState(false)
  const [hurtsOpen, setHurtsOpen] = useState(false)
  const [endConfirm, setEndConfirm] = useState(false)
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [pausedForTutorial, setPausedForTutorial] = useState(false)
  const [restored, setRestored] = useState(false)
  const [voiceStatus, setVoiceStatus] = useState('Voice off')
  const [heard, setHeard] = useState('')
  const [voiceEpoch, setVoiceEpoch] = useState(0)

  const activeMsRef = useRef(0)
  const tickRef = useRef<number | null>(null)
  const getSetRef = useRef<number | null>(null)
  const holdEndsAtRef = useRef<number | null>(null)
  const holdClockRef = useRef<{ startedAt: number; activeAtStart: number } | null>(null)
  const finishRef = useRef<(forced?: 'completed' | 'partial' | 'skipped') => void>(() => {})
  const voiceHandlerRef = useRef<(command: VoiceCommand) => void>(() => {})
  const voiceListenerRef = useRef<VoiceListener | null>(null)
  const formAnnouncedRef = useRef<string | null>(null)
  const stageRef = useRef<Stage>(stage)
  const phase = phases[index] as Phase | undefined
  const nextPhase = phases[index + 1] as Phase | undefined
  const activeSide = phase?.pairedSides?.[sideStep] ?? phase?.side ?? 'both'
  const activeSeconds =
    phase?.pairedSides && activeSide !== 'both'
      ? (phase.sideSeconds?.[activeSide] ?? phase.seconds)
      : (phase?.seconds ?? null)

  function spokenPhase(current: Phase) {
    if (!current.pairedSides) return current
    return { ...current, label: activeSide === 'left' ? 'Left' : 'Right' }
  }
  stageRef.current = stage

  /** Chrome often drops recognition after a tap + TTS — re-arm from the gesture. */
  function rearmVoice() {
    voiceListenerRef.current?.nudge()
  }

  function say(text: string | null) {
    if (!text || settings.spokenCues === 'off') return
    speak(text, settings.voiceEnabled)
  }

  function setSpokenCues(spokenCues: Settings['spokenCues']) {
    const next = { ...settings, spokenCues }
    setSettings(next)
    saveSettings(next)
    if (spokenCues === 'off' && window.speechSynthesis) window.speechSynthesis.cancel()
  }

  useEffect(() => {
    const existing = loadSession()
    if (existing && existing.routineId === flow && phases.length) {
      const safeIndex = Math.min(existing.index, Math.max(0, phases.length - 1))
      setIndex(safeIndex)
      setSideStep(existing.sideStep ?? 0)
      setLog(existing.log ?? [])
      setRemainingMs(existing.remainingMs)
      setStage(existing.stage === 'running' || existing.stage === 'getset' ? 'paused' : existing.stage)
      setRestored(true)
      activeMsRef.current = 0
    } else if (phases[0]?.seconds != null) {
      setRemainingMs(phases[0].seconds * 1000)
    }
  }, [flow, phases])

  useEffect(() => {
    if (stage === 'done' || !phase || !routine) return
    const snapshot: ActiveSession = {
      routineId: flow,
      title: routine.title,
      modeId,
      picks,
      index,
      sideStep,
      remainingMs,
      stage: stage === 'getset' ? 'ready' : stage,
      log,
      updatedAt: Date.now(),
    }
    saveSession(snapshot)
  }, [flow, routine, modeId, picks, index, sideStep, remainingMs, stage, log, phase])

  useEffect(() => {
    setTutorialOpen(false)
    setPausedForTutorial(false)
  }, [index, phase?.moveId])

  useEffect(() => {
    if (!settings.voiceEnabled) {
      setVoiceStatus('Voice off')
      voiceListenerRef.current = null
      return
    }
    // Keep one listener for the whole play session so mid-hold "next" still works.
    const listener = createVoiceListener({
      enabled: true,
      onStatus: setVoiceStatus,
      onCommand: (command, transcript) => {
        setHeard(transcript)
        voiceHandlerRef.current(command)
      },
    })
    voiceListenerRef.current = listener
    return () => {
      listener.stop()
      if (voiceListenerRef.current === listener) voiceListenerRef.current = null
    }
  }, [settings.voiceEnabled, voiceEpoch])

  useEffect(
    () => () => {
      if (tickRef.current) window.clearInterval(tickRef.current)
      if (getSetRef.current) window.clearInterval(getSetRef.current)
    },
    [],
  )

  function clearTickers() {
    if (tickRef.current) {
      window.clearInterval(tickRef.current)
      tickRef.current = null
    }
    if (getSetRef.current) {
      window.clearInterval(getSetRef.current)
      getSetRef.current = null
    }
  }

  function syncHoldClock() {
    const endsAt = holdEndsAtRef.current
    const clock = holdClockRef.current
    if (endsAt == null || !clock) return null
    const now = Date.now()
    activeMsRef.current = clock.activeAtStart + (now - clock.startedAt)
    const next = Math.max(0, endsAt - now)
    setRemainingMs(next)
    return next
  }

  function beginHold() {
    if (!phase || activeSeconds == null) return
    clearTickers()
    const budget = remainingMs ?? activeSeconds * 1000
    setRemainingMs(budget)
    const resuming = stageRef.current === 'paused'
    setStage('running')
    if (resuming) {
      say(buildStatusPrompt('Holding.', settings.spokenCues))
    } else if (formAnnouncedRef.current !== phase.id) {
      say(buildHoldPrompt(spokenPhase(phase), settings.spokenCues))
      formAnnouncedRef.current = phase.id
    }
    // Count from the clock, not from interval ticks, so a slow phone still times the hold.
    const startedAt = Date.now()
    holdEndsAtRef.current = startedAt + budget
    holdClockRef.current = { startedAt, activeAtStart: activeMsRef.current }
    tickRef.current = window.setInterval(() => {
      const next = syncHoldClock()
      if (next != null && next <= 0) {
        window.clearInterval(tickRef.current!)
        tickRef.current = null
        holdEndsAtRef.current = null
        holdClockRef.current = null
        window.setTimeout(() => finishRef.current('completed'), 0)
      }
    }, 200)
  }

  function startPhase() {
    if (!phase) return
    setHelpOpen(false)
    setHurtsOpen(false)
    setEndConfirm(false)
    setRestored(false)
    activeMsRef.current = 0
    formAnnouncedRef.current = null

    if (phase.kind === 'reps') {
      setStage('reps')
      say(buildRepsPrompt(spokenPhase(phase), settings.spokenCues))
      formAnnouncedRef.current = phase.id
      return
    }

    if (settings.getSet > 0 && sideStep === 0) {
      clearTickers()
      setStage('getset')
      setGetSetLeft(settings.getSet)
      say(buildSetupPrompt(spokenPhase(phase), settings.spokenCues))
      formAnnouncedRef.current = phase.id
      const endsAt = Date.now() + settings.getSet * 1000
      getSetRef.current = window.setInterval(() => {
        const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000))
        setGetSetLeft(left)
        if (left <= 0) {
          window.clearInterval(getSetRef.current!)
          getSetRef.current = null
          beginHold()
        }
      }, 200)
      return
    }
    beginHold()
  }

  function pause() {
    if (stageRef.current === 'running') syncHoldClock()
    clearTickers()
    holdEndsAtRef.current = null
    holdClockRef.current = null
    setStage('paused')
    say(buildStatusPrompt('Okay, holding.', settings.spokenCues))
  }

  function resume() {
    if (!phase || phase.kind === 'reps') return
    beginHold()
  }

  function finishCurrent(forced?: 'completed' | 'partial' | 'skipped', leaveCard = false) {
    if (stageRef.current === 'running') syncHoldClock()
    clearTickers()
    holdEndsAtRef.current = null
    holdClockRef.current = null
    if (!phase) return
    const budgetMs = activeSeconds != null ? activeSeconds * 1000 : null
    const status = forced ?? classifyPhase(activeMsRef.current, budgetMs)
    const entry: PhaseLog = {
      moveId: phase.moveId,
      moveName: phase.moveName,
      label: phase.pairedSides ? `${activeSide === 'left' ? 'Left' : 'Right'}` : phase.label,
      side: activeSide,
      status,
      activeMs: activeMsRef.current,
      budgetMs,
      primaryTarget: phase.primaryTarget,
    }
    const nextLog = [...log, entry]
    setLog(nextLog)
    if (status === 'completed' || status === 'partial') {
      recordComfortableExposure(phase.moveId, activeSide, activeSeconds ?? undefined)
    }
    activeMsRef.current = 0

    const sides = phase.pairedSides
    if (sides && sideStep + 1 < sides.length && !leaveCard) {
      const nextSide = sides[sideStep + 1]
      const nextSeconds = phase.sideSeconds?.[nextSide] ?? phase.seconds
      setSideStep(sideStep + 1)
      setStage('ready')
      setRemainingMs(nextSeconds != null ? nextSeconds * 1000 : null)
      formAnnouncedRef.current = null
      return
    }

    if (index + 1 >= phases.length) {
      completeSession(nextLog)
      return
    }
    const upcoming = phases[index + 1]
    setIndex(index + 1)
    setSideStep(0)
    setStage('ready')
    setRemainingMs(upcoming.seconds != null ? upcoming.seconds * 1000 : null)
    formAnnouncedRef.current = null
  }

  finishRef.current = finishCurrent

  function skip() {
    if (stageRef.current === 'running') syncHoldClock()
    clearTickers()
    holdEndsAtRef.current = null
    holdClockRef.current = null
    if (!phase) return
    const budgetMs = activeSeconds != null ? activeSeconds * 1000 : null
    let status = classifyPhase(activeMsRef.current, budgetMs)
    if (activeMsRef.current < 400) status = 'skipped'
    else if (status === 'completed') status = 'partial'
    const entry: PhaseLog = {
      moveId: phase.moveId,
      moveName: phase.moveName,
      label: phase.pairedSides ? `${activeSide === 'left' ? 'Left' : 'Right'}` : phase.label,
      side: activeSide,
      status,
      activeMs: activeMsRef.current,
      budgetMs,
      primaryTarget: phase.primaryTarget,
    }
    const skippedRest =
      phase.pairedSides?.slice(sideStep + 1).map((side) => ({
        ...entry,
        side,
        label: side === 'left' ? 'Left' : 'Right',
        status: 'skipped' as const,
        activeMs: 0,
      })) ?? []
    const nextLog = [...log, entry, ...skippedRest]
    setLog(nextLog)
    activeMsRef.current = 0
    if (index + 1 >= phases.length) {
      completeSession(nextLog)
      return
    }
    const upcoming = phases[index + 1]
    setIndex(index + 1)
    setSideStep(0)
    setStage('ready')
    setRemainingMs(upcoming.seconds != null ? upcoming.seconds * 1000 : null)
    formAnnouncedRef.current = null
  }

  function back() {
    clearTickers()
    holdEndsAtRef.current = null
    holdClockRef.current = null
    if (sideStep > 0 && phase) {
      const firstSide = phase.pairedSides?.[0]
      const firstSeconds = firstSide ? (phase.sideSeconds?.[firstSide] ?? phase.seconds) : phase.seconds
      setSideStep(0)
      setStage('ready')
      activeMsRef.current = 0
      formAnnouncedRef.current = null
      if (firstSeconds != null) setRemainingMs(firstSeconds * 1000)
      setLog((prev) => prev.slice(0, Math.max(0, prev.length - 1)))
      return
    }
    if (index === 0) {
      setStage('ready')
      activeMsRef.current = 0
      formAnnouncedRef.current = null
      if (activeSeconds != null) setRemainingMs(activeSeconds * 1000)
      return
    }
    setLog((prev) => prev.slice(0, Math.max(0, index - 1)))
    const prevPhase = phases[index - 1]
    setIndex(index - 1)
    setSideStep(0)
    setStage('ready')
    setRemainingMs(prevPhase.seconds != null ? prevPhase.seconds * 1000 : null)
    activeMsRef.current = 0
    formAnnouncedRef.current = null
  }

  function adjust(deltaSec: number) {
    if (!phase || activeSeconds == null) return
    const current =
      stageRef.current === 'running' ? syncHoldClock() : remainingMs
    const next = Math.max(5000, (current ?? activeSeconds * 1000) + deltaSec * 1000)
    setRemainingMs(next)
    if (stageRef.current === 'running') holdEndsAtRef.current = Date.now() + next
  }

  function completeSession(finalLog: PhaseLog[]) {
    clearTickers()
    const summary = summarizeLog(finalLog)
    appendHistory({
      id: `${flow}-${Date.now()}`,
      at: Date.now(),
      routineId: flow,
      title: routine?.title ?? flow,
      completed: summary.completed,
      partial: summary.partial,
      skipped: summary.skipped,
      activeMs: summary.activeMs,
      volumeByTarget: volumeFromLog(finalLog),
    })
    saveSession(null)
    setLog(finalLog)
    setStage('done')
    say(buildStatusPrompt('Session saved.', settings.spokenCues))
  }

  function endNow() {
    clearTickers()
    if (phase && stage !== 'done') {
      const budgetMs = activeSeconds != null ? activeSeconds * 1000 : null
      const status = classifyPhase(activeMsRef.current, budgetMs)
      completeSession([
        ...log,
        {
          moveId: phase.moveId,
          moveName: phase.moveName,
          label: phase.label,
          side: activeSide,
          status,
          activeMs: activeMsRef.current,
          budgetMs,
          primaryTarget: phase.primaryTarget,
        },
      ])
      return
    }
    completeSession(log)
  }

  function handleVoice(command: VoiceCommand) {
    // Read live stage from the ref so mid-hold commands never see a stale closure.
    const live = stageRef.current
    if (tutorialOpen) {
      setTutorialOpen(false)
      setPausedForTutorial(false)
    }
    if (command === 'start') {
      if (live === 'paused') resume()
      else if (live === 'ready') startPhase()
      else if (live === 'reps') finishCurrent('completed')
      return
    }
    if (command === 'pause') {
      if (live === 'running' || live === 'getset') pause()
      return
    }
    if (command === 'resume') {
      if (live === 'paused') resume()
      else if (live === 'ready') startPhase()
      return
    }
    if (command === 'next') {
      // Mid-move: count partial/completed from elapsed time, then advance.
      if (live === 'reps') finishCurrent('completed')
      else if (live === 'running' || live === 'paused' || live === 'getset') finishCurrent()
      else if (phase?.pairedSides && sideStep + 1 < phase.pairedSides.length) finishCurrent()
      else finishCurrent('skipped')
      return
    }
    if (command === 'back') {
      back()
      return
    }
    if (command === 'skip') {
      skip()
      return
    }
    if (command === 'repeat') {
      clearTickers()
      activeMsRef.current = 0
      setSideStep(0)
      if (phase?.seconds != null) setRemainingMs(phase.seconds * 1000)
      setStage('ready')
      formAnnouncedRef.current = null
      return
    }
    if (command === 'help') {
      setHelpOpen(true)
      return
    }
    if (command === 'end') setEndConfirm(true)
  }

  voiceHandlerRef.current = handleVoice

  if (!routine) {
    return (
      <main className="app-shell">
        <p>Unknown routine.</p>
        <Link to="/">Home</Link>
      </main>
    )
  }

  if (!phases.length) {
    return (
      <main className="app-shell">
        <p>No movements selected.</p>
        <Link to={flow === MY_ROUTINE_ID ? '/my-routine' : `/setup?kind=${flow}`}>Back to setup</Link>
      </main>
    )
  }

  if (stage === 'done') {
    const summary = summarizeLog(log)
    return (
      <main className="app-shell">
        <p className="muted" style={{ margin: 0 }}>
          {routine.title}
        </p>
        <h1 className="font-display" style={{ margin: 0, fontSize: '2.5rem', lineHeight: 1 }}>
          Done for now
        </h1>
        <div className="stat-grid">
          <div className="stat">
            <strong>{summary.completed}</strong>
            <span className="muted">Done</span>
          </div>
          <div className="stat">
            <strong>{summary.partial}</strong>
            <span className="muted">Partial</span>
          </div>
          <div className="stat">
            <strong>{summary.skipped}</strong>
            <span className="muted">Skipped</span>
          </div>
        </div>
        <p style={{ margin: 0 }}>Active time {formatMinutes(summary.activeMs)}. Saved on this device.</p>
        <p className="muted" style={{ margin: 0 }}>
          Skips keep honest history. Nothing here promises flexibility deadlines or pain relief.
        </p>
        <button type="button" className="btn btn-primary" style={{ width: '100%' }} onClick={() => navigate('/')}>
          Home
        </button>
        <Link to="/history" className="muted">
          View history
        </Link>
      </main>
    )
  }

  if (!phase) return null

  return (
    <main className="app-shell" onPointerDownCapture={rearmVoice}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem' }}>
        <p className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>
          {routine.title} · {phase.section}
        </p>
        <p className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>
          {index + 1}/{phases.length}
        </p>
      </div>

      <h1 className="font-display" style={{ margin: 0, fontSize: 'clamp(1.55rem, 5.5vw, 2.15rem)', lineHeight: 1.05 }}>
        {phase.moveName}
      </h1>
      <p style={{ margin: 0, fontWeight: 700 }}>{phase.label}</p>
      {phase.pairedSides ? (
        <p className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>
          {activeSide === 'left' ? 'Left side' : 'Right side'}
        </p>
      ) : null}

      {restored ? <p className="pill">Restored · paused with time remaining</p> : null}

      {settings.voiceEnabled ? (
        <button
          type="button"
          className="btn btn-ghost"
          style={{ justifyContent: 'flex-start', minHeight: '2.5rem', fontSize: '0.85rem', fontWeight: 500 }}
          onClick={() => setSpokenCues(settings.spokenCues === 'off' ? 'full' : 'off')}
        >
          {settings.spokenCues === 'off' ? 'Spoken cues off · tap to turn on' : 'Spoken cues on · tap to turn off'}
        </button>
      ) : null}

      <div className="pose-frame">
        <img src={phase.photo} alt="" />
      </div>

      {phase.watch ? (
        <button
          type="button"
          className="btn btn-secondary watch-open"
          style={{ width: '100%' }}
          onClick={() => {
            const wasRunning = stage === 'running' || stage === 'getset'
            if (wasRunning) {
              if (stage === 'running') syncHoldClock()
              clearTickers()
              holdEndsAtRef.current = null
              holdClockRef.current = null
              setStage('paused')
              setPausedForTutorial(true)
            } else {
              setPausedForTutorial(false)
            }
            setTutorialOpen(true)
          }}
        >
          ▶ {phase.watchLabel || 'Watch Form Tutorial'}
        </button>
      ) : null}

      {tutorialOpen && phase.watch ? (
        <div
          className="tutorial-modal"
          role="dialog"
          aria-modal="true"
          aria-label={`${phase.moveName} form tutorial`}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setTutorialOpen(false)
              if (pausedForTutorial) setPausedForTutorial(false)
            }
          }}
        >
          <div className="tutorial-sheet">
            <div className="tutorial-sheet-head">
              <div>
                <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
                  {phase.watchProvider || 'Tutorial'}
                  {phase.watchStartSeconds && phase.watchStartSeconds > 0
                    ? ` · starts at ${phase.watchStartSeconds}s`
                    : ''}
                </p>
                <h2 className="font-display" style={{ margin: '0.15rem 0 0', fontSize: '1.25rem' }}>
                  {phase.moveName}
                </h2>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setTutorialOpen(false)
                  if (pausedForTutorial) {
                    setPausedForTutorial(false)
                    // Stay paused — user chooses Resume so the timer never auto-continues mid-tutorial.
                  }
                }}
              >
                Close
              </button>
            </div>

            {(() => {
              const youtubeEmbed =
                resolveEmbedUrl(phase.watch, phase.watchStartSeconds ?? 0, true) ||
                (phase.watchEmbed
                  ? resolveEmbedUrl(phase.watchEmbed, phase.watchStartSeconds ?? 0, true) ||
                    phase.watchEmbed
                  : undefined)
              // Prefer YouTube embed; otherwise load the free source page inside the sheet.
              const iframeSrc = youtubeEmbed || phase.watch
              return (
                <div className="tutorial-embed">
                  <iframe
                    key={iframeSrc}
                    title={`${phase.moveName} form tutorial`}
                    src={iframeSrc}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                  />
                </div>
              )
            })()}

            <div className="row" style={{ marginTop: '0.75rem' }}>
              <a className="btn btn-primary" href={phase.watch} target="_blank" rel="noreferrer">
                Open in new tab
              </a>
              {pausedForTutorial ? (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => {
                    setTutorialOpen(false)
                    setPausedForTutorial(false)
                    beginHold()
                  }}
                >
                  Resume timer
                </button>
              ) : null}
            </div>
            <p className="muted" style={{ margin: '0.65rem 0 0', fontSize: '0.88rem' }}>
              Watching does not advance, skip, or complete this move. Timer stays paused until you resume.
            </p>
          </div>
        </div>
      ) : null}

      <p style={{ margin: 0 }}>
        {phase.cue} {phase.avoid}
      </p>
      <p className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>
        Expect: {phase.expectedFeel}
      </p>

      <div style={{ display: 'flex', alignItems: 'end', gap: '0.75rem', flexWrap: 'wrap' }}>
        {activeSeconds != null && (stage === 'ready' || stage === 'paused') ? (
          <button
            type="button"
            className="timer"
            onClick={stage === 'paused' ? resume : startPhase}
            aria-label={stage === 'paused' ? 'Resume timer' : `Start ${activeSeconds} second timer`}
          >
            {formatClock(remainingMs ?? activeSeconds * 1000)}
          </button>
        ) : (
          <div className="timer">
            {stage === 'getset'
              ? getSetLeft
              : phase.kind === 'reps'
                ? phase.target
                : formatClock(remainingMs ?? (activeSeconds ?? 0) * 1000)}
          </div>
        )}
        <span className="muted" style={{ paddingBottom: '0.45rem' }}>
          {stage === 'getset'
            ? 'Get set'
            : phase.kind === 'reps'
              ? 'Reps'
              : phase.target
                ? phase.target
                : activeSeconds != null
                  ? `${activeSeconds} seconds`
                  : 'Hold'}
        </span>
      </div>

      <div className="row">
        {phase.kind !== 'reps' ? (
          <>
            <button type="button" className="btn btn-ghost" onClick={() => adjust(-10)} disabled={stage === 'getset'}>
              −10s
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => adjust(10)} disabled={stage === 'getset'}>
              +10s
            </button>
          </>
        ) : null}
        <button type="button" className="btn btn-ghost" onClick={back}>
          Back
        </button>
        <button type="button" className="btn btn-ghost" onClick={skip}>
          Skip
        </button>
      </div>

      <div className="grid-2">
        {stage === 'ready' || stage === 'paused' ? (
          <button type="button" className="btn btn-primary" style={{ minHeight: '3.3rem' }} onClick={stage === 'paused' ? resume : startPhase}>
            {stage === 'paused' ? 'Resume' : activeSeconds != null ? `Start ${activeSeconds}s timer` : 'Start'}
          </button>
        ) : stage === 'running' || stage === 'getset' ? (
          <button type="button" className="btn btn-primary" style={{ minHeight: '3.3rem' }} onClick={pause} disabled={stage === 'getset'}>
            Pause
          </button>
        ) : (
          <button type="button" className="btn btn-primary" style={{ minHeight: '3.3rem' }} onClick={() => finishCurrent('completed')}>
            Done
          </button>
        )}
        <button
          type="button"
          className="btn btn-secondary"
          style={{ minHeight: '3.3rem' }}
          onClick={() => {
            if (stage === 'reps') finishCurrent('completed')
            else if (stage === 'running' || stage === 'paused' || stage === 'getset') finishCurrent()
            else if (phase.pairedSides && sideStep + 1 < phase.pairedSides.length) finishCurrent()
            else finishCurrent('skipped')
            rearmVoice()
          }}
        >
          {phase.kind === 'reps' && stage === 'reps' ? 'Done' : 'Next'}
        </button>
      </div>

      {nextPhase ? (
        <p className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>
          Next: {nextPhase.moveName} · {nextPhase.label}
        </p>
      ) : (
        <p className="muted" style={{ margin: 0, fontSize: '0.92rem' }}>
          Last movement in this session.
        </p>
      )}

      <div className="row">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            if (!hurtsOpen && (stage === 'running' || stage === 'getset')) pause()
            setHurtsOpen((v) => !v)
            setHelpOpen(false)
          }}
        >
          Hurts
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setHelpOpen((v) => !v)
            setHurtsOpen(false)
          }}
        >
          Help
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => setEndConfirm(true)}>
          End
        </button>
      </div>

      <button
        type="button"
        className="btn btn-ghost"
        style={{ justifyContent: 'flex-start', minHeight: '2.5rem', fontSize: '0.85rem', fontWeight: 500 }}
        onClick={() => {
          // Soft re-arm first; full recreate only if still idle.
          rearmVoice()
          if (/idle|paused|unavailable|permission/i.test(voiceStatus)) {
            setVoiceEpoch((n) => n + 1)
          }
        }}
      >
        {voiceStatus}
        {heard ? ` · Heard: ${heard}` : ' · Say next, pause, done, skip, back, start'}
      </button>

      {helpOpen ? (
        <div className="help-panel">
          <p style={{ margin: 0 }}>{phase.help}</p>
          <p className="muted" style={{ margin: '0.6rem 0 0' }}>
            Ease out if it hurts. Stretching should produce tolerable muscular tension, not sharp pain.
          </p>
        </div>
      ) : null}

      {hurtsOpen ? (
        <div className="hurts-panel">
          <p style={{ margin: 0, fontWeight: 700 }}>Paused so you can ease out.</p>
          <p className="muted" style={{ margin: '0.45rem 0 0' }}>
            Skip this move, or end the session. Sharp pain or nerve-like symptoms should stop progression for that exercise.
          </p>
          <div className="row" style={{ marginTop: '0.7rem' }}>
            <button type="button" className="btn btn-secondary" onClick={skip}>
              Skip this move
            </button>
            <button type="button" className="btn btn-ghost" onClick={endNow}>
              End session
            </button>
          </div>
        </div>
      ) : null}

      {endConfirm ? (
        <div className="help-panel">
          <p style={{ margin: 0, fontWeight: 700 }}>End this session?</p>
          <div className="row" style={{ marginTop: '0.7rem' }}>
            <button type="button" className="btn btn-primary" onClick={endNow}>
              End and save
            </button>
            <button type="button" className="btn btn-ghost" onClick={() => setEndConfirm(false)}>
              Keep going
            </button>
          </div>
        </div>
      ) : null}

      <Link to="/" className="muted" style={{ fontSize: '0.92rem' }}>
        Leave for later
      </Link>
    </main>
  )
}
