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
  readonly octave: (delta: 1 | -1) => void
  readonly undo: () => void
}

const DURATION_KEYS: Readonly<Record<string, Duration>> = { '1': '1/2', '2': '1', '3': '2', '4': '4', '5': '8' }

/** 入力欄の外でのキーボード操作．A–G で音，1–5 で長さ，Space で再生 */
export function useShortcuts(handlers: ShortcutHandlers) {
  const ref = useRef(handlers)
  useEffect(() => {
    ref.current = handlers
  }, [handlers])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target instanceof HTMLElement ? e.target : null
      const typing = target?.closest('input, textarea, select, [contenteditable="true"]')
      const h = ref.current
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !typing) {
        e.preventDefault()
        h.undo()
        return
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return
      const k = e.key.toLowerCase()
      if (k.length === 1 && 'cdefgab'.includes(k)) {
        e.preventDefault()
        h.note(k.toUpperCase(), e.shiftKey)
      } else if (k in DURATION_KEYS) {
        h.duration(DURATION_KEYS[k])
      } else if (k === '.') {
        h.toggleDot()
      } else if (k === 'r') {
        h.rest()
      } else if (k === 'm') {
        h.bar()
      } else if (k === 'backspace') {
        e.preventDefault()
        h.deleteBack()
      } else if (k === ' ' && !target?.closest('button, summary')) {
        e.preventDefault()
        h.play()
      } else if (k === 'arrowup' || k === 'arrowdown') {
        e.preventDefault()
        h.octave(k === 'arrowup' ? 1 : -1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
