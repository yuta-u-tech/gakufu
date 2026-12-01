// 音の入力に関する純粋関数．単位音価は L:1/8 を前提にする．
export type Duration = '8' | '4' | '2' | '1' | '1/2'
export type Accidental = '' | '^' | '_'

export const NOTE_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const
const SEMITONES = [0, 2, 4, 5, 7, 9, 11]
const DOTTED: Record<Duration, string> = { '8': '12', '4': '6', '2': '3', '1': '3/2', '1/2': '3/4' }
const mod7 = (n: number) => ((n % 7) + 7) % 7

/** step: C4 を 0 とする全音階上の位置 */
export function abcPitch(step: number, acc: Accidental = ''): string {
  const octave = Math.floor(step / 7)
  const name = NOTE_NAMES[mod7(step)]
  if (octave <= 0) return acc + name + ','.repeat(-octave)
  return acc + name.toLowerCase() + "'".repeat(octave - 1)
}

export function noteLength(d: Duration, dotted: boolean): string {
  if (dotted) return DOTTED[d]
  return d === '1' ? '' : d
}

export function stepToMidi(step: number, acc: Accidental = ''): number {
  const shift = acc === '^' ? 1 : acc === '_' ? -1 : 0
  return 60 + 12 * Math.floor(step / 7) + SEMITONES[mod7(step)] + shift
}

const PC_TO_STEP: ReadonlyArray<readonly [number, Accidental]> = [
  [0, ''], [0, '^'], [1, ''], [2, '_'], [2, ''], [3, ''],
  [3, '^'], [4, ''], [4, '^'], [5, ''], [6, '_'], [6, ''],
]

export function midiToStep(midi: number): { step: number; acc: Accidental } {
  const [step, acc] = PC_TO_STEP[((midi % 12) + 12) % 12]
  return { step: step + 7 * (Math.floor(midi / 12) - 5), acc }
}

const LAST_TOKEN = /(?:"[^"]*")?[\^_=]*[A-Ga-gz][,']*[\d/]*\s*$|\|\]?\s*$|[\s\S]$/

export function deleteBefore(text: string, pos: number): { text: string; pos: number } {
  if (pos <= 0) return { text, pos }
  const m = text.slice(0, pos).match(LAST_TOKEN)
  const n = m ? m[0].length : 1
  return { text: text.slice(0, pos - n) + text.slice(pos), pos: pos - n }
}

export function defaultCaret(text: string): number {
  const i = text.lastIndexOf('|]')
  return i >= 0 ? i : text.length
}
