import type { ModuleMeta } from '@/data/types'

// nav 模块元数据，按需动态导入，不进首屏包。
export const MODULE_META: ModuleMeta = {
    key: "nav",
    name: "导航策略",
    entity: "导航策略",
    desc: "编辑核对目标URL与来源验证后执行确认导航。",
    fields: ["目标URL", "打开方式", "来源验证", "稿件标识", "经手编辑", "登记日期", "备注"],
    statuses: ["草稿", "待确认", "已确认", "已撤回"],
    actions: ["确认导航", "提交确认", "撤回记录"],
    hold: null,
    actionTargets: {"确认导航": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"},
    metrics: ["导航策略总数", "待确认导航策略", "已确认导航策略"],
  }
