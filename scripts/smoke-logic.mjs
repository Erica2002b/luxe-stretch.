function classifyPhase(activeMs, budgetMs) {
  if (activeMs < 400) return 'skipped'
  if (budgetMs != null && activeMs + 900 >= budgetMs) return 'completed'
  if (activeMs >= 400) return 'partial'
  return 'skipped'
}
const cases = [
  [0, 30000, 'skipped'],
  [100, 30000, 'skipped'],
  [5000, 30000, 'partial'],
  [29500, 30000, 'completed'],
]
let fail=0
for (const [a,b,e] of cases) {
  const got=classifyPhase(a,b)
  if (got!==e) { console.error('fail', a,b, got, e); fail++ }
}
if (fail) process.exit(1)
console.log('classifyPhase ok')

function parseVoiceCommand(raw) {
  const COMMANDS = [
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
  const transcript = raw.toLowerCase().replace(/[^\w\s']/g, ' ').replace(/\s+/g, ' ').trim()
  for (const row of COMMANDS) if (row.phrase.test(transcript)) return row.command
  return null
}
const voiceCases = [
  ['next', 'next'],
  ['go next please', 'next'],
  ["what's next", 'next'],
  ['skip this', 'skip'],
  ['pause', 'pause'],
  ['done', 'next'],
  ['stop', 'pause'],
  ['end session', 'end'],
  ['hello there', null],
  // Spoken prompts must not parse as commands (TTS echo safety).
  ['Coming up. Half split.', null],
  ['Okay, holding.', null],
  ['Get ready. Five.', null],
  ['Confirm when ready.', null],
  ['Holding.', null],
  ['Coming up. Doorway chest stretch. Focus: Forearm on frame near 90 degrees.', null],
  ['Half-kneeling hip-flexor stretch. Left side. Focus: Square hips. Gentle posterior pelvic tilt.', null],
]
let vf = 0
for (const [t, e] of voiceCases) {
  const got = parseVoiceCommand(t)
  if (got !== e) { console.error('voice fail', t, got, e); vf++ }
}
if (vf) process.exit(1)
console.log('voice parse ok')

function secondsFromTarget(target) {
  if (!target) return null
  const match = target.match(/(\d+)\s*(?:seconds|second|sec)\b/i)
  if (!match) return null
  const seconds = Number(match[1])
  return Number.isFinite(seconds) && seconds > 0 ? seconds : null
}
const timedTargets = [
  ['15 seconds each way', 15],
  ['15 seconds each side', 15],
  ['about 25 seconds each side', 25],
  ['slow switches for 40 seconds', 40],
  ['10 each side', null],
  ['6 slow cycles', null],
]
let tf = 0
for (const [target, expected] of timedTargets) {
  const got = secondsFromTarget(target)
  if (got !== expected) {
    console.error('timer target fail', target, got, expected)
    tf++
  }
}
if (tf) process.exit(1)
console.log('timer targets ok')
