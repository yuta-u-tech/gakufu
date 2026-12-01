import { getHeader } from '../abc/header'

const KEYS = [
  ['C', 'ハ長調'], ['G', 'ト長調'], ['D', 'ニ長調'], ['F', 'ヘ長調'], ['Bb', '変ロ長調'],
  ['Am', 'イ短調'], ['Em', 'ホ短調'], ['Dm', 'ニ短調'],
] as const
const METERS = ['4/4', '3/4', '2/4', '6/8'] as const

type Props = {
  readonly abc: string
  readonly transpose: number
  readonly zoom: number
  readonly warning: string
  readonly onHeader: (key: string, value: string) => void
  readonly onTranspose: (delta: number) => void
  readonly onZoom: (delta: number) => void
}

const sign = (n: number) => (n > 0 ? `+${n}` : String(n))

export function MetaBar({ abc, transpose, zoom, warning, onHeader, onTranspose, onZoom }: Props) {
  const title = getHeader(abc, 'T')
  const composer = getHeader(abc, 'C')
  const tempo = getHeader(abc, 'Q').split('=')[1] ?? '100'
  const key = getHeader(abc, 'K') || 'C'
  return (
    <section className="meta">
      <input key={`t:${title}`} className="title" defaultValue={title} placeholder="無題" aria-label="タイトル"
        onBlur={(e) => onHeader('T', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      <input key={`c:${composer}`} className="comp" defaultValue={composer} placeholder="作曲者" aria-label="作曲者"
        onBlur={(e) => onHeader('C', e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      <div className="props">
        <label>調
          <select value={KEYS.some(([k]) => k === key) ? key : 'C'} onChange={(e) => onHeader('K', e.target.value)}>
            {KEYS.map(([k, name]) => <option key={k} value={k}>{name}</option>)}
          </select>
        </label>
        <label>拍子
          <select value={getHeader(abc, 'M') || '4/4'} onChange={(e) => onHeader('M', e.target.value)}>
            {METERS.map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
        <label>♩ =
          <input key={`q:${tempo}`} type="number" min={30} max={240} defaultValue={tempo}
            onBlur={(e) => {
              const v = Math.round(Number(e.target.value))
              if (v >= 30 && v <= 240) onHeader('Q', `1/4=${v}`)
            }} />
        </label>
        <span className="step">移調
          <button onClick={() => onTranspose(-1)} aria-label="半音下げる">−</button>
          <output>{sign(transpose)}</output>
          <button onClick={() => onTranspose(1)} aria-label="半音上げる">+</button>
        </span>
        <span className="step">表示
          <button onClick={() => onZoom(-0.1)} aria-label="縮小">−</button>
          <output>{Math.round(zoom * 100)}%</output>
          <button onClick={() => onZoom(0.1)} aria-label="拡大">+</button>
        </span>
        {warning && <span className="warn" role="status">{warning}</span>}
      </div>
    </section>
  )
}
