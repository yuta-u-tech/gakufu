import { getHeader } from './header'
import { defaultCaret } from './notes'

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export function listVoices(abc: string): string[] {
  const ids = [...abc.matchAll(/^V:\s*(\S+)/gm)].map((m) => m[1])
  return [...new Set(ids)]
}

function barUnits(abc: string): string {
  const [a, b] = (getHeader(abc, 'M') || '4/4').split('/').map(Number)
  const [la, lb] = (getHeader(abc, 'L') || '1/8').split('/').map(Number)
  const units = a / b / (la / lb)
  return Number.isFinite(units) && units > 0 ? String(units) : '8'
}

/** 単旋律の楽譜に，小節数ぶんの全休符を入れた左手（ヘ音記号）パートを足す */
export function addLeftHand(abc: string): string {
  if (listVoices(abc).length > 1) return abc
  const k = abc.match(/^K:.*$/m)
  if (!k || k.index === undefined) return abc
  const headEnd = k.index + k[0].length
  const head = abc.slice(0, headEnd).replace(/^K:/m, '%%staves {1 2}\nK:')
  const body = abc.slice(headEnd).replace(/^\n/, '').trimEnd()
  const rest = `z${barUnits(abc)}|`
  // 旋律の改行位置に合わせて休符の行を作り，段（システム）がずれないようにする
  const musicLines = body.split('\n').filter((l) => l.trim() !== '' && !/^[A-Za-z]:|^%/.test(l))
  const bassLines = musicLines.map((l) => rest.repeat(Math.max(1, (l.replace(/\|\]/g, '|').match(/\|/g) ?? []).length)))
  const bass = (bassLines.length ? bassLines : [rest]).join('\n') + ']'
  return `${head}\nV:1 clef=treble\n${body}\nV:2 clef=bass\n${bass}`
}

/** 声部 id の最後のブロックの範囲（本文の開始と，末尾空白を除いた終端） */
export function voiceRange(abc: string, id: string): { start: number; end: number } | null {
  const re = new RegExp(`^V:\\s*${escapeRe(id)}(?:\\s.*)?$`, 'gm')
  const last = [...abc.matchAll(re)].at(-1)
  if (!last || last.index === undefined) return null
  const start = last.index + last[0].length
  const next = abc.slice(start).search(/^V:/m)
  const raw = abc.slice(start, next < 0 ? abc.length : start + next)
  return { start, end: start + raw.trimEnd().length }
}

export function voiceCaret(abc: string, id: string): number {
  const range = voiceRange(abc, id)
  if (!range) return defaultCaret(abc)
  // 歌詞行（w:）が後ろにあっても，音符は最後の終止線の手前に入れる
  const finalBar = abc.slice(range.start, range.end).lastIndexOf('|]')
  return finalBar >= 0 ? range.start + finalBar : range.end
}

function countBars(block: string): number {
  return block
    .split('\n')
    .filter((l) => l.trim() !== '' && !/^[A-Za-z]:|^%/.test(l))
    .reduce((n, l) => n + (l.replace(/\|\]/g, '|').match(/\|/g) ?? []).length, 0)
}

/** 旋律の小節が増えたら，2番目の声部（伴奏）の末尾に全休符を足して小節数をそろえる */
export function syncVoiceBars(abc: string): string {
  const [first, second] = listVoices(abc)
  if (!first || !second) return abc
  const r1 = voiceRange(abc, first)
  const r2 = voiceRange(abc, second)
  if (!r1 || !r2) return abc
  const missing = countBars(abc.slice(r1.start, r1.end)) - countBars(abc.slice(r2.start, r2.end))
  if (missing <= 0) return abc
  const pos = voiceCaret(abc, second)
  return abc.slice(0, pos) + `|z${barUnits(abc)}`.repeat(missing) + abc.slice(pos)
}

/** caret がどの声部の中にあるか（声部がなければ null） */
export function voiceAt(abc: string, caret: number): string | null {
  const before = [...abc.slice(0, caret).matchAll(/^V:\s*(\S+)/gm)].at(-1)
  return before ? before[1] : null
}
