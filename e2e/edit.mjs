// 楽譜上の音符を選んで編集する流れのスモークテスト（vite preview を 4173 で起動してから実行）
import { chromium } from 'playwright'

const out = process.argv[2] ?? '.'
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 1280, height: 900 } })
const errs = []
p.on('pageerror', (e) => errs.push('pageerror: ' + e.message))
p.on('console', (m) => m.type() === 'error' && errs.push('console: ' + m.text()))
await p.goto('http://localhost:4173/')
await p.evaluate(() => localStorage.clear())
await p.reload()
await p.waitForSelector('.sheet svg')
await p.locator('details.src summary').click()
const abc = () => p.locator('textarea').inputValue()
const body = async () => (await abc()).split('\nK:C\n')[1]
const results = {}

// 1つ目の音符をクリックして選択 → ↑ で1音上げる
await p.locator('.sheet .abcjs-note').first().click({ force: true })
results.selected = await p.locator('.hint .token').textContent()
await p.locator('body').press('ArrowUp')
await p.waitForTimeout(150)
results.afterUp = (await body()).slice(0, 12)
// 長さを2分音符に，付点，♯，タイ
await p.locator('body').press('4')
await p.waitForTimeout(150)
await p.locator('body').press('.')
await p.waitForTimeout(150)
await p.locator('body').press('+')
await p.waitForTimeout(150)
await p.locator('body').press('t')
await p.waitForTimeout(150)
results.afterEdits = (await body()).slice(0, 16)
// → で隣へ，Shift+→ で範囲，コピーして最後に貼り付け
await p.locator('body').press('ArrowRight')
await p.locator('body').press('Shift+ArrowRight')
results.range = await p.locator('.hint .token').textContent()
await p.locator('body').press('Meta+c')
await p.locator('body').press('Escape')
const before = (await abc()).length
await p.locator('body').press('Meta+v')
await p.waitForTimeout(150)
results.pastedChars = (await abc()).length - before
// 削除と元に戻す
await p.locator('body').press('Backspace')
await p.waitForTimeout(150)
results.afterDelete = (await abc()).length - before
await p.locator('body').press('Meta+z')
await p.waitForTimeout(150)
results.afterUndo = (await abc()).length - before
await p.screenshot({ path: out + '/edit-1.png', fullPage: true })

// 左手パートを追加 → 選ばれた休符を鍵盤で置き換える
await p.getByRole('button', { name: '＋ 左手（伴奏）を追加' }).click()
await p.waitForTimeout(200)
results.lhSelected = await p.locator('.hint .token').textContent()
await p.getByRole('button', { name: 'オクターブ下げる' }).click()
await p.getByRole('button', { name: 'C3', exact: true }).click()
await p.waitForTimeout(150)
await p.getByRole('button', { name: 'G3', exact: true }).click()
await p.waitForTimeout(150)
const full = await abc()
results.leftHand = full.slice(full.indexOf('V:2'), full.indexOf('V:2') + 40)
// 旋律を伸ばすと伴奏の小節も増える
await p.getByRole('button', { name: '右手 / 旋律' }).click()
for (const k of ['m', 'c', 'c', 'c', 'c']) await p.locator('body').press(k)
await p.waitForTimeout(150)
const grown = await abc()
const bars = (s) => (s.replace(/\|\]/g, '|').match(/\|/g) ?? []).length
const v1 = grown.slice(grown.indexOf('V:1'), grown.indexOf('V:2')).split('\n').filter((l) => !l.startsWith('w:')).join('\n')
results.bars = { melody: bars(v1), bass: bars(grown.slice(grown.indexOf('V:2'))) }
await p.screenshot({ path: out + '/edit-2.png', fullPage: true })
console.log(JSON.stringify({ results, errs }, null, 1))
await b.close()
