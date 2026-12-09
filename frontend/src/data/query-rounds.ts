import type { EntryRow, QueryRound, QueryRoundGroup } from './types'

// 断网交班留痕：每次点击「查询」都落一轮核对结果，按模块独立存放。
// 数据只在本机 localStorage，离线重开工作台仍能读出每一轮核对了什么。
function keyOf(module: string): string {
  return `script-guard-desk:rounds:${module}`
}

function normalize(filters: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {}
  for (const [field, value] of Object.entries(filters)) {
    const text = value.trim()
    if (text) result[field] = text
  }
  return result
}

export function signatureOf(filters: Record<string, string>): string {
  const normalized = normalize(filters)
  return JSON.stringify(
    Object.keys(normalized)
      .sort()
      .map((field) => [field, normalized[field]]),
  )
}

function readRounds(module: string): QueryRound[] {
  if (typeof window === 'undefined' || !window.localStorage) return []
  try {
    const raw = window.localStorage.getItem(keyOf(module))
    return raw ? (JSON.parse(raw) as QueryRound[]) : []
  } catch {
    return []
  }
}

function writeRounds(module: string, rounds: QueryRound[]): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(keyOf(module), JSON.stringify(rounds))
  }
}

// 记录一次核对：相同条件轮次接续编号，不同条件各自从第 1 轮开始。
export function recordQueryRound(
  module: string,
  filters: Record<string, string>,
  items: EntryRow[],
): QueryRound {
  const normalized = normalize(filters)
  const signature = signatureOf(normalized)
  const rounds = readRounds(module)
  const sameCondition = rounds.filter((item) => item.signature === signature)
  const round: QueryRound = {
    round: sameCondition.length + 1,
    module,
    signature,
    filters: normalized,
    checkedAt: new Date().toISOString(),
    items: JSON.parse(JSON.stringify(items)) as EntryRow[],
    total: items.length,
  }
  writeRounds(module, [...rounds, round])
  return round
}

export function listQueryRounds(module: string): QueryRound[] {
  return readRounds(module)
}

// 按查询条件归组，组内按轮次排序；接班人一眼能区分 0 条、1 条与无资料三种状态。
export function groupQueryRounds(module: string): QueryRoundGroup[] {
  const groups = new Map<string, QueryRoundGroup>()
  for (const round of readRounds(module)) {
    const existing = groups.get(round.signature)
    if (existing) existing.rounds.push(round)
    else groups.set(round.signature, { signature: round.signature, filters: round.filters, rounds: [round] })
  }
  return [...groups.values()].map((group) => ({
    ...group,
    rounds: group.rounds.sort((a, b) => a.round - b.round),
  }))
}
