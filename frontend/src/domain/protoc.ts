import type { EntryRow } from '@/data/types'

export const MODULE = 'protoc'
export const ENTITY = '协议检查'
export const NAME = '协议检查'
export const OPERATION_TERM = "检查协议"
export const FIELDS = ["请求URL", "协议版本", "证书链", "稿件标识", "经手编辑", "登记日期", "备注"]
export const REQUIRED_FIELDS = ["请求URL", "协议版本", "证书链"]
export const STATUS_ORDER = ["草稿", "待确认", "已确认", "已撤回"]
export const ACTION_RULES: Record<string, string> = {"检查协议": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"}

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
