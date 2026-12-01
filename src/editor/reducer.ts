export type EditorState = { readonly abc: string; readonly history: readonly string[] }
export type EditorAction =
  | { readonly type: 'commit'; readonly next: string; readonly coalesce: boolean }
  | { readonly type: 'undo' }
  | { readonly type: 'load'; readonly abc: string }

const HISTORY_LIMIT = 100

export function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'commit':
      if (action.next === state.abc) return state
      return {
        abc: action.next,
        history: action.coalesce ? state.history : [...state.history.slice(-(HISTORY_LIMIT - 1)), state.abc],
      }
    case 'undo':
      if (state.history.length === 0) return state
      return { abc: state.history[state.history.length - 1], history: state.history.slice(0, -1) }
    case 'load':
      return { abc: action.abc, history: [] }
  }
}
