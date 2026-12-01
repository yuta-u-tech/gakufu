// 楽譜はすべてブラウザ内（localStorage）に保存する．サーバーには送らない．
export type Doc = { readonly id: string; readonly abc: string; readonly updatedAt: number }
export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>

const LIBRARY_KEY = 'gakufu:library'
const CURRENT_KEY = 'gakufu:current'
const LEGACY_KEY = 'gakufu:abc'

const isDoc = (v: unknown): v is Doc =>
  typeof v === 'object' && v !== null &&
  typeof (v as Doc).id === 'string' && typeof (v as Doc).abc === 'string' && typeof (v as Doc).updatedAt === 'number'

export function readLibrary(store: KeyValueStore | null): Doc[] {
  try {
    const raw = store?.getItem(LIBRARY_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter(isDoc) : []
  } catch {
    return []
  }
}

export function writeLibrary(store: KeyValueStore | null, list: readonly Doc[]): boolean {
  try {
    store?.setItem(LIBRARY_KEY, JSON.stringify(list))
    return true
  } catch {
    return false
  }
}

export function readCurrentId(store: KeyValueStore | null): string | null {
  try {
    return store?.getItem(CURRENT_KEY) ?? null
  } catch {
    return null
  }
}

export function writeCurrentId(store: KeyValueStore | null, id: string): void {
  try {
    store?.setItem(CURRENT_KEY, id)
  } catch {
    /* 保存できない環境では無視（編集は続けられる） */
  }
}

/** 旧版（1曲だけ保存）のデータをライブラリに取り込む */
export function migrateLegacy(store: KeyValueStore | null, list: readonly Doc[]): readonly Doc[] {
  if (list.length > 0) return list
  try {
    const legacy = store?.getItem(LEGACY_KEY)
    return legacy ? [{ id: newId(), abc: legacy, updatedAt: Date.now() }] : list
  } catch {
    return list
  }
}

export const upsert = (list: readonly Doc[], doc: Doc): readonly Doc[] => [doc, ...list.filter((d) => d.id !== doc.id)]
export const remove = (list: readonly Doc[], id: string): readonly Doc[] => list.filter((d) => d.id !== id)

export const newId = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
