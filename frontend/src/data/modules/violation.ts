import type { ModuleMeta } from '@/data/types'

// violation 模块元数据，按需动态导入，不进首屏包。
export const MODULE_META: ModuleMeta = {
    key: "violation",
    name: "违规事件",
    entity: "违规事件",
    desc: "编辑核对受侵资源与违规类型后执行记录违规。",
    fields: ["受侵资源", "违规类型", "发生时刻", "稿件标识", "经手编辑", "登记日期", "备注"],
    statuses: ["草稿", "待确认", "已确认", "已撤回"],
    actions: ["记录违规", "提交确认", "撤回记录"],
    hold: null,
    actionTargets: {"记录违规": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"},
    metrics: ["违规事件总数", "待确认违规事件", "已确认违规事件"],
  }
