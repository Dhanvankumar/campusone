/** Universities / boards a college can be affiliated with. Shown on the home page and used by the admin "Colleges" page. */
export interface Affiliation {
  id: string
  name: string
  short: string
  kind: 'University' | 'Board'
  place: string
  /** Add a logo by dropping the image in /public and setting e.g. logo: '/my-logo.png' */
  logo?: string
}

export const AFFILIATIONS: Affiliation[] = [
  { id: 'bbabu', name: 'Babasaheb Bhimrao Ambedkar Bihar University', short: 'BBABU', kind: 'University', place: 'Muzaffarpur, Bihar', logo: '/university-logo.png' },
  { id: 'mmhap', name: 'MMHA&P University', short: 'MMHAP', kind: 'University', place: 'Patna, Bihar' },
  { id: 'jpu', name: 'Jay Prakash University', short: 'JPU', kind: 'University', place: 'Chapra, Bihar' },
  { id: 'bseb', name: 'Bihar School Examination Board', short: 'BSEB', kind: 'Board', place: 'Patna, Bihar' },
]

export const affiliationName = (id?: string) => AFFILIATIONS.find((a) => a.id === id)?.short
