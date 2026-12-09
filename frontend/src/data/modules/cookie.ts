import type { ModuleMeta } from '@/data/types'

// cookie 模块元数据，按需动态导入，不进首屏包。
export const MODULE_META: ModuleMeta = {
    key: "cookie",
    name: "Cookie策略",
    entity: "Cookie策略",
    desc: "编辑核对站点范围与安全标记后执行确认策略。",
    fields: ["站点范围", "跨站行为", "安全标记", "稿件标识", "经手编辑", "登记日期", "备注"],
    statuses: ["草稿", "待确认", "已确认", "已撤回"],
    actions: ["确认策略", "提交确认", "撤回记录"],
    hold: null,
    actionTargets: {"确认策略": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"},
    metrics: ["Cookie策略总数", "待确认Cookie策略", "已确认Cookie策略"],
  }
