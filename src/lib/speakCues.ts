import type { SpokenCueLevel } from './storage'

/** Short spoken prompts that name the move and its key form cues. */

export type SpeakPhase = {
  moveName: string
  label: string
  cue: string
  avoid: string
  expectedFeel: string
  kind: 'hold' | 'reps' | 'warmup'
  target?: string
}

/**
 * Rewrite phrases the mic can hear as commands.
 * "back", "start", and "stop" show up in real form cues and move names.
 */
export function softenForTts(text: string): string {
  let t = text
  const replacements: Array<[RegExp, string]> = [
    [/rock-back/gi, 'rock rearward'],
    [/low-back|lower back|low back/gi, 'lower spine'],
    [/mid-back|mid back/gi, 'mid spine'],
    [/upper-back|upper back/gi, 'upper spine'],
    [/back-hip|back hip/gi, 'rear hip'],
    [/back-leg|back leg/gi, 'rear leg'],
    [/back heel/gi, 'rear heel'],
    [/back knee/gi, 'rear knee'],
    [/back of/gi, 'rear of'],
    [/back body/gi, 'rear body'],
    [/hips back/gi, 'hips rearward'],
    [/forward\/back/gi, 'forward and rearward'],
    [/keep back as long/gi, 'keep the spine long'],
    [/flat back/gi, 'flat spine'],
    [/rolling back/gi, 'rolling rearward'],
    [/\bback\b/gi, 'rear'],
    [/\b(start|begin)\b/gi, 'setup'],
    [/\bgo\b/gi, 'ease into'],
    [/\bnext\b/gi, 'following'],
    [/\b(pause|stop)\b/gi, 'ease'],
    [/\bskip\b/gi, 'leave'],
    [/\bpass\b/gi, 'ease by'],
    [/\b(resume|continue)\b/gi, 'carry on'],
    [/\b(repeat|again|redo)\b/gi, 'once more'],
    [/\b(help|how)\b/gi, 'support'],
    [/\bform\b/gi, 'shape'],
    [/\b(end|finish)\b/gi, 'wrap'],
    [/90°/g, '90 degrees'],
    [/~/g, ' about '],
    [/\//g, ' or '],
  ]
  for (const [pattern, replacement] of replacements) t = t.replace(pattern, replacement)
  return t.replace(/\s+/g, ' ').trim()
}

function cueLines(cue: string): string[] {
  return cue
    .split(/[.;]\s*/)
    .map((part) => softenForTts(part.replace(/\.$/, '')))
    .filter((part) => part.length > 2)
    .slice(0, 3)
}

function sidePhrase(label: string): string {
  const trimmed = label.trim()
  if (/^left\b/i.test(trimmed)) return softenForTts(trimmed.replace(/^left\b/i, 'Left side'))
  if (/^right\b/i.test(trimmed)) return softenForTts(trimmed.replace(/^right\b/i, 'Right side'))
  if (/^\(/.test(trimmed)) return softenForTts(trimmed.replace(/[()]/g, ''))
  if (/^hold$/i.test(trimmed)) return ''
  if (/warm/i.test(trimmed)) return 'Warm-up'
  return softenForTts(trimmed)
}

function focusPhrase(cue: string): string {
  const lines = cueLines(cue)
  if (!lines.length) return ''
  return `Focus: ${lines.join('. ')}.`
}

function avoidPhrase(avoid: string): string {
  if (!avoid.trim()) return ''
  const cleaned = softenForTts(avoid.replace(/^Avoid:\s*/i, '').replace(/\.$/, ''))
  if (!cleaned) return ''
  const sentence = cleaned.charAt(0).toLowerCase() + cleaned.slice(1)
  return `Avoid ${sentence}.`
}

function nameAndSide(phase: SpeakPhase): string {
  const parts = [
    `${softenForTts(phase.moveName)}.`,
    sidePhrase(phase.label) ? `${sidePhrase(phase.label)}.` : '',
  ]
  return parts.filter(Boolean).join(' ')
}

/** Name, side, and the important shape cues. Used while getting into the move. */
export function buildSetupPrompt(phase: SpeakPhase, level: SpokenCueLevel = 'full'): string | null {
  if (level === 'off') return null
  if (level === 'minimal') return nameAndSide(phase)
  const parts = [nameAndSide(phase), focusPhrase(phase.cue), avoidPhrase(phase.avoid)]
  return parts.filter(Boolean).join(' ')
}

/** Full hold line when setup speech did not already cover the cues. */
export function buildHoldPrompt(phase: SpeakPhase, level: SpokenCueLevel = 'full'): string | null {
  if (level === 'off') return null
  const setup = buildSetupPrompt(phase, level)
  if (!phase.target || level === 'minimal') return setup
  return [setup, `${softenForTts(phase.target)}.`].filter(Boolean).join(' ')
}

/** Rep work: target plus the same shape focus. */
export function buildRepsPrompt(phase: SpeakPhase, level: SpokenCueLevel = 'full'): string | null {
  if (level === 'off') return null
  if (level === 'minimal') {
    const parts = [
      `${softenForTts(phase.moveName)}.`,
      phase.target ? `${softenForTts(phase.target)}.` : '',
      'Confirm when ready.',
    ]
    return parts.filter(Boolean).join(' ')
  }
  const parts = [
    `${softenForTts(phase.moveName)}.`,
    phase.target ? `${softenForTts(phase.target)}.` : '',
    focusPhrase(phase.cue),
    avoidPhrase(phase.avoid),
    'Confirm when ready.',
  ]
  return parts.filter(Boolean).join(' ')
}

/** Preview the next move, with a form cue only at the full level. */
export function buildComingUpPrompt(phase: SpeakPhase, level: SpokenCueLevel = 'full'): string | null {
  if (level === 'off') return null
  if (level === 'minimal') return `Coming up. ${softenForTts(phase.moveName)}.`
  const first = cueLines(phase.cue)[0]
  const tip = first ? ` Focus: ${first}.` : ''
  return `Coming up. ${softenForTts(phase.moveName)}.${tip}`
}

/** Short status lines such as pause or session saved. Silent when cues are off. */
export function buildStatusPrompt(text: string, level: SpokenCueLevel): string | null {
  return level === 'off' ? null : text
}
