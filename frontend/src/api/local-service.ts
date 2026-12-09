import { allRows, listRows, resetRows, saveRows } from '@/data/local-store'
import { loadAllModuleMeta, loadModuleMeta } from '@/data/modules'
import { recordQueryRound } from '@/data/query-rounds'
import type {
  ActionResult,
  EntryRow,
  ModuleMeta,
  OverviewResult,
  PageResult,
  QueryRound,
} from '@/data/types'
import { loadDomain } from '@/domain'

// 会写进数据的「往回走」动作：命中就把这条记录标成异常态，看板上能一眼看出来。
const NEGATIVE_ACTIONS = ['撤回', '撤销', '作废', '拒绝', '驳回', '停用', '忽略', '下线', '回滚']

export async function moduleMeta(key: string): Promise<ModuleMeta> {
  return loadModuleMeta(key)
}

export function filterRows(rows: EntryRow[], filters: Record<string, string>): EntryRow[] {
  const pairs = Object.entries(filters).filter(([, value]) => value.trim() !== '')
  if (pairs.length === 0) {
    return rows
  }
  return rows.filter((row) =>
    pairs.every(([field, value]) => String(row[field] ?? '').includes(value.trim())),
  )
}

export async function listEntries(
  key: string,
  filters: Record<string, string> = {},
): Promise<PageResult> {
  const matched = filterRows(await listRows(key), filters)
  return { items: matched, total: matched.length, page: 1, size: matched.length }
}

// 值班人点「查询」时调用：除返回匹配结果，还把本次核对留痕，供断网交班复核。
export async function queryEntries(
  key: string,
  filters: Record<string, string> = {},
): Promise<{ page: PageResult; round: QueryRound }> {
  const page = await listEntries(key, filters)
  const round = recordQueryRound(key, filters, page.items)
  return { page, round }
}

export async function createEntry(key: string, values: Record<string, string>): Promise<ActionResult> {
  const meta = await moduleMeta(key)
  const missing = await (await loadDomain(key)).validate(values)
  if (missing.length) {
    return { ok: false, message: `缺少必填字段：${missing.join('、')}` }
  }
  const rows = await listRows(key)
  const id = Math.max(0, ...rows.map((row) => Number(row.id) || 0)) + 1
  const entry: EntryRow = {
    id,
    ...Object.fromEntries(meta.fields.map((field) => [field, values[field]?.trim() ?? ''])),
    status: meta.statuses[0],
    pending: true,
    abnormal: false,
  }
  await saveRows(key, [...rows, entry])
  return { ok: true, message: `${meta.entity}已登记` }
}

export async function runAction(key: string, id: number, action: string): Promise<ActionResult> {
  const meta = await moduleMeta(key)
  const target = (await loadDomain(key)).actionTarget(action)
  if (!target) {
    return { ok: false, message: `${meta.entity}没有登记「${action}」这个动作` }
  }
  const rows = await listRows(key)
  const index = rows.findIndex((row) => Number(row.id) === id)
  if (index < 0) {
    return { ok: false, message: `没有找到编号为 ${id} 的${meta.entity}` }
  }
  const hold = meta.hold
  if (hold && action === hold.action) {
    const link = rows[index][hold.match_field]
    const sourceRows = await listRows(hold.source)
    if (!link || sourceRows.some(row => row[hold.match_field] === link && row.status === hold.source_status)) {
      return { ok: false, message: hold.message }
    }
  }
  const lastStatus = meta.statuses[meta.statuses.length - 1]
  const updated: EntryRow = {
    ...rows[index],
    status: target,
    pending: target !== lastStatus && target !== '已确认',
    abnormal: NEGATIVE_ACTIONS.some((verb) => action.startsWith(verb)),
  }
  const next = [...rows]
  next[index] = updated
  await saveRows(key, next)
  return { ok: true, message: `${meta.entity}已${action}，当前状态「${target}」` }
}

export async function resetModule(key: string): Promise<PageResult> {
  await resetRows(key)
  return listEntries(key)
}

