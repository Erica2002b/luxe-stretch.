type SpeechRecognitionResultLike = {
  isFinal: boolean
  0?: { transcript: string; confidence?: number }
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
  { phrase: /\bstop\b/, command: 'pause' },
]

/** Ignore command results while the app is talking so TTS cannot retrigger commands. */
let commandMuteUntil = 0

/** Active listener re-arms the mic; speak() and button taps both call this. */
let activeVoiceKick: ((fromGesture?: boolean) => void) | null = null

export function muteVoiceCommands(ms: number) {
  commandMuteUntil = Math.max(commandMuteUntil, Date.now() + Math.max(0, ms))
}

export function voiceCommandsMuted() {
  return Date.now() < commandMuteUntil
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

function estimateSpeechMs(text: string) {
  // Form prompts run longer than the old name-only lines. Mute for the whole utterance.
  return Math.min(16000, Math.max(700, (text.length / 12) * 1000) + 550)
}

function kickVoice(fromGesture = false) {
  activeVoiceKick?.(fromGesture)
}

export function speak(text: string, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !window.speechSynthesis) return
  // Cancel prior prompt so commands aren't buried under long announcements.
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.rate = 1.05
  muteVoiceCommands(estimateSpeechMs(text))
  u.onend = () => {
    muteVoiceCommands(280)
    // TTS often stops the mic; restart right away. Commands stay muted briefly.
    kickVoice(false)
  }
  u.onerror = () => {
    muteVoiceCommands(160)
    kickVoice(false)
  }
  window.speechSynthesis.speak(u)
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

  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!Ctor) {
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
  let handler = opts.onCommand
  const rec = new Ctor()
  rec.continuous = true
  rec.interimResults = true
  rec.lang = 'en-US'
  if (typeof rec.maxAlternatives === 'number') rec.maxAlternatives = 3

  function clearRestartTimer() {
    if (restartTimer != null) {
      window.clearTimeout(restartTimer)
      restartTimer = null
    }
  }

  function emit(command: VoiceCommand, transcript: string) {
    if (voiceCommandsMuted()) return
    const now = Date.now()
    // Dedupe rapid duplicate finals/interims for the same command.
    if (command === lastCommand && now - lastCommandAt < 1100) return
    lastCommand = command
    lastCommandAt = now
    // Stop talking over the user so recognition stays responsive.
    if (window.speechSynthesis?.speaking) window.speechSynthesis.cancel()
    handler(command, transcript)
  }

  function startNow() {
    if (stopped) return
    if (recognitionActive || startInFlight) return
    startInFlight = true
    try {
      rec.start()
      // onstart confirms; if the browser never fires it, the watchdog retries.
      opts.onStatus('Listening')
    } catch (err) {
      startInFlight = false
      const name = err instanceof DOMException ? err.name : ''
      if (name === 'InvalidStateError') {
        recognitionActive = true
        opts.onStatus('Listening')
        return
      }
      recognitionActive = false
      opts.onStatus('Voice paused — tap a button to resume')
    }
    window.setTimeout(() => {
      startInFlight = false
    }, 400)
  }

  function restartSoon(delayMs: number) {
    if (stopped) return
    clearRestartTimer()
    restartTimer = window.setTimeout(() => {
      restartTimer = null
      startNow()
    }, Math.max(30, delayMs))
  }

  /**
   * Keep recognition running for the whole session.
   * Mute only ignores results — it must not block the mic from listening.
   */
  function ensureListening(fromGesture = false) {
    if (stopped) return
    if (recognitionActive) {
      if (fromGesture) opts.onStatus('Listening')
      return
    }
    clearRestartTimer()
    if (fromGesture) {
      // Chrome / Safari often require start() inside the tap itself.
      startNow()
      return
    }
    restartSoon(50)
  }

  rec.onstart = () => {
    recognitionActive = true
    startInFlight = false
    if (!stopped) opts.onStatus('Listening')
  }

  rec.onresult = (ev) => {
    if (voiceCommandsMuted()) return
    // Prefer the newest chunk so mid-hold "next" fires as soon as it's heard.
    for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
      const result = ev.results[i]
      const transcript = result?.[0]?.transcript ?? ''
      const command = parseVoiceCommand(transcript)
      if (!command) continue
      // Act on strong interim matches immediately; finals always fire.
      if (result.isFinal || transcript.trim().split(/\s+/).length <= 4) {
        emit(command, transcript.trim())
        return
      }
    }
  }

  rec.onerror = (ev) => {
    recognitionActive = false
    startInFlight = false
    if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
      stopped = true
      opts.onStatus('Mic permission needed')
      return
    }
    // Aborted / no-speech / interrupted are normal after a tap or TTS.
    if (!stopped) restartSoon(ev.error === 'no-speech' ? 40 : 90)
  }

  rec.onend = () => {
    recognitionActive = false
    startInFlight = false
    if (stopped) return
    // Always come back. Do not wait for the TTS mute window.
    restartSoon(40)
  }

  function onUserGesture() {
    ensureListening(true)
  }

  function onVisible() {
    if (stopped) return
    if (document.visibilityState === 'visible') ensureListening(false)
  }

  // Any tap, including Pause / Next / Start, re-arms the mic with a live gesture.
  document.addEventListener('pointerdown', onUserGesture, true)
  document.addEventListener('touchend', onUserGesture, true)
  document.addEventListener('keydown', onUserGesture, true)
  document.addEventListener('visibilitychange', onVisible)

  const kick = (fromGesture?: boolean) => ensureListening(Boolean(fromGesture))
  activeVoiceKick = kick

  watchdogTimer = window.setInterval(() => {
    if (stopped || recognitionActive || startInFlight) return
    startNow()
  }, 1200)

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
      document.removeEventListener('touchend', onUserGesture, true)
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
    },
    restart() {
      stopped = false
      recognitionActive = false
      startNow()
    },
    nudge() {
      if (stopped) stopped = false
      ensureListening(true)
    },
    setHandler(fn: typeof opts.onCommand) {
      handler = fn
    },
  }
}
