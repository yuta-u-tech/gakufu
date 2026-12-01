import { listVoices } from './voices'

const SMALL_KANA = /[ぁぃぅぇぉゃゅょゎァィゥェォャュョヮ]/
const ONLY_KANA = /^[\p{Script=Hiragana}\p{Script=Katakana}ー]+$/u

/** 空白なしの日本語は1拍ずつ（拗音は前の文字とまとめて）に区切る．空白入りはそのまま使う */
export function splitKana(text: string): string {
  const t = text.trim()
  if (!t) return ''
  if (/\s/.test(t)) return t.replace(/\s+/g, ' ')
  const morae = [...t].reduce<string[]>(
    (acc, ch) => (acc.length && SMALL_KANA.test(ch) ? [...acc.slice(0, -1), acc[acc.length - 1] + ch] : [...acc, ch]),
    [],
  )
  return morae.join(' ')
}

function countNotes(line: string): number {
  const music = line.replace(/"[^"]*"/g, '').replace(/![^!]*!/g, '')
  return (music.match(/[A-Ga-g]/g) ?? []).length
}

const isMusicLine = (line: string) => line.trim() !== '' && !/^[A-Za-z]:|^%/.test(line)

export function getLyrics(abc: string): string {
  const tokens = [...abc.matchAll(/^w:(.*)$/gm)].flatMap((m) => m[1].trim().split(/\s+/)).filter(Boolean)
  return tokens.every((t) => ONLY_KANA.test(t)) ? tokens.join('') : tokens.join(' ')
}

/** 歌詞を最初の声部の各行に，その行の音符数ずつ割り振る（abcjs の w: は直前の1行にだけ付くため） */
export function setLyrics(abc: string, text: string): string {
  const syllables = splitKana(text).split(' ').filter(Boolean)
  const lines = abc.replace(/^w:.*\n?/gm, '').replace(/\n+$/, '').split('\n')
  const kIdx = lines.findIndex((l) => /^K:/.test(l))
  if (kIdx < 0) return lines.join('\n')
  const voices = listVoices(abc)
  const out: string[] = []
  let inMelody = voices.length < 2
  let used = 0
  lines.forEach((line, idx) => {
    out.push(line)
    if (idx <= kIdx) return
    const v = line.match(/^V:\s*(\S+)/)
    if (v) {
      inMelody = v[1] === voices[0]
      return
    }
    if (!inMelody || !isMusicLine(line) || used >= syllables.length) return
    const n = countNotes(line)
    if (n === 0) return
    out.push('w:' + syllables.slice(used, used + n).join(' '))
    used += n
  })
  return out.join('\n')
}
