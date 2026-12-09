import type { ModuleMeta } from '@/data/types'

// sink 模块元数据，按需动态导入，不进首屏包。
export const MODULE_META: ModuleMeta = {
    key: "sink",
    name: "污点汇集",
    entity: "污点汇集",
    desc: "编辑核对汇点路径与流经标记后执行汇集污点。",
    fields: ["汇点路径", "来源分支", "流经标记", "稿件标识", "经手编辑", "登记日期", "备注"],
    statuses: ["草稿", "待确认", "已确认", "已撤回"],
    actions: ["汇集污点", "提交确认", "撤回记录"],
    hold: null,
    actionTargets: {"汇集污点": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"},
    metrics: ["污点汇集总数", "待确认污点汇集", "已确认污点汇集"],
  }
