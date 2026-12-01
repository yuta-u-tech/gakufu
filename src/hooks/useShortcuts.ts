import { useEffect, useRef } from 'react'
import type { Duration } from '../abc/notes'

export type ShortcutHandlers = {
  readonly note: (letter: string, sharp: boolean) => void
  readonly duration: (d: Duration) => void
  readonly toggleDot: () => void
  readonly rest: () => void
  readonly bar: () => void
  readonly deleteBack: () => void
  readonly play: () => void
  readonly vertical: (delta: 1 | -1, big: boolean) => void
  readonly horizontal: (dir: 1 | -1, extend: boolean) => void
  readonly accidental: (acc: '^' | '_' | '=') => void
  readonly tie: () => void
  readonly escape: () => void
  readonly copy: () => void
  readonly cut: () => void
  readonly paste: () => void
  readonly undo: () => void
}

const DURATION_KEYS: Readonly<Record<string, Duration>> = { '1': '1/2', '2': '1', '3': '2', '4': '4', '5': '8' }
const ACCIDENTAL_KEYS: Readonly<Record<string, '^' | '_' | '='>> = { '+': '^', '-': '_', '=': '=' }

/** 入力欄の外でのキーボード操作（音の入力・選択した音符の編集・再生） */
export function useShortcuts(handlers: ShortcutHandlers) {
  const ref = useRef(handlers)
  useEffect(() => {
    ref.current = handlers
  }, [handlers])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target instanceof HTMLElement ? e.target : null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      const h = ref.current
      const k = e.key.toLowerCase()
      if (e.metaKey || e.ctrlKey) {
        const action = { z: h.undo, c: h.copy, x: h.cut, v: h.paste }[k]
        if (action && !e.shiftKey && !e.altKey) {
          e.preventDefault()
          action()
        }
        return
      }
      if (e.altKey) return
      if (k.length === 1 && 'cdefgab'.includes(k)) {
        e.preventDefault()
        h.note(k.toUpperCase(), e.shiftKey)
      } else if (k in DURATION_KEYS) {
        h.duration(DURATION_KEYS[k])
      } else if (e.key in ACCIDENTAL_KEYS) {
        h.accidental(ACCIDENTAL_KEYS[e.key])
      } else if (k === '.') {
        h.toggleDot()
      } else if (k === 'r') {
        h.rest()
      } else if (k === 'm') {
        h.bar()
      } else if (k === 't') {
        h.tie()
      } else if (k === 'backspace' || k === 'delete') {
        e.preventDefault()
        h.deleteBack()
      } else if (k === 'escape') {
        h.escape()
      } else if (k === ' ' && !target?.closest('button, summary')) {
        e.preventDefault()
        h.play()
      } else if (k === 'arrowup' || k === 'arrowdown') {
        e.preventDefault()
        h.vertical(k === 'arrowup' ? 1 : -1, e.shiftKey)
      } else if (k === 'arrowleft' || k === 'arrowright') {
        e.preventDefault()
        h.horizontal(k === 'arrowright' ? 1 : -1, e.shiftKey)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
