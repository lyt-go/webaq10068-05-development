import type { ModuleMeta } from '@/data/types'

// script 模块元数据，按需动态导入，不进首屏包。
export const MODULE_META: ModuleMeta = {
    key: "script",
    name: "脚本标签",
    entity: "脚本标签",
    desc: "编辑核对标签来源与哈希校验后执行确认标签。",
    fields: ["标签来源", "脚本摘要", "哈希校验", "稿件标识", "经手编辑", "登记日期", "备注"],
    statuses: ["草稿", "待确认", "已确认", "已撤回"],
    actions: ["确认标签", "提交确认", "撤回记录"],
    hold: null,
    actionTargets: {"确认标签": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"},
    metrics: ["脚本标签总数", "待确认脚本标签", "已确认脚本标签"],
  }
