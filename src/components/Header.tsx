import type { Doc } from '../storage/library'
import { getHeader } from '../abc/header'
import { TEMPLATES } from '../abc/templates'
import { Menu } from './Menu'

export const INSTRUMENTS = [
  { program: 0, name: 'ピアノ' },
  { program: 40, name: 'バイオリン' },
  { program: 73, name: 'フルート' },
  { program: 24, name: 'ギター' },
  { program: 52, name: '合唱' },
] as const

type Props = {
  readonly library: readonly Doc[]
  readonly currentId: string
  readonly canUndo: boolean
  readonly playing: boolean
  readonly loop: boolean
  readonly program: number
  readonly onUndo: () => void
  readonly onOpen: (id: string) => void
  readonly onCreate: (abc?: string) => void
  readonly onDelete: () => void
  readonly onExport: (kind: 'midi' | 'svg' | 'abc' | 'print') => void
  readonly onProgram: (p: number) => void
  readonly onLoop: () => void
  readonly onPlay: () => void
}

const dateFmt = new Intl.DateTimeFormat('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })

export function Header(p: Props) {
  return (
    <header className="top">
      <div className="mark"><i aria-hidden="true" />楽譜メーカー</div>
      <button className="ghost" onClick={p.onUndo} disabled={!p.canUndo} title="元に戻す (⌘Z)">元に戻す</button>
      <Menu label="楽譜">
        <button onClick={() => p.onCreate()}>＋ 新しい楽譜</button>
        <hr />
        {p.library.map((d) => (
          <button key={d.id} onClick={() => p.onOpen(d.id)} aria-current={d.id === p.currentId}>
            <span>{getHeader(d.abc, 'T') || '無題'}</span>
            <time>{dateFmt.format(d.updatedAt)}</time>
          </button>
        ))}
        <hr />
        <button className="danger" onClick={p.onDelete}>この楽譜を削除</button>
      </Menu>
      <Menu label="サンプル">
        {TEMPLATES.map((t) => (
          <button key={t.name} onClick={() => p.onCreate(t.abc)}>{t.name}</button>
        ))}
      </Menu>
      <Menu label="書き出し">
        <button onClick={() => p.onExport('print')}>PDF / 印刷</button>
        <button onClick={() => p.onExport('midi')}>MIDI</button>
        <button onClick={() => p.onExport('svg')}>SVG（画像）</button>
        <button onClick={() => p.onExport('abc')}>ABCファイル</button>
      </Menu>
      <select className="ghost" value={p.program} onChange={(e) => p.onProgram(Number(e.target.value))} aria-label="楽器">
        {INSTRUMENTS.map((i) => <option key={i.program} value={i.program}>{i.name}</option>)}
      </select>
      <button className="ghost icon" aria-pressed={p.loop} onClick={p.onLoop} title="くり返し再生">↻</button>
      <button className="play" onClick={p.onPlay} aria-label={p.playing ? '停止' : '再生'} title="再生 / 停止 (Space)">
        <svg viewBox="0 0 12 12" aria-hidden="true">
          {p.playing ? <rect x="2" y="2" width="8" height="8" /> : <path d="M2 1l9 5-9 5z" />}
        </svg>
      </button>
    </header>
  )
}
