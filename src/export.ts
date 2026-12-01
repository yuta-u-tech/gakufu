import abcjs from 'abcjs'

function save(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export const safeName = (title: string) => (title.trim() || 'score').replace(/[\\/:*?"<>|]/g, '_')

export function exportMidi(tune: abcjs.TuneObject, title: string): void {
  const out = abcjs.synth.getMidiFile(tune, { midiOutputType: 'binary' }) as unknown
  const bytes = Array.isArray(out) ? out[0] : out
  if (!(bytes instanceof Uint8Array)) throw new Error('MIDIデータを作れませんでした')
  save(new Blob([bytes as BlobPart], { type: 'audio/midi' }), `${safeName(title)}.mid`)
}

export function exportSvg(sheet: HTMLElement, title: string): void {
  const svg = sheet.querySelector('svg')
  if (!svg) throw new Error('書き出せる楽譜がありません')
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.querySelectorAll('.now').forEach((n) => n.classList.remove('now'))
  save(new Blob([clone.outerHTML], { type: 'image/svg+xml' }), `${safeName(title)}.svg`)
}

export function exportAbc(abc: string, title: string): void {
  save(new Blob([abc], { type: 'text/plain;charset=utf-8' }), `${safeName(title)}.abc`)
}
