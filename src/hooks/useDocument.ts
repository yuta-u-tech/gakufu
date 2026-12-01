import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { editorReducer } from '../editor/reducer'
import {
  type Doc, migrateLegacy, newId, readCurrentId, readLibrary, remove, upsert, writeCurrentId, writeLibrary,
} from '../storage/library'
import { BLANK, TEMPLATES } from '../abc/templates'

const COALESCE_MS = 800

function getStore(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

function initial(): { library: readonly Doc[]; current: Doc } {
  const store = getStore()
  const library = migrateLegacy(store, readLibrary(store))
  const id = readCurrentId(store)
  const current = library.find((d) => d.id === id) ?? library[0]
  if (current) return { library, current }
  const doc: Doc = { id: newId(), abc: TEMPLATES[0].abc, updatedAt: Date.now() }
  return { library: [doc], current: doc }
}

export type CommitSource = 'action' | 'text'

/** 開いている楽譜・取り消し履歴・ブラウザ内ライブラリをまとめて扱う */
export function useDocument() {
  const [init] = useState(initial)
  const [library, setLibrary] = useState<readonly Doc[]>(init.library)
  const [currentId, setCurrentId] = useState(init.current.id)
  const [state, dispatch] = useReducer(editorReducer, { abc: init.current.abc, history: [] })
  const [saveFailed, setSaveFailed] = useState(false)
  const lastText = useRef(0)

  const commit = useCallback((next: string, source: CommitSource = 'action') => {
    const now = Date.now()
    const coalesce = source === 'text' && now - lastText.current < COALESCE_MS
    lastText.current = source === 'text' ? now : 0
    dispatch({ type: 'commit', next, coalesce })
  }, [])

  const undo = useCallback(() => dispatch({ type: 'undo' }), [])

  useEffect(() => {
    setLibrary((lib) => upsert(lib, { id: currentId, abc: state.abc, updatedAt: Date.now() }))
  }, [state.abc, currentId])

  useEffect(() => {
    setSaveFailed(!writeLibrary(getStore(), library))
  }, [library])

  useEffect(() => writeCurrentId(getStore(), currentId), [currentId])

  const open = useCallback((id: string) => {
    const doc = library.find((d) => d.id === id)
    if (!doc) return
    setCurrentId(doc.id)
    dispatch({ type: 'load', abc: doc.abc })
  }, [library])

  const create = useCallback((abc: string = BLANK) => {
    const id = newId()
    setCurrentId(id)
    dispatch({ type: 'load', abc })
  }, [])

  const removeDoc = useCallback((id: string) => {
    const rest = remove(library, id)
    setLibrary(rest)
    if (id !== currentId) return
    const next = rest[0]
    if (next) {
      setCurrentId(next.id)
      dispatch({ type: 'load', abc: next.abc })
    } else {
      create()
    }
  }, [library, currentId, create])

  return {
    abc: state.abc, canUndo: state.history.length > 0, library, currentId, saveFailed,
    commit, undo, open, create, remove: removeDoc,
  }
}
