import type abcjs from 'abcjs'

/** 描画された楽譜の音符・休符と，ABC文字列上の位置・SVG要素の対応 */
export type NoteSpan = {
  readonly start: number
  readonly end: number
  readonly rest: boolean
  readonly elems: readonly SVGElement[]
}

type Item = { el_type?: string; startChar?: number; endChar?: number; rest?: unknown; abselem?: { elemset?: SVGElement[] } }

export function noteSpans(tune: abcjs.TuneObject | null): NoteSpan[] {
  if (!tune) return []
  const spans: NoteSpan[] = []
  for (const line of tune.lines) {
    for (const staff of line.staff ?? []) {
      for (const voice of (staff.voices ?? []) as Item[][]) {
        for (const el of voice) {
          if (el.el_type !== 'note' || typeof el.startChar !== 'number' || typeof el.endChar !== 'number') continue
          spans.push({ start: el.startChar, end: el.endChar, rest: Boolean(el.rest), elems: el.abselem?.elemset ?? [] })
        }
      }
    }
  }
  return spans.sort((a, b) => a.start - b.start)
}

export const spansWithin = (spans: readonly NoteSpan[], range: { start: number; end: number }) =>
  spans.filter((s) => s.start >= range.start && s.end <= range.end)
