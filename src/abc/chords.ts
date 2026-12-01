export type ChordOption = { readonly roman: string; readonly name: string }

const ROMAN_MAJOR = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'V7']
const ROMAN_MINOR = ['i', 'III', 'iv', 'v', 'VI', 'VII', 'V7']

const TABLE: Readonly<Record<string, readonly string[]>> = {
  C: ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'G7'],
  G: ['G', 'Am', 'Bm', 'C', 'D', 'Em', 'D7'],
  D: ['D', 'Em', 'F#m', 'G', 'A', 'Bm', 'A7'],
  F: ['F', 'Gm', 'Am', 'Bb', 'C', 'Dm', 'C7'],
  Bb: ['Bb', 'Cm', 'Dm', 'Eb', 'F', 'Gm', 'F7'],
  Am: ['Am', 'C', 'Dm', 'Em', 'F', 'G', 'E7'],
  Em: ['Em', 'G', 'Am', 'Bm', 'C', 'D', 'B7'],
  Dm: ['Dm', 'F', 'Gm', 'Am', 'Bb', 'C', 'A7'],
}

export function diatonicChords(key: string): ChordOption[] {
  const k = key.split(/\s/)[0]
  const known = k in TABLE
  const names = known ? TABLE[k] : TABLE.C
  const roman = known && k.endsWith('m') ? ROMAN_MINOR : ROMAN_MAJOR
  return names.map((name, i) => ({ roman: roman[i], name }))
}

export const chordToken = (name: string) => `"${name}"`
