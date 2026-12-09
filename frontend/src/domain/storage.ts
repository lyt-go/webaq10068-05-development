import type { EntryRow } from '@/data/types'

export const MODULE = 'storage'
export const ENTITY = '存储审计'
export const NAME = '存储审计'
export const OPERATION_TERM = "审计存储"
export const FIELDS = ["存储类型", "键名列表", "数据体积", "稿件标识", "经手编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["存储类型", "键名列表", "数据体积"]
export const STATUS_ORDER = ["草稿", "待确认", "已确认", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"审计存储": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"}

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
