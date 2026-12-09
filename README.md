# 脚本拦截看板

登记跨域脚本拦截规则，核对启用前后的请求过滤及安全风险处置。

界面使用 Vue 3 + Vite + TypeScript。业务数据由
`frontend/src/data/` 下的本地数据层提供：首次打开用示例数据播种，之后的登记、筛选与状态流转
结果都持久化在浏览器 `localStorage` 里，刷新或重开浏览器都还在。dev server 已关掉自动打开页面，
启动后按终端打印的地址手工打开。

## 断网交班（存储审计）

值班人每点一次「查询」，数据层都会把这一轮核对结果（条件、时刻、清单快照、条数）留痕到
`localStorage`（`src/data/query-rounds.ts`），同一查询条件按轮次接续编号：

- 同条件先核对出 0 条、另一窗口新增记录后再核对出 1 条，两轮留痕都会保留并在
  「断网交班 · 查询结果复核」面板区分展示；没有任何核对留痕的浏览器只显示缺资料提示，
  不会把缺少资料交成零条清单。
- 另一窗口的登记通过 `storage` 事件同步到本窗口内存缓存，避免旧窗口一直读到旧快照。
- 断网重开：`public/sw.js` 在首次打开时缓存同域脚本/样式并对导航请求回退到外壳，
  清空 HTTP 缓存后离线仍能从原入口进入工作台与 `/handoff/storage` 交班入口。
- 接班人在交班入口点一次「按交班轮次导出」：不改筛选词、不重新查询、不手动选轮次，
  始终依据最近一轮已核对快照导出，页面会注明依据的轮次与条数，CSV 与该轮清单一致。
- 恢复网络后用首次下载的 CSV 办理：只对清单里的原编号执行「审计存储」（零条清单不动任何草稿，
  一条清单只确认清单内编号），CSV 仍保持原 `id,字段…,status` 列与状态值。

## 首屏体积

模块元数据（`src/data/modules/`）、示例数据（`src/data/seeds/`）与领域逻辑（`src/domain/`）
均按模块 key 懒加载，路由组件同样动态导入，并以一个自写的轻量路由替代 vue-router。
空缓存 Chromium 首次打开 gzip 生产版 `/storage`，到查询按钮可用时脚本响应正文总量
约 39 KB（预算 45000 B，基线为 52430 B）。`build-tools/` 下保留了一次性迁移脚本与
Playwright 端到端验证（`e2e.mjs`、`e2e-offline.mjs`）。

## 目录结构

```text
.
├── frontend/                 Vue 3 + Vite + TypeScript 前端（唯一运行单元）
│   ├── src/views/WorkbenchView.vue   全部模块共享工作台（查询留痕入口）
│   ├── src/views/HandoffView.vue     存储审计断网交班入口 /handoff/storage
│   ├── src/views/HandoffPanel.vue    查询轮次复核面板（两个视图共用）
│   ├── src/domain/           每个模块独立数据计算与状态逻辑（按需懒加载）
│   ├── src/api/local-service.ts   异步列表、筛选、动作流转、交班导出与 CSV 办理
│   ├── src/data/modules/     模块元数据，按 key 拆分懒加载
│   ├── src/data/seeds/       示例数据，按 key 拆分懒加载
│   ├── src/data/query-rounds.ts   查询核对轮次留痕
│   ├── src/data/local-store.ts    localStorage 持久化与跨窗口 storage 同步
│   ├── src/router/index.ts   轻量 history 路由（RouterLink/RouterView）
│   ├── public/sw.js          离线缓存 Service Worker
│   ├── build-tools/          一次性迁移脚本与 Playwright 端到端验证
│   └── vite.config.ts        dev server 配置（open: false，无 /api 代理）
├── .gitignore
└── docker-compose.yml
```

## 启动

```bash
cd frontend
npm ci
npm run dev
```

前端默认监听 `http://127.0.0.1:5173/`，dev server 不会自动打开浏览器，需要自己访问。

生产构建：

```bash
cd frontend
npm run build
```

## 业务模块

| 模块 | 目录 | 业务对象 | 主要字段 |
| --- | --- | --- | --- |
| 拦截规则 | `filtr` | 拦截规则 | 规则名称、匹配模式、生效范围 |
| 跨域白名单 | `domain` | 跨域白名单 | 域名、通配范围、协议限制 |
| 脚本标签 | `script` | 脚本标签 | 标签来源、脚本摘要、哈希校验 |
| CSP策略 | `csp` | CSP策略 | 策略名称、允许来源、报告端点 |
| 违规事件 | `violation` | 违规事件 | 受侵资源、违规类型、发生时刻 |
| 注入检测 | `inject` | 注入检测 | 检测规则、目标元素、检测时刻 |
| 沙箱隔离 | `sandbox` | 沙箱隔离 | 隔离标识、宿主页面、隔离等级 |
| 内嵌框架 | `iframe` | 内嵌框架 | 框架来源、权限声明、嵌套深度 |
| Cookie策略 | `cookie` | Cookie策略 | 站点范围、跨站行为、安全标记 |
| 重定向链 | `redirect` | 重定向链 | 起始URL、跳转次数、最终目标 |
| 表单提交 | `form` | 表单提交 | 表单编号、提交目标、字段加密 |
| 存储审计 | `storage` | 存储审计 | 存储类型、键名列表、数据体积 |
| Worker审查 | `worker` | Worker审查 | Worker脚本、消息端口、终止条件 |
| eval追踪 | `eval` | eval追踪 | 调用来源、参数预览、异常处理 |
| 导航策略 | `nav` | 导航策略 | 目标URL、打开方式、来源验证 |
| 协议检查 | `protoc` | 协议检查 | 请求URL、协议版本、证书链 |
| 资源哈希 | `hash` | 资源哈希 | 资源路径、算法名称、哈希数值 |
| 污点汇集 | `sink` | 污点汇集 | 汇点路径、来源分支、流经标记 |

## 约定

- 所有模块共享 `frontend/src/views/WorkbenchView.vue`，读写统一走异步的
  `frontend/src/api/local-service.ts`；存储审计另有 `HandoffView.vue` 交班入口。
- 字段、状态、动作与流转目标在 `frontend/src/data/modules/<key>.ts`；示例数据在
  `frontend/src/data/seeds/<key>.ts`，均按模块懒加载。
- 状态流转由 `local-service.ts` 统一落盘，模块级字段校验和动作规则在
  `frontend/src/domain/<模块>.ts`，共享页面不写业务判断。
- 想回到初始数据：清掉浏览器里 `script-guard-desk:entries` 这一项，或调用 `resetModule(模块)`；
  清除 `script-guard-desk:rounds:<模块>` 可同时清掉交班核对留痕。
