type SpeechRecognitionResultLike = {
  isFinal: boolean
  length: number
  [index: number]: { transcript: string; confidence?: number } | undefined
}

type SpeechRecognitionEventLike = {
  resultIndex: number
  results: ArrayLike<SpeechRecognitionResultLike> & { length: number }
}

type SpeechRecognitionLike = {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives?: number
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null
  onerror: ((ev: { error: string }) => void) | null
  onend: (() => void) | null
  onstart: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

declare global {
  interface Window {
    webkitSpeechRecognition?: new () => SpeechRecognitionLike
    SpeechRecognition?: new () => SpeechRecognitionLike
  }
}

export type VoiceCommand =
  | 'start'
  | 'pause'
  | 'resume'
  | 'next'
  | 'back'
  | 'skip'
  | 'repeat'
  | 'help'
  | 'end'

/** Longer / more specific phrases first so "what's next" wins over bare noise. */
const COMMANDS: Array<{ phrase: RegExp; command: VoiceCommand }> = [
  { phrase: /\b(what('?s| is)?\s+next|next\s+(one|move|stretch|exercise)|go\s+next|move\s+on)\b/, command: 'next' },
  { phrase: /\bnext\b/, command: 'next' },
  { phrase: /\b(go\s+back|previous|back)\b/, command: 'back' },
  { phrase: /\b(skip(\s+(this|it|move|stretch))?|pass)\b/, command: 'skip' },
  { phrase: /\b(pause|hold on|freeze)\b/, command: 'pause' },
  { phrase: /\b(resume|continue|unpause|keep going)\b/, command: 'resume' },
  { phrase: /\b(start|begin|go)\b/, command: 'start' },
  { phrase: /\b(repeat|again|redo)\b/, command: 'repeat' },
  { phrase: /\b(help|how|form)\b/, command: 'help' },
  { phrase: /\b(end(\s+session)?|finish|done for now|stop session)\b/, command: 'end' },
  { phrase: /\b(done|finished)\b/, command: 'next' },
  { phrase: /\bstop\b/, command: 'pause' },
]

/** Active listener re-arms the mic; speak() and button taps both call this. */
let activeVoiceKick: ((fromGesture?: boolean) => void) | null = null
let cueSpeaking = false

export function muteVoiceCommands(_ms: number) {
  // Commands stay live while a cue is speaking. Kept so older callers stay harmless.
}

export function voiceCommandsMuted() {
  return false
}

export function parseVoiceCommand(raw: string): VoiceCommand | null {
  const transcript = raw.toLowerCase().replace(/[^\w\s']/g, ' ').replace(/\s+/g, ' ').trim()
  if (!transcript) return null
  for (const row of COMMANDS) {
    if (row.phrase.test(transcript)) return row.command
  }
  return null
}

export function speechSupported() {
  return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
}

function kickVoice(fromGesture = false) {
  activeVoiceKick?.(fromGesture)
}

function releaseCue() {
  cueSpeaking = false
  kickVoice(false)
}

export function speak(text: string, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !window.speechSynthesis) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.rate = 1.05
  cueSpeaking = true
  u.onstart = () => kickVoice(false)
  u.onend = () => releaseCue()
  u.onerror = () => releaseCue()
  window.speechSynthesis.speak(u)
  // Some phones stop the mic while speaking and never fire onend. Re-arm as soon as speech stops.
  const started = Date.now()
  const watch = window.setInterval(() => {
    if (!cueSpeaking) {
      window.clearInterval(watch)
      return
    }
    kickVoice(false)
    const stillTalking = Boolean(window.speechSynthesis?.speaking)
    if (!stillTalking && Date.now() - started > 400) {
      window.clearInterval(watch)
      releaseCue()
    }
    if (Date.now() - started > 12000) {
      window.clearInterval(watch)
      releaseCue()
    }
  }, 220)
}

export type VoiceListener = {
  stop: () => void
  restart: () => void
  /** Re-arm recognition from a user gesture (button press). */
  nudge: () => void
  setHandler: (fn: (command: VoiceCommand, transcript: string) => void) => void
}

export function createVoiceListener(opts: {
  enabled: boolean
  onCommand: (command: VoiceCommand, transcript: string) => void
  onStatus: (status: string) => void
}): VoiceListener {
  if (!opts.enabled || !speechSupported()) {
    opts.onStatus(speechSupported() ? 'Voice off' : 'Voice unavailable in this browser')
    return {
      stop() {},
      restart() {},
      nudge() {},
      setHandler(_fn: typeof opts.onCommand) {},
    }
  }

  const SpeechCtor = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!SpeechCtor) {
    opts.onStatus('Voice unavailable')
    return {
      stop() {},
      restart() {},
      nudge() {},
      setHandler(_fn: typeof opts.onCommand) {},
    }
  }

  let stopped = false
  let recognitionActive = false
  let startInFlight = false
  let restartTimer: number | null = null
  let watchdogTimer: number | null = null
  let lastCommand: VoiceCommand | null = null
  let lastCommandAt = 0
  let lastEventAt = Date.now()
  let handler = opts.onCommand
  const Recognition = SpeechCtor
  let rec = makeRecognizer()

  function makeRecognizer() {
    const next = new Recognition()
    next.continuous = true
    next.interimResults = true
    next.lang = 'en-US'
    if (typeof next.maxAlternatives === 'number') next.maxAlternatives = 3
    next.onstart = () => {
      recognitionActive = true
      startInFlight = false
      lastEventAt = Date.now()
      if (!stopped) opts.onStatus('Listening')
    }
    next.onresult = (ev) => {
      lastEventAt = Date.now()
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        const result = ev.results[i]
        const altCount = Math.max(1, result.length || 1)
        for (let alt = 0; alt < altCount; alt += 1) {
          const transcript = result?.[alt]?.transcript ?? ''
          const command = parseVoiceCommand(transcript)
          if (!command) continue
          // Act on the first interim match so a command does not wait for the phrase to finish.
          emit(command, transcript.trim())
          return
        }
      }
    }
    next.onerror = (ev) => {
      recognitionActive = false
      startInFlight = false
      lastEventAt = Date.now()
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        stopped = true
        opts.onStatus('Mic permission needed')
        return
      }
      if (!stopped) restartSoon(ev.error === 'no-speech' ? 40 : 90)
    }
    next.onend = () => {
      recognitionActive = false
      startInFlight = false
      lastEventAt = Date.now()
      if (stopped) return
      restartSoon(40)
    }
    return next
  }

  function clearRestartTimer() {
    if (restartTimer != null) {
      window.clearTimeout(restartTimer)
      restartTimer = null
    }
  }

  function emit(command: VoiceCommand, transcript: string) {
    const now = Date.now()
    if (command === lastCommand && now - lastCommandAt < 700) return
    lastCommand = command
    lastCommandAt = now
    if (window.speechSynthesis?.speaking) window.speechSynthesis.cancel()
    cueSpeaking = false
    handler(command, transcript)
  }

  function rebuild() {
    try {
      rec.onend = null
      rec.onerror = null
      rec.onresult = null
      rec.onstart = null
      rec.abort()
    } catch {
      /* ignore */
    }
    recognitionActive = false
    startInFlight = false
    rec = makeRecognizer()
  }

  function startNow() {
    if (stopped) return
    if (recognitionActive || startInFlight) return
    startInFlight = true
    try {
      rec.start()
      opts.onStatus('Listening')
    } catch (err) {
      startInFlight = false
      const name = err instanceof DOMException ? err.name : ''
      if (name === 'InvalidStateError' && recognitionActive) {
        opts.onStatus('Listening')
        return
      }
      // A wedged recognizer often throws and never recovers. Build a fresh one.
      rebuild()
      try {
        startInFlight = true
        rec.start()
        opts.onStatus('Listening')
      } catch {
        startInFlight = false
        recognitionActive = false
        opts.onStatus('Voice paused — tap a button to resume')
      }
    }
    window.setTimeout(() => {
      startInFlight = false
    }, 500)
  }

  function restartSoon(delayMs: number) {
    if (stopped) return
    clearRestartTimer()
    restartTimer = window.setTimeout(() => {
      restartTimer = null
      startNow()
    }, Math.max(30, delayMs))
  }

  function ensureListening(fromGesture = false) {
    if (stopped) return
    if (recognitionActive && !fromGesture) {
      return
    }
    clearRestartTimer()
    if (fromGesture) {
      // A button tap often kills recognition without firing onend. Start a fresh one from the gesture.
      rebuild()
      startNow()
      return
    }
    restartSoon(40)
  }

  function onUserGesture() {
    ensureListening(true)
  }

  function onUserGestureEnd() {
    // Restart again after the tap finishes, because the click handler can stop the mic.
    window.setTimeout(() => ensureListening(true), 0)
    window.setTimeout(() => {
      if (!stopped && !recognitionActive) ensureListening(false)
    }, 250)
  }

  function onVisible() {
    if (stopped) return
    if (document.visibilityState === 'visible') ensureListening(false)
  }

  document.addEventListener('pointerdown', onUserGesture, true)
  document.addEventListener('pointerup', onUserGestureEnd, true)
  document.addEventListener('touchend', onUserGestureEnd, true)
  document.addEventListener('keydown', onUserGesture, true)
  document.addEventListener('visibilitychange', onVisible)

  const kick = (fromGesture?: boolean) => {
    if (recognitionActive && Date.now() - lastEventAt > 1200) {
      // The mic looks alive but has not reported anything. Replace it.
      rebuild()
      recognitionActive = false
    }
    ensureListening(Boolean(fromGesture))
  }
  activeVoiceKick = kick

  watchdogTimer = window.setInterval(() => {
    if (stopped || startInFlight) return
    if (!recognitionActive) startNow()
    else if (Date.now() - lastEventAt > 2500) {
      rebuild()
      startNow()
    }
  }, 400)

  startNow()

  return {
    stop() {
      stopped = true
      recognitionActive = false
      startInFlight = false
      clearRestartTimer()
      if (watchdogTimer != null) {
        window.clearInterval(watchdogTimer)
        watchdogTimer = null
      }
      if (activeVoiceKick === kick) activeVoiceKick = null
      document.removeEventListener('pointerdown', onUserGesture, true)
      document.removeEventListener('pointerup', onUserGestureEnd, true)
      document.removeEventListener('touchend', onUserGestureEnd, true)
      document.removeEventListener('keydown', onUserGesture, true)
      document.removeEventListener('visibilitychange', onVisible)
      try {
        rec.onend = null
        rec.onerror = null
        rec.onresult = null
        rec.abort()
      } catch {
        try {
          rec.stop()
        } catch {
          /* ignore */
        }
      }
      if (window.speechSynthesis) window.speechSynthesis.cancel()
      cueSpeaking = false
    },
    restart() {
      stopped = false
      rebuild()
      startNow()
    },
    nudge() {
      if (stopped) stopped = false
      ensureListening(true)
      window.setTimeout(() => {
        if (!stopped && !recognitionActive) ensureListening(true)
      }, 200)
    },
    setHandler(fn: typeof opts.onCommand) {
      handler = fn
    },
  }
}
