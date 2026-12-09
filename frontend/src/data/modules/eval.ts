import type { ModuleMeta } from '@/data/types'

// eval 模块元数据，按需动态导入，不进首屏包。
export const MODULE_META: ModuleMeta = {
    key: "eval",
    name: "eval追踪",
    entity: "eval追踪",
    desc: "编辑核对调用来源与参数预览后执行追踪eval。",
    fields: ["调用来源", "参数预览", "异常处理", "稿件标识", "经手编辑", "登记日期", "备注"],
    statuses: ["草稿", "待确认", "已确认", "已撤回"],
    actions: ["追踪eval", "提交确认", "撤回记录"],
    hold: null,
    actionTargets: {"追踪eval": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"},
    metrics: ["eval追踪总数", "待确认eval追踪", "已确认eval追踪"],
  }
