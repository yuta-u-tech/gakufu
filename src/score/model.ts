// 内部スコアモデル。ABC文字列とは独立に持ち，将来の五線譜クリック入力もここを編集する．
export type Note = {
  readonly pitch: string // 例: "C4"
  readonly beats: number
}
export type Score = {
  readonly title: string
  readonly meter: string
  readonly key: string
  readonly notes: readonly Note[]
}
