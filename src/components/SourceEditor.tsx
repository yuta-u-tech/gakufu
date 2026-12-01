import type { RefObject } from 'react'

type Props = {
  readonly abc: string
  readonly textRef: RefObject<HTMLTextAreaElement | null>
  readonly detailsRef: RefObject<HTMLDetailsElement | null>
  readonly onChange: (text: string) => void
  readonly onCaret: (pos: number) => void
}

export function SourceEditor({ abc, textRef, detailsRef, onChange, onCaret }: Props) {
  const report = (el: HTMLTextAreaElement) => onCaret(el.selectionEnd)
  return (
    <details className="src" ref={detailsRef}>
      <summary>ABC記法で編集</summary>
      <textarea ref={textRef} value={abc} spellCheck={false} aria-label="ABC記法"
        onChange={(e) => {
          onChange(e.target.value)
          report(e.target)
        }}
        onSelect={(e) => report(e.currentTarget)} />
    </details>
  )
}
