import type { ModuleMeta } from '@/data/types'

// redirect 模块元数据，按需动态导入，不进首屏包。
export const MODULE_META: ModuleMeta = {
    key: "redirect",
    name: "重定向链",
    entity: "重定向链",
    desc: "编辑核对起始URL与跳转次数后执行追踪跳转。",
    fields: ["起始URL", "跳转次数", "最终目标", "稿件标识", "经手编辑", "登记日期", "备注"],
    statuses: ["草稿", "待确认", "已确认", "已撤回"],
    actions: ["追踪跳转", "提交确认", "撤回记录"],
    hold: null,
    actionTargets: {"追踪跳转": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"},
    metrics: ["重定向链总数", "待确认重定向链", "已确认重定向链"],
  }
