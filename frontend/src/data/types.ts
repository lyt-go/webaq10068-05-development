/** 工作台的记录、分页结果与操作回执。 */

export type EntryRow = {
  id: number
  status: string
  pending: boolean
  abnormal: boolean
  [field: string]: string | number | boolean
}

export type ModuleMeta = {
  key: string
  name: string
  entity: string
  desc: string
  fields: string[]
  statuses: string[]
  actions: string[]
  actionTargets: Record<string, string>
  hold?: { action: string; source: string; match_field: string; source_status: string; message: string } | null
  metrics: string[]
}

export type PageResult = {
  items: EntryRow[]
  total: number
  page: number
  size: number
}

export type ActionResult = {
  ok: boolean
  message: string
}

export type OverviewResult = {
  cards: { label: string; value: number }[]
  modules: { name: string; created: number; pending: number; abnormal: number }[]
}

/** 断网交班：一次「查询」按钮触发的核对留痕。 */
export type QueryRound = {
  /** 模块内自增轮次，从 1 开始 */
  round: number
  module: string
  /** 规范化后的查询条件，相同条件用同一个签名归组 */
  signature: string
  filters: Record<string, string>
  /** 核对时刻的 ISO 字符串 */
  checkedAt: string
  /** 核对瞬间的清单快照，断网导出就按这张清单走 */
  items: EntryRow[]
  total: number
}

export type QueryRoundGroup = {
  signature: string
  filters: Record<string, string>
  rounds: QueryRound[]
}
