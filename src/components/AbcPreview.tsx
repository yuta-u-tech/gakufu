import { useEffect, useRef } from 'react'
import abcjs from 'abcjs'

type Props = { readonly abc: string; readonly onVisual: (v: abcjs.TuneObject | null) => void }

export function AbcPreview({ abc, onVisual }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!ref.current) return
    const [tune] = abcjs.renderAbc(ref.current, abc, { responsive: 'resize', add_classes: true })
    onVisual(tune ?? null)
  }, [abc, onVisual])
  return <div ref={ref} className="preview" aria-label="楽譜プレビュー" />
}
