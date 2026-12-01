import type { Accidental, Duration } from '../abc/notes'
import type { ChordOption } from '../abc/chords'
import type { MidiStatus } from '../hooks/useMidiInput'
import { Piano } from './Piano'

const DURATIONS: ReadonlyArray<readonly [Duration, string, string]> = [
  ['8', '𝅝', '全音符 (5)'], ['4', '𝅗𝅥', '2分音符 (4)'], ['2', '♩', '4分音符 (3)'], ['1', '♪', '8分音符 (2)'], ['1/2', '𝅘𝅥𝅯', '16分音符 (1)'],
]
const MIDI_LABEL: Record<MidiStatus, string> = {
  idle: 'MIDI鍵盤をつなぐ', connected: 'MIDI鍵盤 接続中', 'no-device': 'MIDI鍵盤が見つかりません',
  unsupported: 'このブラウザはMIDI非対応', denied: 'MIDIの使用が許可されていません',
}

type Props = {
  readonly duration: Duration
  readonly dotted: boolean
  readonly octave: number
  readonly chords: readonly ChordOption[]
  readonly voices: readonly string[]
  readonly activeVoice: string | null
  readonly lyrics: string
  readonly midiStatus: MidiStatus
  readonly selectedText: string
  readonly onAccidental: (acc: '^' | '_' | '=') => void
  readonly onTie: () => void
  readonly onTriplet: () => void
  readonly onDeselect: () => void
  readonly onDuration: (d: Duration) => void
  readonly onDot: () => void
  readonly onOctave: (delta: 1 | -1) => void
  readonly onNote: (step: number, acc: Accidental) => void
  readonly onInsert: (token: 'rest' | 'bar') => void
  readonly onDelete: () => void
  readonly onChord: (name: string) => void
  readonly onVoice: (id: string) => void
  readonly onAddLeftHand: () => void
  readonly onLyrics: (text: string) => void
  readonly onMidi: () => void
}

export function InputDock(p: Props) {
  return (
    <section className="dock" aria-label="音の入力">
      <div className="dock-row">
        <div className="seg" role="group" aria-label="音の長さ">
          {DURATIONS.map(([d, glyph, label]) => (
            <button key={d} aria-pressed={p.duration === d} title={label} aria-label={label} onClick={() => p.onDuration(d)}>{glyph}</button>
          ))}
        </div>
        <div className="seg">
          <button className="t" aria-pressed={!p.selectedText && p.dotted} onClick={p.onDot} title="付点 (.)">付点</button>
          <button className="t" onClick={p.onTriplet} title="3連符（次の3音）">3連</button>
        </div>
        <div className="seg" role="group" aria-label="選んだ音符の変更">
          <button onClick={() => p.onAccidental('^')} disabled={!p.selectedText} title="シャープ (+)" aria-label="シャープ">♯</button>
          <button onClick={() => p.onAccidental('_')} disabled={!p.selectedText} title="フラット (−)" aria-label="フラット">♭</button>
          <button onClick={() => p.onAccidental('=')} disabled={!p.selectedText} title="ナチュラル (=)" aria-label="ナチュラル">♮</button>
          <button className="t" onClick={p.onTie} disabled={!p.selectedText} title="次の音とタイでつなぐ (T)">タイ</button>
        </div>
        <div className="step" title="オクターブ (↑↓)">
          <button onClick={() => p.onOctave(-1)} aria-label="オクターブ下げる">−</button>
          <output>C{4 + p.octave}</output>
          <button onClick={() => p.onOctave(1)} aria-label="オクターブ上げる">+</button>
        </div>
        <Piano baseStep={p.octave * 7} onKey={p.onNote} />
        <div className="seg">
          <button className="t" onClick={() => p.onInsert('rest')} title="休符 (R)">休符</button>
          <button className="t" onClick={() => p.onInsert('bar')} title="小節線 (M)">小節線</button>
          <button onClick={p.onDelete} title="1つ削除 (Backspace)" aria-label="1つ削除">⌫</button>
        </div>
      </div>

      <div className="dock-row">
        <span className="label">コード</span>
        <div className="chips">
          {p.chords.map((c) => (
            <button key={c.roman} className="chip" onClick={() => p.onChord(c.name)} title={`次の音に ${c.name} を付ける`}>
              <small>{c.roman}</small>{c.name}
            </button>
          ))}
        </div>
        <span className="label">パート</span>
        <div className="chips">
          {p.voices.length > 1 ? (
            p.voices.map((v, i) => (
              <button key={v} className="chip" aria-pressed={p.activeVoice === v} onClick={() => p.onVoice(v)}>
                {i === 0 ? '右手 / 旋律' : i === 1 ? '左手 / 伴奏' : `パート${v}`}
              </button>
            ))
          ) : (
            <button className="chip" onClick={p.onAddLeftHand}>＋ 左手（伴奏）を追加</button>
          )}
        </div>
        <button className="ghost small" onClick={p.onMidi} disabled={p.midiStatus === 'connected'}>{MIDI_LABEL[p.midiStatus]}</button>
      </div>

      <label className="lyrics">
        <span className="label">歌詞</span>
        <input key={p.lyrics} defaultValue={p.lyrics} placeholder="きらきらひかる（かなは1文字ずつ音符に付きます）"
          onBlur={(e) => p.onLyrics(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </label>

      {p.selectedText ? (
        <p className="hint selected">
          <span className="token">{p.selectedText.length > 24 ? p.selectedText.slice(0, 24) + '…' : p.selectedText}</span>
          を選択中：↑↓ 高さ（Shift でオクターブ）／ ←→ 隣へ（Shift で範囲）／ 1–5 長さ ／ . 付点 ／ + − = ♯♭♮ ／ T タイ ／ ⌫ 削除 ／ ⌘C ⌘X ⌘V
          <button className="ghost small" onClick={p.onDeselect}>選択を解除 (Esc)</button>
        </p>
      ) : (
        <p className="hint">キーボード：A–G 音（Shift で♯）／ 1–5 長さ ／ . 付点 ／ ↑↓ オクターブ ／ R 休符 ／ M 小節線 ／ Space 再生 ／ 楽譜の音符をクリックで選択・編集</p>
      )}
    </section>
  )
}
