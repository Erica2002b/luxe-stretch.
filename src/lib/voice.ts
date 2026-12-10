type SpeechRecognitionLike = {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: ((ev: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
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

const COMMANDS: Array<{ phrase: string; command: VoiceCommand }> = [
  { phrase: 'start', command: 'start' },
  { phrase: 'pause', command: 'pause' },
  { phrase: 'resume', command: 'resume' },
  { phrase: 'continue', command: 'resume' },
  { phrase: 'next', command: 'next' },
  { phrase: 'back', command: 'back' },
  { phrase: 'previous', command: 'back' },
  { phrase: 'skip', command: 'skip' },
  { phrase: 'repeat', command: 'repeat' },
  { phrase: 'help', command: 'help' },
  { phrase: 'end', command: 'end' },
  { phrase: 'stop', command: 'end' },
]

export function speechSupported() {
  return typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
}

export function speak(text: string, enabled: boolean) {
  if (!enabled || typeof window === 'undefined' || !window.speechSynthesis) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.rate = 1
  window.speechSynthesis.speak(u)
}

export function createVoiceListener(opts: {
  enabled: boolean
  onCommand: (command: VoiceCommand, transcript: string) => void
  onStatus: (status: string) => void
}) {
  if (!opts.enabled || !speechSupported()) {
    opts.onStatus(speechSupported() ? 'Voice off' : 'Voice unavailable in this browser')
    return { stop() {}, restart() {} }
  }

  const Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
  if (!Ctor) {
    opts.onStatus('Voice unavailable')
    return { stop() {}, restart() {} }
  }

  let stopped = false
  const rec = new Ctor()
  rec.continuous = true
  rec.interimResults = false
  rec.lang = 'en-US'

  rec.onresult = (ev) => {
    const transcript = Array.from(ev.results)
      .map((r) => r[0]?.transcript ?? '')
      .join(' ')
      .toLowerCase()
      .trim()
    for (const row of COMMANDS) {
      if (transcript.includes(row.phrase)) {
        opts.onCommand(row.command, transcript)
        return
      }
    }
  }

  rec.onerror = (ev) => {
    // Avoid tight reconnect loops on unsupported/permission errors
    if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
      stopped = true
      opts.onStatus('Mic permission needed')
      return
    }
    if (ev.error === 'aborted') return
    opts.onStatus(`Voice: ${ev.error}`)
  }

  rec.onend = () => {
    if (stopped) return
    // Gentle restart with delay — prevents the old tight reconnect loop
    window.setTimeout(() => {
      if (stopped) return
      try {
        rec.start()
        opts.onStatus('Listening')
      } catch {
        opts.onStatus('Voice idle')
      }
    }, 600)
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
      try {
        rec.stop()
      } catch {
        /* ignore */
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
  }
}
