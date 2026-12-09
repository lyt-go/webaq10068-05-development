import type { ModuleMeta } from '@/data/types'

// storage 模块元数据，按需动态导入，不进首屏包。
export const MODULE_META: ModuleMeta = {
    key: "storage",
    name: "存储审计",
    entity: "存储审计",
    desc: "编辑核对存储类型与数据体积后执行审计存储。",
    fields: ["存储类型", "键名列表", "数据体积", "稿件标识", "经手编辑", "登记日期", "备注"],
    statuses: ["草稿", "待确认", "已确认", "已撤回"],
    actions: ["审计存储", "提交确认", "撤回记录"],
    hold: null,
    actionTargets: {"审计存储": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"},
    metrics: ["存储审计总数", "待确认存储审计", "已确认存储审计"],
  }
