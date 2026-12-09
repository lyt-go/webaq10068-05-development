import type { ModuleMeta } from '@/data/types'

// sandbox 模块元数据，按需动态导入，不进首屏包。
export const MODULE_META: ModuleMeta = {
    key: "sandbox",
    name: "沙箱隔离",
    entity: "沙箱隔离",
    desc: "编辑核对隔离标识与隔离等级后执行确认隔离。",
    fields: ["隔离标识", "宿主页面", "隔离等级", "稿件标识", "经手编辑", "登记日期", "备注"],
    statuses: ["草稿", "待确认", "已确认", "已撤回"],
    actions: ["确认隔离", "提交确认", "撤回记录"],
    hold: null,
    actionTargets: {"确认隔离": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"},
    metrics: ["沙箱隔离总数", "待确认沙箱隔离", "已确认沙箱隔离"],
  }
