import { useState } from 'react'
import { NOTE_NAMES, type Accidental } from '../abc/notes'

type Props = {
  readonly baseStep: number
  readonly onKey: (step: number, acc: Accidental) => void
}

const WHITE_KEYS = 14
const HAS_BLACK = [true, true, false, true, true, true, false]

/** 2オクターブの鍵盤．baseStep は左端の C の位置（C4 = 0） */
export function Piano({ baseStep, onKey }: Props) {
  const [hit, setHit] = useState<string | null>(null)
  const press = (id: string, step: number, acc: Accidental) => {
    onKey(step, acc)
    setHit(id)
    setTimeout(() => setHit((h) => (h === id ? null : h)), 150)
  }
  const octaveOf = (i: number) => 4 + Math.floor((baseStep + i) / 7)
  return (
    <div className="piano" role="group" aria-label="鍵盤">
      {Array.from({ length: WHITE_KEYS }, (_, i) => {
        const name = NOTE_NAMES[i % 7]
        const step = baseStep + i
        return (
          <button key={`w${i}`} className={`w${hit === `w${i}` ? ' hit' : ''}`}
            aria-label={`${name}${octaveOf(i)}`} onClick={() => press(`w${i}`, step, '')}>
            {i % 7 === 0 ? `C${octaveOf(i)}` : ''}
          </button>
        )
      })}
      {Array.from({ length: WHITE_KEYS - 1 }, (_, i) =>
        HAS_BLACK[i % 7] ? (
          <button key={`b${i}`} className={`b${hit === `b${i}` ? ' hit' : ''}`}
            style={{ left: `calc(${((i + 1) / WHITE_KEYS) * 100}% - 2.2%)` }}
            aria-label={`${NOTE_NAMES[i % 7]}#${octaveOf(i)}`} onClick={() => press(`b${i}`, baseStep + i, '^')} />
        ) : null,
      )}
    </div>
  )
}
