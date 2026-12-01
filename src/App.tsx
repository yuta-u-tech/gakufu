import { useCallback, useEffect, useState } from 'react'
import abcjs from 'abcjs'
import { AbcPreview } from './components/AbcPreview'
import './index.css'

const KEY = 'gakufu:abc'
const SAMPLE = `X:1
T:きらきら星
M:4/4
L:1/4
K:C
C C G G | A A G2 | F F E E | D D C2 |]`

function load(): string {
  try {
    return localStorage.getItem(KEY) ?? SAMPLE
  } catch {
    return SAMPLE
  }
}

export default function App() {
  const [abc, setAbc] = useState(load)
  const [tune, setTune] = useState<abcjs.TuneObject | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(KEY, abc)
    } catch {
      /* 保存不可の環境では無視 */
    }
  }, [abc])

  const play = useCallback(async () => {
    if (!tune) return
    setError('')
    try {
      const synth = new abcjs.synth.CreateSynth()
      await synth.init({ visualObj: tune })
      await synth.prime()
      synth.start()
    } catch (e) {
      setError('再生に失敗しました: ' + (e instanceof Error ? e.message : String(e)))
    }
  }, [tune])

  const downloadMidi = useCallback(() => {
    if (!tune) return
    const href = abcjs.synth.getMidiFile(tune, { midiOutputType: 'encoded' }) as string
    const a = document.createElement('a')
    a.href = href
    a.download = 'score.mid'
    a.click()
  }, [tune])

  return (
    <main className="app">
      <header>
        <h1>楽譜メーカー（仮）</h1>
        <p>ABC記法を書くとその場で楽譜になります．</p>
      </header>
      <section className="editor">
        <textarea value={abc} onChange={(e) => setAbc(e.target.value)} spellCheck={false} aria-label="ABC記法" />
        <div className="actions">
          <button onClick={play}>▶ 再生</button>
          <button onClick={downloadMidi}>MIDI保存</button>
          <button onClick={() => window.print()}>印刷 / PDF</button>
        </div>
        {error && <p className="error">{error}</p>}
      </section>
      <AbcPreview abc={abc} onVisual={setTune} />
    </main>
  )
}
