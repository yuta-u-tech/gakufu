// 楽譜上で選んだ1つの音符（ABCトークン）を書き換える純粋関数
import { abcPitch, NOTE_NAMES, stepToMidi } from './notes'

export type NoteParts = {
  readonly prefix: string // コード記号・装飾
  readonly acc: string
  readonly name: string
  readonly oct: string
  readonly len: string
  readonly tie: string
  readonly suffix: string
}

export type NoteEdit =
  | { readonly kind: 'step'; readonly delta: number }
  | { readonly kind: 'length'; readonly len: string }
  | { readonly kind: 'dot' }
  | { readonly kind: 'accidental'; readonly acc: '^' | '_' | '=' }
  | { readonly kind: 'tie' }

const NOTE_RE = /^((?:"[^"]*"|![^!]*!|[.~HLMOPSTuv])*)(\^\^|\^|__|_|=)?([A-Ga-gz])([,']*)([\d/]*)(-?)(\s*)$/

export function parseNote(token: string): NoteParts | null {
  const m = token.match(NOTE_RE)
  if (!m) return null
  const [, prefix, acc = '', name, oct, len, tie, suffix] = m
  return { prefix, acc, name, oct, len, tie, suffix }
}

const join = (p: NoteParts) => p.prefix + p.acc + p.name + p.oct + p.len + p.tie + p.suffix

export function lenToUnits(len: string): number {
  if (len === '') return 1
  const [num, den] = len.split('/')
  const n = num === '' ? 1 : Number(num)
  if (!len.includes('/')) return n
  const d = den === '' ? 2 : Number(den)
  return n / d
}

export function unitsToLen(units: number): string {
  if (Number.isInteger(units)) return units === 1 ? '' : String(units)
  const q = [2, 4, 8, 16].find((d) => Number.isInteger(units * d)) ?? 16
  return `${Math.round(units * q)}/${q}`
}

const PLAIN = [0.25, 0.5, 1, 2, 4, 8]

function toggleDot(len: string): string {
  const u = lenToUnits(len)
  if (PLAIN.includes(u)) return unitsToLen(u * 1.5)
  if (PLAIN.includes(u / 1.5)) return unitsToLen(u / 1.5)
  return len
}

function stepOf(p: NoteParts): number {
  const upper = p.name.toUpperCase() as (typeof NOTE_NAMES)[number]
  const octave = (p.name === upper ? 0 : 1) + [...p.oct].reduce((o, c) => o + (c === "'" ? 1 : -1), 0)
  return NOTE_NAMES.indexOf(upper) + 7 * octave
}

export function noteMidi(token: string): number | null {
  const p = parseNote(token)
  if (!p || p.name === 'z') return null
  const acc = p.acc.startsWith('^') ? '^' : p.acc.startsWith('_') ? '_' : ''
  return stepToMidi(stepOf(p), acc)
}

function moveStep(p: NoteParts, delta: number): NoteParts {
  if (p.name === 'z') return p
  const pitch = abcPitch(stepOf(p) + delta)
  const m = pitch.match(/^([A-Ga-g])([,']*)$/)
  return m ? { ...p, name: m[1], oct: m[2] } : p
}

/**
 * 休符を音で置き換える．音のほうが短ければ残りを休符で埋め，その休符の位置（置換後の文字列内）を返す．
 * 例：全休符 z8 に2分音符 C,4 を入れると C,4z4 になり，次は z4 を選べる
 */
export function fillRest(rest: string, note: string): { text: string; remainder: { start: number; end: number } | null } {
  const r = parseNote(rest)
  const n = parseNote(note)
  const trailing = r?.suffix ?? ''
  if (!r || !n || r.name !== 'z') return { text: note + trailing, remainder: null }
  const left = lenToUnits(r.len) - lenToUnits(n.len)
  if (left <= 0) return { text: note + trailing, remainder: null }
  const filler = 'z' + unitsToLen(left)
  return { text: note + filler + trailing, remainder: { start: note.length, end: note.length + filler.length } }
}

export function editNote(token: string, edit: NoteEdit): string | null {
  const p = parseNote(token)
  if (!p) return null
  switch (edit.kind) {
    case 'step':
      return join(moveStep(p, edit.delta))
    case 'length':
      return join({ ...p, len: edit.len })
    case 'dot':
      return join({ ...p, len: toggleDot(p.len) })
    case 'accidental':
      return p.name === 'z' ? token : join({ ...p, acc: p.acc === edit.acc ? '' : edit.acc })
    case 'tie':
      return p.name === 'z' ? token : join({ ...p, tie: p.tie ? '' : '-' })
  }
}
