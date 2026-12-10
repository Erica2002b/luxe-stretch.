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
