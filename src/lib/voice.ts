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

/** Active listener re-arms the mic after speech and button taps. */
let activeVoiceKick: ((reason?: 'speech' | 'gesture') => void) | null = null
let cueSpeaking = false

export function muteVoiceCommands(_ms: number) {
  // Commands stay live while a cue is speaking.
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

function kickVoice(reason?: 'speech' | 'gesture') {
  activeVoiceKick?.(reason)
}

function releaseCue() {
  cueSpeaking = false
  kickVoice('speech')
}

export function speak(text: string, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !window.speechSynthesis) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.rate = 1.05
  cueSpeaking = true
  u.onend = () => releaseCue()
  u.onerror = () => releaseCue()
  window.speechSynthesis.speak(u)
  const started = Date.now()
  const watch = window.setInterval(() => {
    if (!cueSpeaking) {
      window.clearInterval(watch)
      return
    }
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
  let handler = opts.onCommand
  let continuous = true
  const Recognition = SpeechCtor
  let rec = makeRecognizer()

  function makeRecognizer() {
    const next = new Recognition()
    next.continuous = continuous
    next.interimResults = true
    next.lang = 'en-US'
    if (typeof next.maxAlternatives === 'number') next.maxAlternatives = 3
    next.onstart = () => {
      recognitionActive = true
      startInFlight = false
      if (!stopped) opts.onStatus('Listening')
    }
    next.onresult = (ev) => {
      for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
        const result = ev.results[i]
        const altCount = Math.max(1, result.length || 1)
        for (let alt = 0; alt < altCount; alt += 1) {
          const transcript = result?.[alt]?.transcript ?? ''
          const command = parseVoiceCommand(transcript)
          if (!command) continue
          emit(command, transcript.trim())
          return
        }
      }
    }
    next.onerror = (ev) => {
      recognitionActive = false
      startInFlight = false
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        stopped = true
        opts.onStatus('Mic permission needed')
        return
      }
      // Some phones reject continuous mode. Fall back and keep listening.
      if (continuous && ev.error !== 'no-speech' && ev.error !== 'aborted') {
        continuous = false
      }
      if (!stopped) restartSoon(ev.error === 'no-speech' ? 40 : 120)
    }
    next.onend = () => {
      recognitionActive = false
      startInFlight = false
      if (stopped) return
      restartSoon(60)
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
    } catch (err) {
      startInFlight = false
      const name = err instanceof DOMException ? err.name : ''
      if (name === 'InvalidStateError') {
        recognitionActive = true
        opts.onStatus('Listening')
        return
      }
      rebuild()
      try {
        startInFlight = true
        rec.start()
      } catch {
        startInFlight = false
        recognitionActive = false
        opts.onStatus('Tap to listen')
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
      if (!recognitionActive) startNow()
    }, Math.max(30, delayMs))
  }

  function restartFromGesture() {
    if (stopped) stopped = false
    clearRestartTimer()
    rebuild()
    startNow()
  }

  function onButtonGesture(event: Event) {
    const target = event.target
    if (!(target instanceof Element) || !target.closest('button, a')) return
    // Let the button handler run first, then reopen the mic from this same tap.
    window.setTimeout(() => restartFromGesture(), 0)
  }

  function onVisible() {
    if (stopped) return
    if (document.visibilityState === 'visible' && !recognitionActive) startNow()
  }

  document.addEventListener('pointerup', onButtonGesture, true)
  document.addEventListener('touchend', onButtonGesture, true)
  document.addEventListener('visibilitychange', onVisible)

  const kick = (reason?: 'speech' | 'gesture') => {
    if (stopped) return
    if (reason === 'gesture') {
      restartFromGesture()
      return
    }
    // Speech playback often stops the mic. Reopen it when the cue ends.
    if (reason === 'speech') {
      recognitionActive = false
      startInFlight = false
      rebuild()
      startNow()
      return
    }
    if (!recognitionActive) startNow()
  }
  activeVoiceKick = kick

  watchdogTimer = window.setInterval(() => {
    if (stopped || startInFlight || cueSpeaking) return
    if (!recognitionActive) startNow()
  }, 700)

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
      document.removeEventListener('pointerup', onButtonGesture, true)
      document.removeEventListener('touchend', onButtonGesture, true)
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
      restartFromGesture()
    },
    setHandler(fn: typeof opts.onCommand) {
      handler = fn
    },
  }
}
