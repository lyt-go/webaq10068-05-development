// 离线专项：在线预热后清空 HTTP 缓存（保留 localStorage），断网从原入口与交班入口重开。
import { chromium } from '/usr/local/lib/node_modules/playwright/index.mjs'

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173'
const browser = await chromium.launch({
  executablePath: '/opt/s11-playwright-browsers/chromium-1194/chrome-linux/chrome',
})
const context = await browser.newContext()
const page = await context.newPage()

await page.goto(`${BASE}/storage`, { waitUntil: 'networkidle' })
await page.waitForSelector('[data-testid="query"]')
await page.fill('[data-testid="filter-存储类型"]', '离线交班演练存储')
await page.click('[data-testid="query"]')
await page.waitForSelector('[data-testid="last-round"]')
await page.waitForFunction(async () => {
  const reg = await navigator.serviceWorker?.getRegistration()
  return reg && reg.active
})
// 清掉浏览器 HTTP 缓存，只留 SW Cache 与 localStorage
await context.clearCookies()
const client = await context.newCDPSession(page)
await client.send('Network.clearBrowserCache')

await context.setOffline(true)
await page.close()

const reopened = await context.newPage()
const failed = []
reopened.on('requestfailed', (req) => failed.push(`${req.resourceType()}:${new URL(req.url()).pathname}`))
await reopened.goto(`${BASE}/storage`, { waitUntil: 'domcontentloaded' })
await reopened.waitForSelector('[data-testid="query"]', { timeout: 10000 })
console.log('PASS 清 HTTP 缓存后断网仍能进工作台:', !failed.some((f) => f.startsWith('script:')))
console.log('失败请求:', failed.length ? failed.join(',') : '无')

await reopened.goto(`${BASE}/handoff/storage`, { waitUntil: 'domcontentloaded' })
await reopened.waitForSelector('[data-testid="handoff-page"]', { timeout: 10000 })
const rounds = await reopened.locator('[data-testid^="handoff-round-"], [data-testid^="round-line-"]').count()
console.log('PASS 离线交班入口可打开且留痕仍在:', rounds >= 1, `轮次元素 ${rounds}`)
await browser.close()
