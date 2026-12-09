import type { EntryRow } from '@/data/types'

export const MODULE = 'sink'
export const ENTITY = '污点汇集'
export const NAME = '污点汇集'
export const OPERATION_TERM = "汇集污点"
export const FIELDS = ["汇点路径", "来源分支", "流经标记", "稿件标识", "经手编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["汇点路径", "来源分支", "流经标记"]
export const STATUS_ORDER = ["草稿", "待确认", "已确认", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"汇集污点": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"}

export async function validate(values: Record<string, string>): Promise<string[]> {
  return REQUIRED_FIELDS.filter((field) => !values[field]?.trim())
}

export function actionTarget(action: string): string | undefined {
  return ACTION_RULES[action]
}

export function domainSnapshot(rows: EntryRow[]) {
  return {
    module: MODULE,
    entity: ENTITY,
    artifact: `${ENTITY}状态记录`,
    count: rows.length,
    abnormal: rows.filter((row) => row.abnormal).length,
    byStatus: Object.fromEntries(
      STATUS_ORDER.map((status) => [status, rows.filter((row) => row.status === status).length]),
    ),
  }
}
