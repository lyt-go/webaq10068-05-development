// 一次性改造：domain 里同步 listRows 已改为异步，相关 validate 函数全部转 async。
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const dir = join(root, 'src', 'domain')

for (const file of readdirSync(dir)) {
  if (!file.endsWith('.ts') || file === 'index.ts') continue
  const path = join(dir, file)
  let source = readFileSync(path, 'utf8')
  if (!source.includes('listRows(')) continue
  source = source.replace(
    /export function validate\(values: Record<string, string>\): string\[\]/,
    'export async function validate(values: Record<string, string>): Promise<string[]>',
  )
  source = source.replace(
    /export function validateCrossModule\(values: Record<string, string>\): string\[\]/,
    'export async function validateCrossModule(values: Record<string, string>): Promise<string[]>',
  )
  source = source.replace(/([^a-zA-Z])listRows\(/g, '$1await listRows(')
  writeFileSync(path, source)
  console.log(`已改造 ${file}`)
}
