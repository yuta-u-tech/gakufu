import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import abcjs from 'abcjs'

type Running = { readonly synth: abcjs.MidiBuffer; readonly timer: abcjs.TimingCallbacks }

/** 再生・停止・ループと，演奏中の音符のハイライト */
export function usePlayer(tune: abcjs.TuneObject | null, sheetRef: RefObject<HTMLDivElement | null>, program: number, loop: boolean) {
  const [playing, setPlaying] = useState(false)
  const running = useRef<Running | null>(null)
  const loopRef = useRef(loop)
  useEffect(() => {
    loopRef.current = loop
  }, [loop])

  const clearHighlight = useCallback(() => {
    sheetRef.current?.querySelectorAll('.now').forEach((n) => n.classList.remove('now'))
  }, [sheetRef])

  const stop = useCallback(() => {
    running.current?.synth.stop()
    running.current?.timer.stop()
    running.current = null
    clearHighlight()
    setPlaying(false)
  }, [clearHighlight])

  const start = useCallback(async () => {
    if (!tune) return
    if (!abcjs.synth.supportsAudio()) throw new Error('このブラウザは音声の再生に対応していません')
    const synth = new abcjs.synth.CreateSynth()
    await synth.init({ visualObj: tune, options: { program } })
    await synth.prime()
    const timer = new abcjs.TimingCallbacks(tune, {
      eventCallback: (ev) => {
        clearHighlight()
        if (!ev) {
          if (loopRef.current) {
            synth.stop()
            synth.start()
            timer.start(0)
          } else {
            stop()
          }
          return undefined
        }
        ev.elements?.flat().forEach((el) => el.classList.add('now'))
        return undefined
      },
    })
    synth.start()
    timer.start()
    running.current = { synth, timer }
    setPlaying(true)
  }, [tune, program, clearHighlight, stop])

  // 楽譜や楽器が変わったら，古い演奏は止める
  useEffect(() => stop, [tune, program, stop])

  const toggle = useCallback(async () => {
    if (running.current) {
      stop()
      return
    }
    await start()
  }, [start, stop])

  return { playing, toggle, stop }
}

export function previewNote(midi: number, program: number): void {
  abcjs.synth
    .playEvent([{ pitch: midi, volume: 80, start: 0, duration: 0.4, instrument: program, gap: 0 }], [], 600)
    .catch(() => {
      /* プレビュー音が鳴らなくても入力は続けられる */
    })
}
