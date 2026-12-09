import type { EntryRow } from '@/data/types'

// 运营概览需要全量示例数据时才加载整包。
const loaders: Record<string, () => Promise<{ SEED: EntryRow[] }>> = {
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

export function loadSeed(key: string): Promise<EntryRow[]> {
  const loader = loaders[key]
  if (!loader) return Promise.resolve([])
  return loader().then((mod) => mod.SEED)
}

export async function loadAllSeeds(): Promise<Record<string, EntryRow[]>> {
  const result: Record<string, EntryRow[]> = {}
  await Promise.all(
    Object.keys(loaders).map(async (key) => {
      result[key] = await loadSeed(key)
    }),
  )
  return result
}
