import type { ModuleMeta } from '@/data/types'

// worker 模块元数据，按需动态导入，不进首屏包。
export const MODULE_META: ModuleMeta = {
    key: "worker",
    name: "Worker审查",
    entity: "Worker审查",
    desc: "编辑核对Worker脚本与终止条件后执行审查Worker。",
    fields: ["Worker脚本", "消息端口", "终止条件", "稿件标识", "经手编辑", "登记日期", "备注"],
    statuses: ["草稿", "待确认", "已确认", "已撤回"],
    actions: ["审查Worker", "提交确认", "撤回记录"],
    hold: null,
    actionTargets: {"审查Worker": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"},
    metrics: ["Worker审查总数", "待确认Worker审查", "已确认Worker审查"],
  }
