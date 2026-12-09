// 断网交班端到端验证：用空缓存 Chromium 走通存储审计的核对、留痕、离线交班与恢复办理。
// 运行：node build-tools/e2e.mjs  （需先 npm run build && npm run preview）
import { chromium } from '/usr/local/lib/node_modules/playwright/index.mjs'

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4173'
const FAILURES = []
function check(name, condition, detail = '') {
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`)
  if (!condition) FAILURES.push(name)
}

const browser = await chromium.launch({
  executablePath: '/opt/s11-playwright-browsers/chromium-1194/chrome-linux/chrome',
})

// ---------- 场景 1：空缓存首开的脚本 gzip 字节预算 ----------
{
  const context = await browser.newContext()
  const page = await context.newPage()
  const scriptUrls = new Set()
  const zlib = await import('node:zlib')
  page.on('response', async (response) => {
    if (response.request().resourceType() !== 'script') return
    const url = new URL(response.url())
    if (url.origin !== BASE || scriptUrls.has(url.pathname)) return
    scriptUrls.add(url.pathname)
  })
  await page.goto(`${BASE}/storage`, { waitUntil: 'networkidle' })
  await page.waitForSelector('[data-testid="query"]')
  await page.waitForFunction(() => document.querySelector('[data-testid="query"]').offsetParent !== null)
  let scriptBytes = 0
  for (const pathname of scriptUrls) {
    // 用 identity 取未压缩正文，再统一 gzip：与「gzip 生产版」传输口径一致，避免已被自动解压的响应干扰。
    const response = await page.request.fetch(`${BASE}${pathname}`, { headers: { 'Accept-Encoding': 'identity' } })
    const body = await response.body()
    scriptBytes += zlib.gzipSync(body).length
  }
  console.log('首开脚本清单（gzip B）：', [...scriptUrls].join(', '))
  check('首开到查询可用的脚本 gzip 总量 ≤ 45000 B', scriptBytes <= 45000, `实际 ${scriptBytes} B`)
  await context.close()
}

// 公共：全新上下文，打开存储审计并等 SW 就绪
async function freshContextWithStorage() {
  const context = await browser.newContext()
  const page = await context.newPage()
  await page.goto(`${BASE}/storage`, { waitUntil: 'networkidle' })
  await page.waitForSelector('[data-testid="query"]')
  // 等 Service Worker 激活
  await page.waitForFunction(async () => {
    const reg = await navigator.serviceWorker?.getRegistration()
    return reg && reg.active
  }, null, { timeout: 10000 })
  return { context, page }
}

async function queryStorageType(page, type) {
  await page.fill('[data-testid="filter-存储类型"]', type)
  await page.click('[data-testid="query"]')
  await page.waitForSelector('[data-testid="last-round"]')
}

// ---------- 场景 2：正常对照，查到一条 ----------
{
  const { context, page } = await freshContextWithStorage()
  await queryStorageType(page, '存储审计样例1')
  const rows = await page.locator('[data-testid^="row-"]').count()
  check('正常对照查到 1 条', rows === 1, `行数 ${rows}`)
  const banner = await page.textContent('[data-testid="last-round"]')
  check('页面提示核对轮次与条数', /第 1 轮核对/.test(banner) && /核对到 1 条/.test(banner), banner)
  await context.close()
}

// ---------- 场景 3：0 条 → 新增 → 1 条，两轮同条件留痕 ----------
const NEW_TYPE = '离线交班演练存储'
{
  const { context, page } = await freshContextWithStorage()
  // 先核对 0 条
  await queryStorageType(page, NEW_TYPE)
  let banner = await page.textContent('[data-testid="last-round"]')
  check('新类型首次核对为 0 条', /核对到 0 条/.test(banner), banner)

  // 另一窗口新增一条同类型待审计记录（同上下文即同 localStorage，模拟另一标签页）
  const second = await context.newPage()
  await second.goto(`${BASE}/storage`, { waitUntil: 'networkidle' })
  await second.click('[data-testid="open-create"]')
  await second.fill('[data-testid="create-存储类型"]', NEW_TYPE)
  await second.fill('[data-testid="create-键名列表"]', 'handoff:key')
  await second.fill('[data-testid="create-数据体积"]', '256B')
  await second.click('[data-testid="submit-create"]')
  await second.waitForSelector(`[data-testid="row-4"]`)
  const newStatus = await second.getAttribute('[data-testid="row-4"]', 'data-status')
  check('新增记录为草稿（待审计）', newStatus === '草稿', newStatus)
  await second.close()

  // 原窗口同条件再核对，得到 1 条、第 2 轮
  await queryStorageType(page, NEW_TYPE)
  banner = await page.textContent('[data-testid="last-round"]')
  check('同条件再次核对为 1 条且为第 2 轮', /第 2 轮核对/.test(banner) && /核对到 1 条/.test(banner), banner)

  // 面板能区分两轮
  const lines = await page.locator('[data-testid^="round-line-"]').allInnerTexts()
  const joined = lines.join('|')
  check('复核面板区分第 1 轮 0 条与第 2 轮 1 条', /第 1 轮[\s\S]*0 条/.test(joined) && /第 2 轮[\s\S]*1 条/.test(joined), joined)

  // ---------- 场景 4：断网，关原窗口，从原入口离线重开 ----------
  await context.setOffline(true)
  await page.close()
  const reopened = await context.newPage()
  const failed = []
  reopened.on('requestfailed', (req) => failed.push(`${req.resourceType()}:${req.url()}`))
  await reopened.goto(`${BASE}/storage`, { waitUntil: 'domcontentloaded' })
  await reopened.waitForSelector('[data-testid="query"]', { timeout: 10000 })
  check('断网后从原入口能进工作台', await reopened.locator('[data-testid="query"]').count() === 1)
  check('离线重开没有失败的脚本请求', !failed.some((f) => f.startsWith('script:')), failed.join(';'))
  const offlineLines = await reopened.locator('[data-testid^="round-line-"]').allInnerTexts()
  const offlineJoined = offlineLines.join('|')
  check('离线仍能区分 0 条轮与 1 条轮', /第 1 轮[\s\S]*0 条/.test(offlineJoined) && /第 2 轮[\s\S]*1 条/.test(offlineJoined), offlineJoined)

  // ---------- 场景 5：离线交班入口，一次导出，依据最近一轮（1 条） ----------
  await reopened.goto(`${BASE}/handoff/storage`, { waitUntil: 'domcontentloaded' })
  await reopened.waitForSelector('[data-testid="handoff-page"]', { timeout: 10000 })
  check('离线可进断网交班入口', await reopened.locator('[data-testid="handoff-page"]').count() === 1)
  const basis = await reopened.textContent('[data-testid="deliver-basis"]')
  check('页面说明交付依据为第 2 轮、1 条', /第 2 轮/.test(basis) && /1 条/.test(basis), basis)
  const [download] = await Promise.all([
    reopened.waitForEvent('download'),
    reopened.click('[data-testid="handoff-export"]'),
  ])
  const onePath = '/tmp/handoff-one.csv'
  await download.saveAs(onePath)
  const fs = await import('node:fs')
  const csvOneText = fs.readFileSync(onePath, 'utf8')
  const oneRows = csvOneText.trim().split('\n')
  check('1 条交付 CSV 含表头与 1 行数据', oneRows.length === 2, `行数 ${oneRows.length}`)
  check('保留原 CSV 列 id/字段/status', /^\uFEFF?"id","存储类型","键名列表","数据体积","稿件标识","经手编辑","登记日期","备注","status"/.test(csvOneText), oneRows[0])
  check('CSV 与第 2 轮清单一致（新类型、草稿态）', csvOneText.includes(NEW_TYPE) && csvOneText.includes('草稿'), csvOneText)
  check('CSV 里只有新登记这一条原编号', (csvOneText.match(/^"?\d+/gm) || []).length === 1, csvOneText.split('\n')[1])

  // ---------- 场景 6：恢复网络，用首次下载的 1 条 CSV 办理 ----------
  await context.setOffline(false)
  await reopened.setInputFiles('[data-testid="csv-input"]', onePath)
  await reopened.click('[data-testid="csv-process"]')
  await reopened.waitForSelector('[data-testid="process-message"]')
  const msg = await reopened.textContent('[data-testid="process-message"]')
  check('按 1 条清单办理成功', /编号 4/.test(msg), msg)
  await reopened.goto(`${BASE}/storage`, { waitUntil: 'networkidle' })
  const status4 = await reopened.getAttribute('[data-testid="row-4"]', 'data-status')
  check('清单原编号 4 变为已确认', status4 === '已确认', status4)
  const status1 = await reopened.getAttribute('[data-testid="row-1"]', 'data-status')
  check('清单外记录保持草稿', status1 === '草稿', status1)
  await context.close()
}

// ---------- 场景 7：零条交付，恢复后新登记仍是草稿 ----------
{
  const { context, page } = await freshContextWithStorage()
  const ZERO_TYPE = '零条交班演练存储'
  await queryStorageType(page, ZERO_TYPE)
  // 再登记一条同类型记录，但不再次核对：交付仍可沿用已核对的零条清单
  await page.click('[data-testid="open-create"]')
  await page.fill('[data-testid="create-存储类型"]', ZERO_TYPE)
  await page.fill('[data-testid="create-键名列表"]', 'zero:key')
  await page.fill('[data-testid="create-数据体积"]', '128B')
  await page.click('[data-testid="submit-create"]')
  await page.waitForSelector('[data-testid="row-4"]')
  await context.setOffline(true)
  await page.close()
  const reopened = await context.newPage()
  await reopened.goto(`${BASE}/handoff/storage`, { waitUntil: 'domcontentloaded' })
  await reopened.waitForSelector('[data-testid="handoff-page"]', { timeout: 10000 })
  // 同条件只有一轮 0 条核对
  const basis = await reopened.textContent('[data-testid="deliver-basis"]')
  check('零条场景交付依据为第 1 轮、0 条', /第 1 轮/.test(basis) && /0 条/.test(basis), basis)
  const [download] = await Promise.all([
    reopened.waitForEvent('download'),
    reopened.click('[data-testid="handoff-export"]'),
  ])
  const zeroPath = '/tmp/handoff-zero.csv'
  await download.saveAs(zeroPath)
  const fs = await import('node:fs')
  const csvZero = fs.readFileSync(zeroPath, 'utf8').replace(/\r?\n$/, '')
  const zeroLines = csvZero.split('\n')
  check('零条 CSV 只有表头行', zeroLines.length === 1, csvZero)
  check('零条 CSV 保留原列', /^\uFEFF"id","存储类型","键名列表","数据体积","稿件标识","经手编辑","登记日期","备注","status"/.test(csvZero), zeroLines[0])

  await context.setOffline(false)
  await reopened.setInputFiles('[data-testid="csv-input"]', zeroPath)
  await reopened.click('[data-testid="csv-process"]')
  await reopened.waitForSelector('[data-testid="process-message"]')
  const msg = await reopened.textContent('[data-testid="process-message"]')
  check('零条清单办理不产生确认动作', /为空/.test(msg), msg)
  await reopened.goto(`${BASE}/storage`, { waitUntil: 'networkidle' })
  const status4 = await reopened.getAttribute('[data-testid="row-4"]', 'data-status')
  check('零条交付后新登记仍是草稿', status4 === '草稿', status4)
  await context.close()
}

// ---------- 场景 8：无任何核对留痕的浏览器样本，不能交成零条清单 ----------
{
  const context = await browser.newContext()
  const page = await context.newPage()
  // 页面能打开（只到交班入口），但从未点过查询
  await page.goto(`${BASE}/handoff/storage`, { waitUntil: 'networkidle' })
  await page.waitForSelector('[data-testid="handoff-empty"]')
  const emptyText = await page.textContent('[data-testid="handoff-empty"]')
  check('无资料样本显示缺资料提示', /没有留下任何/.test(emptyText) && /不能交成零条清单/.test(emptyText), emptyText)
  check('无资料样本不出现导出按钮', await page.locator('[data-testid="handoff-export"]').count() === 0)
  check('无资料样本不出现交付依据', await page.locator('[data-testid="handoff-deliver"]').count() === 0)
  await context.close()
}

// ---------- 场景 9：恢复后查询/下载照常，列与状态值不变 ----------
{
  const { context, page } = await freshContextWithStorage()
  await page.click('[data-testid="query"]')
  await page.waitForSelector('[data-testid="last-round"]')
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('[data-testid="export"]')])
  const path = '/tmp/full-export.csv'
  await download.saveAs(path)
  const fs = await import('node:fs')
  const text = fs.readFileSync(path, 'utf8')
  const lines = text.trim().split('\n')
  check('常规导出仍为三条种子记录', lines.length === 4, `${lines.length} 行`)
  check('常规导出行含原状态值', text.includes('草稿') && text.includes('待确认') && text.includes('已确认'), '')
  await context.close()
}

await browser.close()
if (FAILURES.length) {
  console.error(`\n${FAILURES.length} 项失败：${FAILURES.join('；')}`)
  process.exit(1)
}
console.log('\n全部场景通过')
