import { useCallback, useEffect, useRef, useState } from 'react'

export type MidiStatus = 'idle' | 'connected' | 'no-device' | 'unsupported' | 'denied'

/** Web MIDI で外部のMIDI鍵盤から音を受け取る．許可ダイアログはボタンを押したときだけ出す */
export function useMidiInput(onNote: (midi: number) => void) {
  const [status, setStatus] = useState<MidiStatus>('idle')
  const callback = useRef(onNote)
  useEffect(() => {
    callback.current = onNote
  }, [onNote])

  const connect = useCallback(async () => {
    if (!navigator.requestMIDIAccess) {
      setStatus('unsupported')
      return
    }
    try {
      const access = await navigator.requestMIDIAccess()
      const handler = (e: MIDIMessageEvent) => {
        const data = e.data
        if (!data || data.length < 3) return
        const [status, note, velocity] = data
        if ((status & 0xf0) === 0x90 && velocity > 0) callback.current(note)
      }
      const attach = () => {
        access.inputs.forEach((input) => {
          input.onmidimessage = handler
        })
        setStatus(access.inputs.size > 0 ? 'connected' : 'no-device')
      }
      access.onstatechange = attach
      attach()
    } catch {
      setStatus('denied')
    }
  }, [])

  return { status, connect }
}
