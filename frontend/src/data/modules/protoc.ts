import type { ModuleMeta } from '@/data/types'

// protoc 模块元数据，按需动态导入，不进首屏包。
export const MODULE_META: ModuleMeta = {
    key: "protoc",
    name: "协议检查",
    entity: "协议检查",
    desc: "编辑核对请求URL与证书链后执行检查协议。",
    fields: ["请求URL", "协议版本", "证书链", "稿件标识", "经手编辑", "登记日期", "备注"],
    statuses: ["草稿", "待确认", "已确认", "已撤回"],
    actions: ["检查协议", "提交确认", "撤回记录"],
    hold: null,
    actionTargets: {"检查协议": "已确认", "提交确认": "待确认", "撤回记录": "已撤回"},
    metrics: ["协议检查总数", "待确认协议检查", "已确认协议检查"],
  }
