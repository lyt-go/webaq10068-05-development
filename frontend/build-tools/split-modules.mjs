// 一次性迁移脚本（已执行，原 data/modules.ts、data/seed.ts 已删除）：
// 把 MODULES 与 SEED_ROWS 按模块 key 拆成 src/data/modules/* 与 src/data/seeds/*，
// 让路由级代码分割能把非当前模块排除在首屏包外。保留脚本仅为记录迁移方式。
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const dataDir = join(root, 'src', 'data')
const legacyModules = join(dataDir, 'modules.ts')
const legacySeed = join(dataDir, 'seed.ts')
if (!existsSync(legacyModules) || !existsSync(legacySeed)) {
  console.log('旧聚合文件已迁移，跳过拆分（生成物位于 src/data/modules 与 src/data/seeds）')
  process.exit(0)
}

// 扫描容器内部的顶层元素：返回每个顶层 { 或 [ 块，以及它前面的 "key"（若有）。
function topLevelBlocks(source, marker) {
  const start = source.indexOf(marker)
  if (start < 0) throw new Error(`找不到 ${marker}`)
  const closeOf = { '{': '}', '[': ']' }
  const blocks = []
  let i = start
  let key = null
  let depth = 0
  while (i < source.length) {
    const ch = source[i]
    if (ch === '"') {
      const end = source.indexOf('"', i + 1)
      if (depth === 1) key = source.slice(i + 1, end)
      i = end + 1
    } else if (ch === '{' || ch === '[') {
      depth += 1
      if (depth === 2) {
        const stack = [closeOf[ch]]
        let j = i + 1
        for (; j < source.length && stack.length; j += 1) {
          const c = source[j]
          if (c === '{' || c === '[') stack.push(closeOf[c])
          else if (c === stack[stack.length - 1]) stack.pop()
        }
        blocks.push({ key, literal: source.slice(i, j) })
        key = null
        i = j
        depth -= 1
      } else {
        i += 1
      }
    } else if (ch === '}' || ch === ']') {
      depth -= 1
      i += 1
    } else {
      i += 1
    }
  }
  return blocks
}

// ---- modules.ts：顶层是数组，元素是模块对象（key 在对象内部）----
const modulesSource = readFileSync(join(dataDir, 'modules.ts'), 'utf8')
const moduleEntries = new Map()
for (const { literal } of topLevelBlocks(modulesSource, 'export const MODULES')) {
  const match = literal.match(/key:\s*"([^"]+)"/)
  if (match) moduleEntries.set(match[1], literal)
}

const moduleDir = join(dataDir, 'modules')
mkdirSync(moduleDir, { recursive: true })
for (const [key, literal] of moduleEntries) {
  writeFileSync(
    join(moduleDir, `${key}.ts`),
    `import type { ModuleMeta } from '@/data/types'\n\n// ${key} 模块元数据，按需动态导入，不进首屏包。\nexport const MODULE_META: ModuleMeta = ${literal}\n`,
  )
}

// 导航只需要 key 与中文名，单独生成轻量表，避免首屏加载全部模块元数据。
const labels = [...moduleEntries].map(([key, literal]) => {
  const match = literal.match(/name:\s*"([^"]+)"/)
  return `  ${key}: ${JSON.stringify(match ? match[1] : key)},`
})
writeFileSync(
  join(dataDir, 'labels.ts'),
  `// 导航标签轻量表：只放 key 与中文名，完整元数据按需懒加载。\nexport const MODULE_LABELS: Record<string, string> = {\n${labels.join('\n')}\n}\n`,
)
writeFileSync(
  join(moduleDir, 'index.ts'),
  `import type { ModuleMeta } from '@/data/types'

// 仅保留导航所需的轻量清单，完整元数据按模块懒加载。
export const MODULE_KEYS = ${JSON.stringify([...moduleEntries.keys()], null, 2)} as const

const loaders: Record<string, () => Promise<{ MODULE_META: ModuleMeta }>> = {
${[...moduleEntries.keys()].map((key) => `  ${key}: () => import('./${key}'),`).join('\n')}
}

export function loadModuleMeta(key: string): Promise<ModuleMeta> {
  const loader = loaders[key]
  if (!loader) return Promise.reject(new Error(\`没有登记名为 \${key} 的业务模块\`))
  return loader().then((mod) => mod.MODULE_META)
}

export async function loadAllModuleMeta(): Promise<ModuleMeta[]> {
  return Promise.all(MODULE_KEYS.map((key) => loadModuleMeta(key)))
}
`,
)

// ---- seed.ts：顶层是对象，元素是 "key": [ ... ] ----
const seedSource = readFileSync(join(dataDir, 'seed.ts'), 'utf8')
const seedEntries = new Map()
for (const { key, literal } of topLevelBlocks(seedSource, 'export const SEED_ROWS')) {
  if (key) seedEntries.set(key, literal)
}
const seedDir = join(dataDir, 'seeds')
mkdirSync(seedDir, { recursive: true })
for (const [key, arrayLiteral] of seedEntries) {
  writeFileSync(
    join(seedDir, `${key}.ts`),
    `import type { EntryRow } from '@/data/types'\n\n// ${key} 模块示例数据，首次打开该模块时才下载并播种。\nexport const SEED: EntryRow[] = ${arrayLiteral}\n`,
  )
}
writeFileSync(
  join(seedDir, 'index.ts'),
  `import type { EntryRow } from '@/data/types'

// 运营概览需要全量示例数据时才加载整包。
const loaders: Record<string, () => Promise<{ SEED: EntryRow[] }>> = {
${[...seedEntries.keys()].map((key) => `  ${key}: () => import('./${key}'),`).join('\n')}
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
`,
)

console.log(`拆分完成：${moduleEntries.size} 个模块元数据，${seedEntries.size} 份种子数据`)
