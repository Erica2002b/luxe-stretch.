/**
 * Short evidence-informed principles for UI copy.
 * Customized in-app routines are coaching aids, not clinical prescriptions.
 */

export type PrincipleReference = {
  id: string
  label: string
  org: string
  url: string
  /** True when automated HTTP checks received 403 (URL still useful for humans). */
  automatedFetchBlocked?: boolean
  note?: string
}

export const principlesDisclaimer =
  'This customized routine is not a clinically validated prescription. It does not diagnose, treat, or prevent injury. Ease out of sharp pain and seek qualified care for red-flag symptoms.'

export const evidencePrinciples: string[] = [
  'Warm tissues first with easy movement before longer static holds.',
  'Most adults do well with static holds around 15–30 seconds, repeated 2–4 times; longer holds can help when progressing end-range skills.',
  'For lasting flexibility, frequent practice (often daily short bouts) beats rare marathon sessions.',
  'Before skills, favor dynamic mobility; save deep static work for after warm movement or as a separate session.',
  'Comfortable tightness is a cue to stay; sharp joint pain, nerve-like tingling, or spreading symptoms are a cue to stop.',
  'Strength and control through range matter as much as passive depth for splits and pole shapes.',
]

export const principleReferences: PrincipleReference[] = [
  {
    id: 'pubmed-delphi-2025',
    label: 'Practical recommendations on stretching (Delphi consensus)',
    org: 'PubMed',
    url: 'https://pubmed.ncbi.nlm.nih.gov/40513717/',
    note: 'Expert consensus on definitions and dosing for acute vs chronic ROM goals.',
  },
  {
    id: 'pmc-delphi-2025',
    label: 'Full-text Delphi stretching consensus',
    org: 'PMC',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12305623/',
    note: 'Open full text of the 2025 international stretching consensus.',
  },
  {
    id: 'pmc-current-concepts',
    label: 'Current concepts in muscle stretching',
    org: 'PMC',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3273886/',
    note: 'Review summarizing ACSM-style hold durations and warm-up sequencing.',
  },
  {
    id: 'iadms-upper-body',
    label: 'Preparing dancers for upper-body demands',
    org: 'IADMS',
    url: 'https://bulletin.iadms.org/index.php/iadms/article/view/1281',
    note: 'Dance-medicine framing for wrist/shoulder prep alongside technique.',
  },
  {
    id: 'iadms-home',
    label: 'International Association for Dance Medicine & Science',
    org: 'IADMS',
    url: 'https://iadms.org/',
    automatedFetchBlocked: true,
    note: 'IADMS home returned 403 to automated checkers; open in a browser.',
  },
  {
    id: 'aossm',
    label: 'American Orthopaedic Society for Sports Medicine',
    org: 'AOSSM',
    url: 'https://www.sportsmed.org/',
    note: 'Sports-medicine org hub for athlete injury-prevention resources.',
  },
  {
    id: 'mayo-stretching',
    label: 'Stretching: Focus on flexibility',
    org: 'Mayo Clinic',
    url: 'https://www.mayoclinic.org/healthy-lifestyle/fitness/in-depth/stretching/art-20047931',
    automatedFetchBlocked: true,
    note: 'Mayo stretching overview returned 403 to automated checkers; open in a browser.',
  },
]

/** Convenience alias for UI modules that want a single export. */
export const principles = {
  disclaimer: principlesDisclaimer,
  bullets: evidencePrinciples,
  references: principleReferences,
}
