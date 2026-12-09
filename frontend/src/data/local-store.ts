import { loadAllSeeds, loadSeed } from './seeds'
import type { EntryRow } from './types'

// 本地持久化：数据放在 localStorage 里，刷新、关掉再打开都还在。
// 示例数据按模块懒加载，只有真正打开的模块才会下载对应种子包。
const STORAGE_KEY = 'script-guard-desk:entries'

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

let cache: Record<string, EntryRow[]> | null = null
let stored: Record<string, EntryRow[]> | null = null

// 另一窗口登记/改动后，本窗口的内存缓存要立即让位于 localStorage 里的新数据，
// 否则同条件再核对只会拿到旧快照（值班场景里的「旧窗口永远 0 条」）。
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return
    stored = null
    if (!event.newValue) {
      cache = null
      return
    }
    try {
      const next = JSON.parse(event.newValue) as Record<string, EntryRow[]>
      if (cache) {
        for (const [key, rows] of Object.entries(next)) {
          cache[key] = clone(rows)
        }
      }
    } catch {
      cache = null
    }
  })
}

function readStored(): Record<string, EntryRow[]> {
  if (stored !== null) return stored
  if (typeof window === 'undefined' || !window.localStorage) {
    stored = {}
    return stored
  }
  const raw = window.localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    stored = {}
    return stored
  }
  try {
    stored = JSON.parse(raw) as Record<string, EntryRow[]>
  } catch {
    stored = {}
  }
  return stored
}

function persist(): void {
  if (cache && typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cache))
  }
}

// 首次访问某个模块：localStorage 里没有这个 key 时，用该模块的示例数据播种。
export async function listRows(key: string): Promise<EntryRow[]> {
  if (cache === null) cache = {}
  if (!(key in cache)) {
    const saved = readStored()[key]
    cache[key] = saved ? clone(saved) : clone(await loadSeed(key))
    persist()
  }
  return cache[key]
}

export async function saveRows(key: string, rows: EntryRow[]): Promise<void> {
  if (cache === null) cache = {}
  cache[key] = rows
  persist()
}

export async function resetRows(key: string): Promise<EntryRow[]> {
  const rows = clone(await loadSeed(key))
  await saveRows(key, rows)
  return rows
}

// 运营概览用：一次性把全部模块的种子与本地改动合并起来。
export async function allRows(): Promise<Record<string, EntryRow[]>> {
  const [seeds, saved] = await Promise.all([loadAllSeeds(), Promise.resolve(readStored())])
  const result: Record<string, EntryRow[]> = {}
  for (const key of Object.keys(seeds)) {
    result[key] = key in saved ? clone(saved[key]) : clone(seeds[key])
  }
  return result
}

export function storageKey(): string {
  return STORAGE_KEY
}