export function csvCell(value: unknown): string {
  let text = value === null || value === undefined ? '' : String(value)
  if (/^[=+@-]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

function buildCsv(meta: ModuleMeta, rows: EntryRow[]): string {
  const header = ['id', ...meta.fields, 'status']
  const lines = [header.map(csvCell).join(',')]
  for (const row of rows) {
    lines.push([row.id, ...meta.fields.map((field) => row[field] ?? ''), row.status].map(csvCell).join(','))
  }
  return `\uFEFF${lines.join('\n')}`
}

export async function exportEntries(
  key: string,
  filters: Record<string, string> = {},
): Promise<{ filename: string; content: string }> {
  const meta = await moduleMeta(key)
  const rows = filterRows(await listRows(key), filters)
  return { filename: `${meta.key}.csv`, content: buildCsv(meta, rows) }
}

// 断网交班导出：直接用某一轮核对留下的快照，不重新查询、不改动筛选词。
export function exportRound(
  meta: ModuleMeta,
  round: QueryRound,
): { filename: string; content: string } {
  return { filename: `${meta.key}.csv`, content: buildCsv(meta, round.items) }
}

export async function downloadEntries(key: string, filters: Record<string, string> = {}): Promise<void> {
  const { filename, content } = await exportEntries(key, filters)
  downloadText(filename, content)
}

export function downloadText(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  document.body.removeChild(anchor)
  URL.revokeObjectURL(url)
}

// 接班人恢复网络后，用首次下载的交班 CSV 回到存储审计办理：
// 只对清单里出现的原编号执行「审计存储」，清单里没有的记录保持原状（零条清单即全部维持草稿）。
export async function processHandoffCsv(
  key: string,
  content: string,
): Promise<ActionResult & { confirmedIds: number[] }> {
  const meta = await moduleMeta(key)
  const rows = parseCsv(content)
  if (!rows.length) {
    return { ok: false, message: '交班清单为空，未办理任何记录', confirmedIds: [] }
  }
  const header = Object.keys(rows[0])
  const expected = ['id', ...meta.fields, 'status']
  const sameColumns =
    header.length === expected.length && expected.every((column, index) => header[index] === column)
  if (!sameColumns) {
    return { ok: false, message: 'CSV 列与存储审计清单不一致，已拒绝办理', confirmedIds: [] }
  }
  const action = meta.actions.find((item) => item === '审计存储')
  if (!action) {
    return { ok: false, message: '存储审计没有可办理的动作', confirmedIds: [] }
  }
  const current = await listRows(key)
  const confirmedIds: number[] = []
  for (const row of rows) {
    const id = Number(row.id)
    const target = current.find((item) => Number(item.id) === id)
    if (!target || target.status === '已确认') continue
    const result = await runAction(key, id, action)
    if (result.ok) confirmedIds.push(id)
  }
  return {
    ok: true,
    message: confirmedIds.length
      ? `已按交班清单对编号 ${confirmedIds.join('、')} 执行审计存储`
      : '清单内记录均已确认，无需重复办理',
    confirmedIds,
  }
}

// 最小 CSV 解析：支持双引号包裹、引号转义与 BOM，列名保持原 CSV 列。
export function parseCsv(content: string): Record<string, string>[] {
  const text = content.replace(/^\uFEFF/, '')
  const records: string[][] = []
  let field = ''
  let row: string[] = []
  let quoted = false
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i += 1
        } else {
          quoted = false
        }
      } else {
        field += ch
      }
    } else if (ch === '"') {
      quoted = true
    } else if (ch === ',') {
      row.push(field)
      field = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1
      row.push(field)
      records.push(row)
      field = ''
      row = []
    } else {
      field += ch
    }
  }
  if (field !== '' || row.length) {
    row.push(field)
    records.push(row)
  }
  const [header, ...body] = records.filter((item) => item.length > 1 || item[0] !== '')
  if (!header) return []
  return body.map((cells) =>
    Object.fromEntries(header.map((column, index) => [column, cells[index] ?? ''])),
  )
}

export async function loadOverview(): Promise<OverviewResult> {
  const [rows, metas] = await Promise.all([allRows(), loadAllModuleMeta()])
  const modules = metas.map((meta) => {
    const entries = rows[meta.key] ?? []
    return {
      name: meta.name,
      created: entries.length,
      pending: entries.filter((row) => row.pending).length,
      abnormal: entries.filter((row) => row.abnormal).length,
    }
  })
  const cards = [
    { label: '业务模块', value: modules.length },
    { label: '登记总量', value: modules.reduce((sum, item) => sum + item.created, 0) },
    { label: '待处理', value: modules.reduce((sum, item) => sum + item.pending, 0) },
    { label: '异常量', value: modules.reduce((sum, item) => sum + item.abnormal, 0) },
  ]
  return { cards, modules }
}
