import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type abcjs from 'abcjs'
import { getHeader, setHeader } from './abc/header'
import { abcPitch, defaultCaret, deleteBefore, midiToStep, noteLength, NOTE_NAMES, stepToMidi, type Accidental, type Duration } from './abc/notes'
import { chordToken, diatonicChords } from './abc/chords'
import { addLeftHand, listVoices, syncVoiceBars, voiceAt, voiceCaret, voiceRange } from './abc/voices'
import { getLyrics, setLyrics } from './abc/lyrics'
import { useDocument } from './hooks/useDocument'
import { previewNote, usePlayer } from './hooks/usePlayer'
import { useMidiInput } from './hooks/useMidiInput'
import { useShortcuts } from './hooks/useShortcuts'
import { useSelection } from './hooks/useSelection'
import { exportAbc, exportMidi, exportSvg } from './export'
import { Header } from './components/Header'
import { MetaBar } from './components/MetaBar'
import { Sheet } from './components/Sheet'
import { InputDock } from './components/InputDock'
import { SourceEditor } from './components/SourceEditor'

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const stripTags = (s: string) => s.replace(/<[^>]+>/g, '')
const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e))

export default function App() {
  const doc = useDocument()
  const { abc, commit } = doc
  const [rendered, setRendered] = useState<{ tune: abcjs.TuneObject | null; abc: string }>({ tune: null, abc: '' })
  const tune = rendered.tune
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
    const t = setTimeout(() => setToast(''), 2400)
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

  /** 操作による変更．伴奏パートの小節数も旋律に合わせる */
  const apply = useCallback((next: string, pos: number) => {
    const synced = syncVoiceBars(next)
    commit(synced)
    abcRef.current = synced
    moveCaret(pos, synced)
  }, [commit, moveCaret])

  const sel = useSelection({ tune, renderedAbc: rendered.abc, abcRef, caretRef: caret, sheetRef, program, apply, moveCaret, notify })

  const insert = useCallback((token: string) => {
    const text = abcRef.current
    const pos = clamp(caret.current, 0, text.length)
    apply(text.slice(0, pos) + token + text.slice(pos), pos + token.length)
  }, [apply])

  const len = noteLength(duration, dotted)

  /** 音を入れる．休符を選んでいればそれを置き換え，それ以外は選択の後ろ（またはカーソル位置）に足す */
  const enterToken = useCallback((token: string) => {
    if (sel.replaceRest(token)) return
    sel.select(null)
    insert(token)
  }, [sel, insert])

  const insertNote = useCallback((step: number, acc: Accidental) => {
    enterToken(abcPitch(step, acc) + len)
    previewNote(stepToMidi(step, acc), program)
  }, [enterToken, len, program])

  const deleteBack = useCallback(() => {
    if (sel.removeSelection()) return
    const r = deleteBefore(abcRef.current, caret.current)
    apply(r.text, r.pos)
  }, [sel, apply])

  const chooseDuration = useCallback((d: Duration) => {
    setDuration(d)
    if (sel.selection) sel.edit({ kind: 'length', len: noteLength(d, false) })
  }, [sel])

  const toggleDot = useCallback(() => {
    if (sel.selection) sel.edit({ kind: 'dot' })
    else setDotted((v) => !v)
  }, [sel])

  const player = usePlayer(tune, sheetRef, program, loop)
  const togglePlay = useCallback(() => {
    player.toggle().catch((e: unknown) => notify(`再生できませんでした：${errorText(e)}`))
  }, [player, notify])

  const midi = useMidiInput(useCallback((note: number) => {
    const { step, acc } = midiToStep(note)
    enterToken(abcPitch(step, acc) + noteLength(duration, dotted))
  }, [enterToken, duration, dotted]))

  const changeOctave = useCallback((d: 1 | -1) => setOctave((o) => clamp(o + d, -2, 1)), [])

  const needSelection = useCallback(() => notify('先に楽譜の音符をクリックして選んでください'), [notify])

  useShortcuts(useMemo(() => ({
    note: (letter: string, sharp: boolean) =>
      insertNote(octave * 7 + NOTE_NAMES.indexOf(letter as (typeof NOTE_NAMES)[number]), sharp ? '^' : ''),
    duration: chooseDuration,
    toggleDot,
    rest: () => enterToken('z' + len),
    bar: () => enterToken('|'),
    deleteBack,
    play: togglePlay,
    vertical: (delta: 1 | -1, big: boolean) => {
      if (sel.selection) sel.edit({ kind: 'step', delta: big ? delta * 7 : delta })
      else changeOctave(delta)
    },
    horizontal: sel.move,
    accidental: (acc: '^' | '_' | '=') => (sel.selection ? sel.edit({ kind: 'accidental', acc }) : needSelection()),
    tie: () => (sel.selection ? sel.edit({ kind: 'tie' }) : needSelection()),
    escape: () => sel.select(null),
    copy: () => (sel.copy() ? undefined : needSelection()),
    cut: () => (sel.cut() ? undefined : needSelection()),
    paste: () => void sel.paste(),
    undo: () => {
      sel.select(null)
      doc.undo()
    },
  }), [insertNote, octave, chooseDuration, toggleDot, enterToken, len, deleteBack, togglePlay, sel, changeOctave, needSelection, doc]))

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
      notify(`書き出せませんでした：${errorText(e)}`)
    }
  }

  const addAccompaniment = () => {
    const next = addLeftHand(abc)
    apply(next, voiceCaret(next, '2'))
    // 最初の休符を選んでおけば，鍵盤を押すだけで左手を書き進められる
    const range = voiceRange(next, '2')
    const firstRest = range ? next.slice(range.start).match(/z[\d/]*/) : null
    if (range && firstRest?.index !== undefined) {
      const start = range.start + firstRest.index
      sel.select({ start, end: start + firstRest[0].length })
    }
    notify('左手のパートを追加しました．休符が選ばれた状態で鍵盤を押すと，休符が音に置き換わります')
  }

  const voices = useMemo(() => listVoices(abc), [abc])
  const chords = useMemo(() => diatonicChords(getHeader(abc, 'K') || 'C'), [abc])
  const warnings = (tune as { warnings?: string[] } | null)?.warnings ?? []
  const warning = warnings.length
    ? `記法エラー：${stripTags(warnings[0])}`
    : doc.saveFailed ? 'ブラウザに保存できません（容量不足またはプライベートモード）' : ''
  const selectedText = sel.selection ? abc.slice(sel.selection.start, sel.selection.end).trim() : ''

  // 開いた楽譜が変わったら，選択を解除して caret を末尾に合わせ直す
  const lastId = useRef(doc.currentId)
  useEffect(() => {
    if (lastId.current === doc.currentId) return
    lastId.current = doc.currentId
    sel.select(null)
    moveCaret(defaultCaret(abcRef.current))
  }, [doc.currentId, moveCaret, sel])

  return (
    <div className="wrap">
      <Header library={doc.library} currentId={doc.currentId} canUndo={doc.canUndo} playing={player.playing}
        loop={loop} program={program} onUndo={doc.undo} onOpen={doc.open} onCreate={doc.create} onDelete={deleteDoc}
        onExport={onExport} onProgram={setProgram} onLoop={() => setLoop((l) => !l)} onPlay={togglePlay} />
      <MetaBar abc={abc} transpose={transpose} zoom={zoom} warning={warning}
        onHeader={(k, v) => commit(setHeader(abc, k, v))}
        onTranspose={(d) => setTranspose((t) => clamp(t + d, -12, 12))}
        onZoom={(d) => setZoom((z) => clamp(Math.round((z + d) * 10) / 10, 0.6, 1.6))} />
      <Sheet abc={abc} transpose={transpose} zoom={zoom} sheetRef={sheetRef}
        onRender={(t, text) => setRendered({ tune: t, abc: text })}
        onPick={(start, end, extend) => {
          sel.pick(start, end, extend)
          const ta = textRef.current
          if (detailsRef.current?.open && ta) ta.setSelectionRange(start, end)
        }} />
      <InputDock duration={duration} dotted={dotted} octave={octave} chords={chords} voices={voices}
        activeVoice={activeVoice} lyrics={getLyrics(abc)} midiStatus={midi.status} selectedText={selectedText}
        onDuration={chooseDuration} onDot={toggleDot} onOctave={changeOctave} onNote={insertNote}
        onInsert={(t) => enterToken(t === 'rest' ? 'z' + len : '|')} onDelete={deleteBack}
        onAccidental={(acc) => sel.edit({ kind: 'accidental', acc })}
        onTie={() => sel.edit({ kind: 'tie' })}
        onTriplet={() => {
          const at = sel.selection ? sel.selection.start : caret.current
          moveCaret(at)
          sel.select(null)
          insert('(3')
        }}
        onDeselect={() => sel.select(null)}
        onChord={(name) => {
          if (sel.selection) moveCaret(sel.selection.start)
          sel.select(null)
          insert(chordToken(name))
        }}
        onVoice={(id) => {
          sel.select(null)
          moveCaret(voiceCaret(abc, id))
        }}
        onAddLeftHand={addAccompaniment}
        onLyrics={(text) => {
          const next = setLyrics(abc, text)
          apply(next, Math.min(caret.current, next.length))
        }}
        onMidi={() => void midi.connect()} />
      <SourceEditor abc={abc} textRef={textRef} detailsRef={detailsRef}
        onChange={(text) => {
          sel.select(null)
          commit(text, 'text')
          abcRef.current = text
        }}
        onCaret={(pos) => moveCaret(pos)} />
      <div className="ad" aria-label="広告">ADVERTISEMENT</div>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}
