import type { ModuleMeta } from '@/data/types'

// filtr 模块元数据，按需动态导入，不进首屏包。
export const MODULE_META: ModuleMeta = {
    key: "filtr",
    name: "拦截规则",
    entity: "拦截规则",
    desc: "编辑核对规则名称与匹配模式后执行启用规则。",
    fields: ["规则名称", "匹配模式", "生效范围", "稿件标识", "经手编辑", "登记日期", "备注"],
    statuses: ["草稿", "待确认", "已确认", "已撤回"],
    actions: ["启用规则", "提交确认", "撤回记录"],
    hold: null,
    actionTargets: {"启用规则": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"},
    metrics: ["拦截规则总数", "待确认拦截规则", "已确认拦截规则"],
  }
