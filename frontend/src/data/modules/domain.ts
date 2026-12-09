import type { ModuleMeta } from '@/data/types'

// domain 模块元数据，按需动态导入，不进首屏包。
export const MODULE_META: ModuleMeta = {
    key: "domain",
    name: "跨域白名单",
    entity: "跨域白名单",
    desc: "编辑核对域名与通配范围后执行登记白名单。",
    fields: ["域名", "通配范围", "协议限制", "稿件标识", "经手编辑", "登记日期", "备注"],
    statuses: ["草稿", "待确认", "已确认", "已撤回"],
    actions: ["登记白名单", "提交确认", "撤回记录"],
    hold: null,
    actionTargets: {"登记白名单": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"},
    metrics: ["跨域白名单总数", "待确认跨域白名单", "已确认跨域白名单"],
  }
