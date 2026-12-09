// 领域逻辑按模块懒加载：打开哪个模块才下载哪个 domain 文件。
export type DomainModule = {
  validate(values: Record<string, string>): Promise<string[]>
  actionTarget(action: string): string | undefined
}

const loaders: Record<string, () => Promise<DomainModule>> = {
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

export function loadDomain(key: string): Promise<DomainModule> {
  const loader = loaders[key]
  if (!loader) return Promise.reject(new Error(`没有登记名为 ${key} 的本地领域模块`))
  return loader()
}
