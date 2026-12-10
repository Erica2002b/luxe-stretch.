/**
 * Evidence-informed principles for UI copy.
 * Customized in-app routines are coaching aids, not clinical prescriptions.
 */

export type PrincipleReference = {
  id: string
  label: string
  org: string
  url: string
  automatedFetchBlocked?: boolean
  note?: string
}

export const principlesDisclaimer =
  'This customized routine is not a clinically validated prescription. It does not diagnose, treat, or prevent injury. Ease out of sharp pain and seek qualified care for red-flag symptoms.'

export const evidencePrinciples: string[] = [
  'Static stretching improves range of motion when performed consistently.',
  'Greater stretching volume is not automatically more effective.',
  'Dynamic mobility is preferable during preparation for demanding dance and pole activity.',
  'Dedicated flexibility training should occur when the body is adequately warmed up.',
  'Stretching should produce tolerable muscular tension, not sharp pain.',
  'Post-exercise stretching is optional and is not a proven method of preventing delayed-onset muscle soreness.',
  'Passive range of motion does not guarantee active control or safe performance of advanced pole tricks.',
  'Flexibility outcomes vary with anatomy, previous training, recovery, and individual response.',
  'There are no arbitrary flexibility deadlines here — full splits are never promised on a calendar.',
]

export const principleReferences: PrincipleReference[] = [
  {
    id: 'pubmed-dosage-2024',
    label: 'Static stretching dosage systematic review',
    org: 'PubMed',
    url: 'https://pubmed.ncbi.nlm.nih.gov/39614059/',
    automatedFetchBlocked: true,
    note: 'Automated fetch returned 403; open in a browser. Used to support general dosage principles only.',
  },
  {
    id: 'pmc-consensus-2025',
    label: 'International stretching consensus statement',
    org: 'PMC',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12305623/',
    note: 'HTTP 200 on automated check. Open full text for consensus framing.',
  },
  {
    id: 'iadms-warmup',
    label: 'IADMS — Are you warm enough to start dancing?',
    org: 'IADMS',
    url: 'https://iadms.azurewebsites.net/education-resources/blog/2017/april/are-you-warm-enough-to-start-dancing/',
    automatedFetchBlocked: true,
    note: 'Automated fetch failed (URL/host issues). Prefer current IADMS education resources if this mirror is down.',
  },
  {
    id: 'aossm-flexibility',
    label: 'AOSSM flexibility and stretching',
    org: 'AOSSM',
    url: 'https://www.sportsmed.org/flexibility-and-stretching',
    note: 'HTTP 200 on automated check.',
  },
  {
    id: 'mayo-stretching',
    label: 'Mayo Clinic stretching guide',
    org: 'Mayo Clinic',
    url: 'https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/stretching/art-20546848',
    automatedFetchBlocked: true,
    note: 'Automated fetch returned 403; open in a browser. Alternate public URL art-20047931 may also work.',
  },
]

export const principles = {
  disclaimer: principlesDisclaimer,
  bullets: evidencePrinciples,
  references: principleReferences,
}
