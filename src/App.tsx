import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type abcjs from 'abcjs'
import { getHeader, setHeader } from './abc/header'
import { abcPitch, defaultCaret, deleteBefore, midiToStep, noteLength, NOTE_NAMES, stepToMidi, type Accidental, type Duration } from './abc/notes'
import { chordToken, diatonicChords } from './abc/chords'
import { addLeftHand, listVoices, voiceAt, voiceCaret } from './abc/voices'
import { getLyrics, setLyrics } from './abc/lyrics'
import { useDocument } from './hooks/useDocument'
import { previewNote, usePlayer } from './hooks/usePlayer'
import { useMidiInput } from './hooks/useMidiInput'
import { useShortcuts } from './hooks/useShortcuts'
import { exportAbc, exportMidi, exportSvg } from './export'
import { Header } from './components/Header'
import { MetaBar } from './components/MetaBar'
import { Sheet } from './components/Sheet'
import { InputDock } from './components/InputDock'
import { SourceEditor } from './components/SourceEditor'

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const stripTags = (s: string) => s.replace(/<[^>]+>/g, '')

export default function App() {
  const doc = useDocument()
  const { abc, commit } = doc
  const [tune, setTune] = useState<abcjs.TuneObject | null>(null)
  const [transpose, setTranspose] = useState(0)
  const [zoom, setZoom] = useState(1)
  const [duration, setDuration] = useState<Duration>('2')
  const [dotted, setDotted] = useState(false)
  const [octave, setOctave] = useState(0)
  const [program, setProgram] = useState(0)
  const [loop, setLoop] = useState(false)
  const [toast, setToast] = useState('')
  const [activeVoice, setActiveVoice] = useState<string | null>(null)

  const sheetRef = useRef<HTMLDivElement | null>(null)
  const textRef = useRef<HTMLTextAreaElement | null>(null)
  const detailsRef = useRef<HTMLDetailsElement | null>(null)
  const caret = useRef(defaultCaret(abc))
  const abcRef = useRef(abc)
  useEffect(() => {
    abcRef.current = abc
  }, [abc])

  const notify = useCallback((msg: string) => setToast(msg), [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 2200)
    return () => clearTimeout(t)
  }, [toast])

  const moveCaret = useCallback((pos: number, text: string = abcRef.current) => {
    caret.current = clamp(pos, 0, text.length)
    setActiveVoice(voiceAt(text, caret.current))
  }, [])

  // 操作による変更のあと，閉じているテキスト欄のカーソルも合わせておく
  useEffect(() => {
    const ta = textRef.current
    if (ta && document.activeElement !== ta) ta.setSelectionRange(caret.current, caret.current)
  }, [abc])

  const apply = useCallback((next: string, pos: number) => {
    commit(next)
    abcRef.current = next
    moveCaret(pos, next)
  }, [commit, moveCaret])

  const insert = useCallback((token: string) => {
    const text = abcRef.current
    const pos = clamp(caret.current, 0, text.length)
    apply(text.slice(0, pos) + token + text.slice(pos), pos + token.length)
  }, [apply])

  const len = noteLength(duration, dotted)
  const insertNote = useCallback((step: number, acc: Accidental) => {
    insert(abcPitch(step, acc) + len)
    previewNote(stepToMidi(step, acc), program)
  }, [insert, len, program])

  const deleteBack = useCallback(() => {
    const r = deleteBefore(abcRef.current, caret.current)
    apply(r.text, r.pos)
  }, [apply])

  const player = usePlayer(tune, sheetRef, program, loop)
  const togglePlay = useCallback(() => {
    player.toggle().catch((e: unknown) => notify(`再生できませんでした：${e instanceof Error ? e.message : String(e)}`))
  }, [player, notify])

  const midi = useMidiInput(useCallback((note: number) => {
    const { step, acc } = midiToStep(note)
    insert(abcPitch(step, acc) + noteLength(duration, dotted))
  }, [insert, duration, dotted]))

  const changeOctave = useCallback((d: 1 | -1) => setOctave((o) => clamp(o + d, -2, 1)), [])

  useShortcuts(useMemo(() => ({
    note: (letter: string, sharp: boolean) => insertNote(octave * 7 + NOTE_NAMES.indexOf(letter as typeof NOTE_NAMES[number]), sharp ? '^' : ''),
    duration: setDuration,
    toggleDot: () => setDotted((d) => !d),
    rest: () => insert('z' + len),
    bar: () => insert('|'),
    deleteBack,
    play: togglePlay,
    octave: changeOctave,
    undo: doc.undo,
  }), [insertNote, octave, insert, len, deleteBack, togglePlay, changeOctave, doc.undo]))

  const deleteDoc = () => {
    const title = getHeader(abc, 'T') || '無題'
    if (!window.confirm(`「${title}」を削除します．元に戻せません．`)) return
    doc.remove(doc.currentId)
    notify(`「${title}」を削除しました`)
  }

  const onExport = (kind: 'midi' | 'svg' | 'abc' | 'print') => {
    const title = getHeader(abc, 'T')
    try {
      if (kind === 'print') return window.print()
      if (kind === 'abc') return exportAbc(abc, title)
      if (!tune || !sheetRef.current) throw new Error('楽譜がまだ表示されていません')
      if (kind === 'midi') exportMidi(tune, title)
      else exportSvg(sheetRef.current, title)
    } catch (e) {
      notify(`書き出せませんでした：${e instanceof Error ? e.message : String(e)}`)
    }
  }

  const voices = useMemo(() => listVoices(abc), [abc])
  const chords = useMemo(() => diatonicChords(getHeader(abc, 'K') || 'C'), [abc])
  const warnings = (tune as { warnings?: string[] } | null)?.warnings ?? []
  const warning = warnings.length ? `記法エラー：${stripTags(warnings[0])}` : doc.saveFailed ? 'ブラウザに保存できません（容量不足またはプライベートモード）' : ''

  // 開いた楽譜が変わったら，caret を末尾に合わせ直す（初回のみ abc から計算済み）
  const lastId = useRef(doc.currentId)
  useEffect(() => {
    if (lastId.current === doc.currentId) return
    lastId.current = doc.currentId
    moveCaret(defaultCaret(abcRef.current))
  }, [doc.currentId, moveCaret])

  return (
    <div className="wrap">
      <Header library={doc.library} currentId={doc.currentId} canUndo={doc.canUndo} playing={player.playing}
        loop={loop} program={program} onUndo={doc.undo} onOpen={doc.open} onCreate={doc.create} onDelete={deleteDoc}
        onExport={onExport} onProgram={setProgram} onLoop={() => setLoop((l) => !l)} onPlay={togglePlay} />
      <MetaBar abc={abc} transpose={transpose} zoom={zoom} warning={warning}
        onHeader={(k, v) => commit(setHeader(abc, k, v))}
        onTranspose={(d) => setTranspose((t) => clamp(t + d, -12, 12))}
        onZoom={(d) => setZoom((z) => clamp(Math.round((z + d) * 10) / 10, 0.6, 1.6))} />
      <Sheet abc={abc} transpose={transpose} zoom={zoom} sheetRef={sheetRef} onRender={setTune}
        onPick={(start, end) => {
          moveCaret(end)
          const ta = textRef.current
          if (detailsRef.current?.open && ta) {
            ta.focus()
            ta.setSelectionRange(start, end)
          }
        }} />
      <InputDock duration={duration} dotted={dotted} octave={octave} chords={chords} voices={voices}
        activeVoice={activeVoice} lyrics={getLyrics(abc)} midiStatus={midi.status}
        onDuration={setDuration} onDot={() => setDotted((d) => !d)} onOctave={changeOctave} onNote={insertNote}
        onInsert={(t) => insert(t === 'rest' ? 'z' + len : '|')} onDelete={deleteBack}
        onChord={(name) => insert(chordToken(name))}
        onVoice={(id) => moveCaret(voiceCaret(abc, id))}
        onAddLeftHand={() => {
          const next = addLeftHand(abc)
          apply(next, voiceCaret(next, '2'))
          notify('左手のパートを追加しました．鍵盤で入力すると左手に入ります')
        }}
        onLyrics={(text) => {
          const next = setLyrics(abc, text)
          apply(next, Math.min(caret.current, next.length))
        }}
        onMidi={() => void midi.connect()} />
      <SourceEditor abc={abc} textRef={textRef} detailsRef={detailsRef}
        onChange={(text) => {
          commit(text, 'text')
          abcRef.current = text
        }}
        onCaret={(pos) => moveCaret(pos)} />
      <div className="ad" aria-label="広告">ADVERTISEMENT</div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}
