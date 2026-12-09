import type { ModuleMeta } from '@/data/types'

// csp 模块元数据，按需动态导入，不进首屏包。
export const MODULE_META: ModuleMeta = {
    key: "csp",
    name: "CSP策略",
    entity: "CSP策略",
    desc: "编辑核对策略名称与报告端点后执行部署策略。",
    fields: ["策略名称", "允许来源", "报告端点", "稿件标识", "经手编辑", "登记日期", "备注"],
    statuses: ["草稿", "待确认", "已确认", "已撤回"],
    actions: ["部署策略", "提交确认", "撤回记录"],
    hold: null,
    actionTargets: {"部署策略": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"},
    metrics: ["CSP策略总数", "待确认CSP策略", "已确认CSP策略"],
  }
