import { useEffect, useRef, useState, type RefObject } from 'react'
import abcjs from 'abcjs'

type Props = {
  readonly abc: string
  readonly transpose: number
  readonly zoom: number
  readonly sheetRef: RefObject<HTMLDivElement | null>
  readonly onRender: (tune: abcjs.TuneObject | null, renderedAbc: string) => void
  readonly onPick: (start: number, end: number, extend: boolean) => void
}

export function Sheet({ abc, transpose, zoom, sheetRef, onRender, onPick }: Props) {
  const [width, setWidth] = useState(800)
  const handlers = useRef({ onRender, onPick })
  const shiftHeld = useRef(false)
  useEffect(() => {
    handlers.current = { onRender, onPick }
  }, [onRender, onPick])

  useEffect(() => {
    const el = sheetRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [sheetRef])

  useEffect(() => {
    const el = sheetRef.current
    if (!el) return
    const [tune] = abcjs.renderAbc(el, abc, {
      add_classes: true,
      staffwidth: Math.max(260, (width - 20) / zoom),
      scale: zoom,
      visualTranspose: transpose,
      paddingtop: 0,
      paddingleft: 0,
      paddingright: 0,
      selectionColor: '#2b6cb0',
      clickListener: (abcElem) => {
        const { startChar, endChar } = abcElem as { startChar?: number; endChar?: number }
        if (typeof startChar === 'number' && typeof endChar === 'number') {
          handlers.current.onPick(startChar, endChar, shiftHeld.current)
        }
      },
    })
    handlers.current.onRender(tune ?? null, abc)
  }, [abc, transpose, zoom, width, sheetRef])

  // abcjs は描画先の要素に高さを直接書き込むので，余白は外側の紙に持たせる
  return (
    <div className="sheet" onPointerDownCapture={(e) => { shiftHeld.current = e.shiftKey }}>
      <div ref={sheetRef} aria-label="楽譜（音符をクリックで選択，Shift+クリックで範囲選択）" />
    </div>
  )
}
