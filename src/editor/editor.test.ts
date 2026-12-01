import { describe, expect, it } from 'vitest'
import { editorReducer } from './reducer'
import { readLibrary, remove, upsert, type Doc } from '../storage/library'

describe('editorReducer', () => {
  const s0 = { abc: 'a', history: [] as readonly string[] }
  it('pushes history on commit', () => {
    expect(editorReducer(s0, { type: 'commit', next: 'b', coalesce: false })).toEqual({ abc: 'b', history: ['a'] })
  })
  it('does not push history when coalescing', () => {
    const s1 = editorReducer(s0, { type: 'commit', next: 'b', coalesce: false })
    expect(editorReducer(s1, { type: 'commit', next: 'bc', coalesce: true })).toEqual({ abc: 'bc', history: ['a'] })
  })
  it('ignores no-op commits', () => {
    expect(editorReducer(s0, { type: 'commit', next: 'a', coalesce: false })).toBe(s0)
  })
  it('undoes to the previous state', () => {
    const s1 = editorReducer(s0, { type: 'commit', next: 'b', coalesce: false })
    expect(editorReducer(s1, { type: 'undo' })).toEqual(s0)
    expect(editorReducer(s0, { type: 'undo' })).toBe(s0)
  })
  it('clears history on load', () => {
    const s1 = editorReducer(s0, { type: 'commit', next: 'b', coalesce: false })
    expect(editorReducer(s1, { type: 'load', abc: 'z' })).toEqual({ abc: 'z', history: [] })
  })
})

describe('library', () => {
  const a: Doc = { id: 'a', abc: 'A', updatedAt: 1 }
  const b: Doc = { id: 'b', abc: 'B', updatedAt: 2 }
  it('upserts with the newest first', () => {
    expect(upsert([a, b], { ...b, abc: 'B2' }).map((d) => d.abc)).toEqual(['B2', 'A'])
  })
  it('removes by id', () => {
    expect(remove([a, b], 'a')).toEqual([b])
  })
  it('reads corrupt storage as empty', () => {
    const store = { getItem: () => '{broken', setItem: () => {} }
    expect(readLibrary(store)).toEqual([])
    expect(readLibrary(null)).toEqual([])
  })
  it('drops malformed entries', () => {
    const store = { getItem: () => JSON.stringify([a, { id: 1 }]), setItem: () => {} }
    expect(readLibrary(store)).toEqual([a])
  })
})
