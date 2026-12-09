import type { ModuleMeta } from '@/data/types'

// 仅保留导航所需的轻量清单，完整元数据按模块懒加载。
export const MODULE_KEYS = [
  "filtr",
  "domain",
  "script",
  "csp",
  "violation",
  "inject",
  "sandbox",
  "iframe",
  "cookie",
  "redirect",
  "form",
  "storage",
  "worker",
  "eval",
  "nav",
  "protoc",
  "hash",
  "sink"
] as const

const loaders: Record<string, () => Promise<{ MODULE_META: ModuleMeta }>> = {
  filtr: () => import('./filtr'),
  domain: () => import('./domain'),
  script: () => import('./script'),
  csp: () => import('./csp'),
  violation: () => import('./violation'),
  inject: () => import('./inject'),
  sandbox: () => import('./sandbox'),
  iframe: () => import('./iframe'),
  cookie: () => import('./cookie'),
  redirect: () => import('./redirect'),
  form: () => import('./form'),
  storage: () => import('./storage'),
  worker: () => import('./worker'),
  eval: () => import('./eval'),
  nav: () => import('./nav'),
  protoc: () => import('./protoc'),
  hash: () => import('./hash'),
  sink: () => import('./sink'),
}

export function loadModuleMeta(key: string): Promise<ModuleMeta> {
  const loader = loaders[key]
  if (!loader) return Promise.reject(new Error(`没有登记名为 ${key} 的业务模块`))
  return loader().then((mod) => mod.MODULE_META)
}

export async function loadAllModuleMeta(): Promise<ModuleMeta[]> {
  return Promise.all(MODULE_KEYS.map((key) => loadModuleMeta(key)))
}
