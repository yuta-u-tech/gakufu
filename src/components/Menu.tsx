import type { ReactNode } from 'react'

type Props = { readonly label: string; readonly children: ReactNode }

/** 文字ボタンから開く小さなメニュー．項目を選んだら閉じる */
export function Menu({ label, children }: Props) {
  return (
    <details
      className="menu"
      onClick={(e) => {
        const item = (e.target as HTMLElement).closest('.pop button')
        if (item) e.currentTarget.open = false
      }}
    >
      <summary className="ghost">{label}</summary>
      <div className="pop">{children}</div>
    </details>
  )
}
