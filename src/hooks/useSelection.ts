import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import type abcjs from 'abcjs'
import { editNote, fillRest, noteMidi, type NoteEdit } from '../abc/tokens'
import { noteSpans, spansWithin } from '../sheet/spans'
import { previewNote } from './usePlayer'

export type Range = { readonly start: number; readonly end: number }

type Deps = {
  readonly tune: abcjs.TuneObject | null
  readonly renderedAbc: string
  readonly abcRef: RefObject<string>
  readonly caretRef: RefObject<number>
  readonly sheetRef: RefObject<HTMLDivElement | null>
  readonly program: number
  readonly apply: (next: string, caret: number) => void
  readonly moveCaret: (pos: number) => void
  readonly notify: (msg: string) => void
}

/** 楽譜上で選んだ音符の範囲と，それに対する編集・コピー・移動 */
export function useSelection(d: Deps) {
  const { tune, renderedAbc, abcRef, caretRef, sheetRef, program, apply, moveCaret, notify } = d
  const [selection, setSelection] = useState<Range | null>(null)
  const selRef = useRef<Range | null>(null)
  const clipboard = useRef('')
  const spans = useMemo(() => noteSpans(tune), [tune])

  const select = useCallback((r: Range | null) => {
    selRef.current = r
    setSelection(r)
    if (r) moveCaret(r.end)
  }, [moveCaret])

  // 描画し直すたびに選択中の音符へ色を付け直す
  useEffect(() => {
    sheetRef.current?.querySelectorAll('.sel').forEach((e) => e.classList.remove('sel'))
    if (!selection) return
    spansWithin(spans, selection).forEach((s) => s.elems.forEach((e) => e.classList.add('sel')))
  }, [spans, selection, sheetRef])

  // 描画が最新の文字列に追いついていないときは，位置がずれるので編集しない
  const ready = useCallback(() => renderedAbc === abcRef.current, [renderedAbc, abcRef])

  const pick = useCallback((start: number, end: number, extend: boolean) => {
    const prev = selRef.current
    select(extend && prev ? { start: Math.min(prev.start, start), end: Math.max(prev.end, end) } : { start, end })
  }, [select])

  const edit = useCallback((change: NoteEdit): boolean => {
    const sel = selRef.current
    if (!sel || !ready()) return false
    const targets = spansWithin(spans, sel)
    let text = abcRef.current
    let shift = 0
    let first: string | null = null
    for (const s of [...targets].reverse()) {
      const token = text.slice(s.start, s.end)
      const next = editNote(token, change)
      if (next === null) continue
      text = text.slice(0, s.start) + next + text.slice(s.end)
      shift += next.length - token.length
      first = next
    }
    if (first === null) {
      notify('この記号はまだ編集できません（和音など）．ABC記法で直接編集してください')
      return true
    }
    const range = { start: sel.start, end: sel.end + shift }
    apply(text, range.end)
    select(range)
    const midi = change.kind === 'step' || change.kind === 'accidental' ? noteMidi(first) : null
    if (midi !== null) previewNote(midi, program)
    return true
  }, [spans, ready, abcRef, apply, select, notify, program])

  const removeSelection = useCallback((): boolean => {
    const sel = selRef.current
    if (!sel) return false
    const text = abcRef.current
    apply(text.slice(0, sel.start) + text.slice(sel.end), sel.start)
    select(null)
    return true
  }, [abcRef, apply, select])

  const copy = useCallback((): boolean => {
    const sel = selRef.current
    if (!sel) return false
    clipboard.current = abcRef.current.slice(sel.start, sel.end)
    navigator.clipboard?.writeText(clipboard.current).catch(() => {
      /* システムのクリップボードに書けなくても，アプリ内では貼り付けられる */
    })
    notify('コピーしました')
    return true
  }, [abcRef, notify])

  const cut = useCallback((): boolean => copy() && removeSelection(), [copy, removeSelection])

  const paste = useCallback(async () => {
    let text = clipboard.current
    if (!text) text = (await navigator.clipboard?.readText().catch(() => '')) ?? ''
    if (!text) {
      notify('貼り付ける内容がありません．先に音符を選んでコピーしてください')
      return
    }
    const sel = selRef.current
    const at = sel ? sel.end : caretRef.current
    const cur = abcRef.current
    apply(cur.slice(0, at) + text + cur.slice(at), at + text.length)
    select({ start: at, end: at + text.length })
  }, [abcRef, caretRef, apply, select, notify])

  /** 次・前の音符へ選択を動かす．extend なら範囲を広げる */
  const move = useCallback((dir: 1 | -1, extend: boolean) => {
    if (!spans.length) return
    const sel = selRef.current
    const anchorStart = sel ? sel.start : caretRef.current
    const anchorEnd = sel ? sel.end : caretRef.current
    const target = dir > 0
      ? spans.find((s) => s.start >= anchorEnd)
      : [...spans].reverse().find((s) => s.end <= anchorStart)
    if (!target) return
    select(extend && sel
      ? { start: Math.min(sel.start, target.start), end: Math.max(sel.end, target.end) }
      : { start: target.start, end: target.end })
  }, [spans, caretRef, select])

  /** 休符を1つ選んでいるときに音を入れたら，その休符を置き換えて次へ進む */
  const replaceRest = useCallback((token: string): boolean => {
    const sel = selRef.current
    if (!sel || !ready()) return false
    const inside = spansWithin(spans, sel)
    if (inside.length !== 1 || !inside[0].rest) return false
    const text = abcRef.current
    const old = text.slice(sel.start, sel.end)
    const filled = fillRest(old, token)
    const next = text.slice(0, sel.start) + filled.text + text.slice(sel.end)
    const delta = filled.text.length - old.length
    if (filled.remainder) {
      // 残りの休符を選んでおき，続けて鍵盤を押せば小節を埋めていける
      const range = { start: sel.start + filled.remainder.start, end: sel.start + filled.remainder.end }
      apply(next, range.start)
      select(range)
      return true
    }
    const after = spans.find((s) => s.start >= sel.end)
    apply(next, sel.start + token.length)
    select(after ? { start: after.start + delta, end: after.end + delta } : null)
    return true
  }, [spans, ready, abcRef, apply, select])

  return { selection, select, pick, edit, removeSelection, copy, cut, paste, move, replaceRest }
}
