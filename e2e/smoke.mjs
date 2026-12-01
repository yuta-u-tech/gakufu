import { chromium } from 'playwright'
const out = process.argv[2]
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 1280, height: 900 } })
const errs = []
p.on('pageerror', e => errs.push('pageerror: ' + e.message))
p.on('console', m => m.type() === 'error' && errs.push('console: ' + m.text()))
await p.goto('http://localhost:4173/')
await p.waitForSelector('.sheet svg')
await p.screenshot({ path: out + '/1-initial.png', fullPage: true })
// keyboard input: c d e with quarter
await p.locator('body').click({ position: { x: 5, y: 5 } })
for (const k of ['3', 'c', 'd', 'e', 'm']) await p.keyboard.press(k)
// chord + piano click
await p.getByRole('button', { name: /IVF/ }).first().click().catch(()=>{})
await p.getByRole('button', { name: 'G4', exact: true }).click()
await p.getByRole('button', { name: '＋ 左手（伴奏）を追加' }).click()
await p.getByRole('button', { name: 'C3', exact: true }).click().catch(()=>{})
await p.getByRole('button', { name: 'オクターブ下げる' }).click()
await p.getByRole('button', { name: 'C3', exact: true }).click()
await p.locator('.lyrics input').fill('きらきらひかるよぞらのほしよ')
await p.locator('.lyrics input').press('Enter')
await p.locator('details.src summary').click()
const abc = await p.locator('textarea').inputValue()
await p.screenshot({ path: out + '/2-edited.png', fullPage: true })
await p.reload(); await p.waitForSelector('.sheet svg')
const persisted = (await p.locator('textarea').inputValue()) === abc
// new doc via menu
await p.getByText('楽譜', { exact: true }).click()
await p.getByRole('button', { name: '＋ 新しい楽譜' }).click()
const blank = await p.locator('textarea').inputValue()
await p.emulateMedia({ colorScheme: 'dark' }); await p.setViewportSize({ width: 400, height: 900 })
await p.screenshot({ path: out + '/3-mobile-dark.png', fullPage: true })
console.log(JSON.stringify({ abc, persisted, blank, errs }, null, 1))
await b.close()
