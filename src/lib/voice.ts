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

/** Ignore mic input while the app is talking so TTS cannot retrigger commands. */
let commandMuteUntil = 0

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
  // ~14 chars/sec, plus a buffer for recognition to settle after TTS.
  return Math.min(9000, Math.max(700, (text.length / 14) * 1000) + 450)
}

export function speak(text: string, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !window.speechSynthesis) return
  // Cancel prior prompt so commands aren't buried under long announcements.
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.rate = 1.05
  muteVoiceCommands(estimateSpeechMs(text))
  u.onend = () => muteVoiceCommands(350)
  u.onerror = () => muteVoiceCommands(200)
  window.speechSynthesis.speak(u)
}

export function createVoiceListener(opts: {
  enabled: boolean
  onCommand: (command: VoiceCommand, transcript: string) => void
  onStatus: (status: string) => void
}) {
  if (!opts.enabled || !speechSupported()) {
    opts.onStatus(speechSupported() ? 'Voice off' : 'Voice unavailable in this browser')
    return {
      stop() {},
      restart() {},
      setHandler(_fn: typeof opts.onCommand) {},
    }
  }

  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!Ctor) {
    opts.onStatus('Voice unavailable')
    return {
      stop() {},
      restart() {},
      setHandler(_fn: typeof opts.onCommand) {},
    }
  }

  let stopped = false
  let restartTimer: number | null = null
  let lastCommand: VoiceCommand | null = null
  let lastCommandAt = 0
  let handler = opts.onCommand
  const rec = new Ctor()
  rec.continuous = true
  rec.interimResults = true
  rec.lang = 'en-US'
  if (typeof rec.maxAlternatives === 'number') rec.maxAlternatives = 3

  function matchCommand(raw: string): VoiceCommand | null {
    return parseVoiceCommand(raw)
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

  rec.onstart = () => {
    if (!stopped) opts.onStatus('Listening')
  }

  rec.onresult = (ev) => {
    if (voiceCommandsMuted()) return
    // Prefer the newest chunk so mid-hold "next" fires as soon as it's heard.
    for (let i = ev.resultIndex; i < ev.results.length; i += 1) {
      const result = ev.results[i]
      const transcript = result?.[0]?.transcript ?? ''
      const command = matchCommand(transcript)
      if (!command) continue
      // Act on strong interim matches immediately; finals always fire.
      if (result.isFinal || transcript.trim().split(/\s+/).length <= 4) {
        emit(command, transcript.trim())
        return
      }
    }
  }

  rec.onerror = (ev) => {
    if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
      stopped = true
      opts.onStatus('Mic permission needed')
      return
    }
    // Common when TTS starts or the tab blurs — keep listening without alarming.
    if (ev.error === 'aborted' || ev.error === 'no-speech' || ev.error === 'interrupted') return
    opts.onStatus(`Voice: ${ev.error}`)
  }

  rec.onend = () => {
    if (stopped) return
    if (restartTimer) window.clearTimeout(restartTimer)
    // If the app is still speaking, wait until mute clears so we don't hear TTS.
    const wait = voiceCommandsMuted() ? Math.max(220, commandMuteUntil - Date.now() + 80) : 180
    restartTimer = window.setTimeout(() => {
      if (stopped) return
      try {
        rec.start()
        opts.onStatus('Listening')
      } catch {
        opts.onStatus('Voice idle — tap to retry')
      }
    }, wait)
  }

  try {
    rec.start()
    opts.onStatus('Listening')
  } catch {
    opts.onStatus('Voice idle')
  }

  return {
    stop() {
      stopped = true
      if (restartTimer) window.clearTimeout(restartTimer)
      try {
        rec.onend = null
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
      try {
        rec.start()
        opts.onStatus('Listening')
      } catch {
        opts.onStatus('Voice idle')
      }
    },
    setHandler(fn: typeof opts.onCommand) {
      handler = fn
    },
  }
}
