import type { Score } from './model'

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B']

function toAbcPitch(pitch: string): string {
  const m = /^([A-G])(#|b)?(\d)$/.exec(pitch)
  if (!m) return 'z'
  const [, letter, acc, oct] = m
  const accidental = acc === '#' ? '^' : acc === 'b' ? '_' : ''
  const o = Number(oct)
  if (o >= 5) return accidental + letter.toLowerCase() + "'".repeat(o - 5)
  return accidental + letter + ','.repeat(Math.max(0, 4 - o))
}

export function scoreToAbc(score: Score): string {
  const body = score.notes.map((n) => toAbcPitch(n.pitch) + (n.beats === 1 ? '' : String(n.beats))).join(' ')
  return `X:1\nT:${score.title}\nM:${score.meter}\nL:1/4\nK:${score.key}\n${body} |]`
}

export const isValidPitch = (p: string) => LETTERS.includes(p[0] ?? '')
