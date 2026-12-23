import {
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from 'node:fs'
import { basename, dirname, join, resolve, sep } from 'node:path'
import { homedir } from 'node:os'
import { createHash } from 'node:crypto'
import { stringify } from 'yaml'

const hash = (value: string) => createHash('sha256').update(value).digest('hex').slice(0, 12)
const stat = (path: string) => lstatSync(path, { throwIfNoEntry: false })
const inside = (path: string, root: string) => path === root || path.startsWith(root + sep)

// Resolve existing ancestors without creating anything during a preview.
function outputDirectory() {
  const home = resolve(process.env.ZHIMAI_HOME || join(homedir(), 'ZhiMai'))
  let parent = home
  while (!stat(parent)) parent = dirname(parent)
  const dir = join(realpathSync(parent), home.slice(parent.length), 'drafts')
  if (stat(dir)?.isSymbolicLink()) throw Error('草稿目录不能是符号链接')
  const root = realpathSync(join(import.meta.dirname, '..'))
  if (inside(dir, root)) throw Error('请把草稿目录放在项目仓库之外')
  for (let p = dir; p !== dirname(p); p = dirname(p)) {
    if (stat(join(p, '.git'))) throw Error('草稿目录不能位于 Git 仓库内')
  }
  return dir
}

function readBody(path: string) {
  const raw = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(path))
  if (!raw.trim()) throw Error('正文为空')
  if (/^---[ \t]*(?:\r?\n|$)/.test(raw)) throw Error('已有 YAML 文件头')
  return raw
}

function save(target: string, id: string, raw: string) {
  const title = raw.match(/^#[ \t]+(.+)$/m)?.[1] || id
  const meta = stringify({ id, title, summary: '', sources: [] })
  mkdirSync(dirname(target), { recursive: true, mode: 0o700 })
  writeFileSync(target, '---\n' + meta + '---\n' + raw, { flag: 'wx', mode: 0o600 })
}

function single(source: string, id: string, dir: string) {
  if (!stat(source)?.isFile()) throw Error('请选择普通 Markdown 文件')
  const raw = readBody(source)
  const target = join(dir, id + '-' + hash(raw) + '.md')
  const existing = stat(target)
  if (existing && !existing.isFile()) throw Error('草稿目标已被占用')
  if (!existing) {
    save(target, id, raw)
    console.log('已生成待审核草稿。补齐摘要、核对来源与授权后再手动发布。')
  } else console.log('同一版本已有草稿，保留之前的编辑。')
  console.log(target)
}

function collect(inputs: string[], dir: string) {
  const files = new Set<string>()
  const visited = new Set<string>()
  function visit(input: string) {
    const info = lstatSync(input)
    if (info.isSymbolicLink()) throw Error('不接受符号链接：' + input)
    const path = realpathSync(input)
    if (inside(path, dir)) throw Error('不能将草稿目录作为输入')
    if (info.isFile() && /\.md$/i.test(path)) {
      files.add(path)
      return
    }
    if (!info.isDirectory()) throw Error('请选择 Markdown 文件或目录：' + input)
    if (visited.has(path)) return
    visited.add(path)
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const child = join(path, entry.name)
      if (entry.name.startsWith('.') || child === dir) continue
      if (entry.isDirectory() || (entry.isFile() && /\.md$/i.test(entry.name))) visit(child)
    }
  }
  for (const input of inputs) visit(input)
  return [...files].sort()
}

function batch(inputs: string[], dir: string, write: boolean) {
  const files = collect(inputs, dir)
  // Index original versions by filename. Never read or replace edited drafts.
  const versions = new Map<string, string>()
  const ids = new Set<string>()
  for (const entry of stat(dir) ? readdirSync(dir, { withFileTypes: true }) : []) {
    const match = /^([a-z0-9-]+)-([a-f0-9]{12})\.md$/.exec(entry.name)
    if (!entry.isFile() || !match) continue
    ids.add(match[1])
    versions.set(match[2], entry.name)
  }

  const results = files.map((source) => {
    let raw: string
    try {
      raw = readBody(source)
    } catch (error) {
      return { source, status: 'skipped', reason: (error as Error).message }
    }
    const stem =
      basename(source)
        .slice(0, -3)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 48)
        .replace(/^-|-$/g, '') || 'note'
    const id = stem + '-' + hash(source)
    const signature = hash(raw)
    const name = id + '-' + signature + '.md'
    const target = join(dir, name)
    const existing = stat(target)
    if (existing)
      return { source, id, target, status: existing.isFile() ? 'unchanged' : 'conflict' }
    const duplicate = versions.get(signature)
    if (duplicate) return { source, id, status: 'duplicate', target: join(dir, duplicate) }
    const status = ids.has(id) ? 'update' : 'new'
    if (write) save(target, id, raw)
    versions.set(signature, name)
    return { source, id, target, status }
  })
  console.log(JSON.stringify({ mode: write ? 'write' : 'preview', results }, null, 2))
  if (results.some((r) => r.status === 'conflict' || r.status === 'skipped')) process.exitCode = 1
}

const args = process.argv.slice(2)
if (args[0] === '--batch') {
  const write = args.includes('--write')
  const inputs = args.slice(1).filter((arg) => arg !== '--write')
  if (!inputs.length || inputs.some((arg) => arg.startsWith('-')))
    throw Error('用法：npm run draft -- --batch <文件或目录> ... [--write]')
  batch(inputs, outputDirectory(), write)
} else {
  const [source, id] = args
  if (args.length !== 2 || !/\.md$/i.test(source) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))
    throw Error('用法：npm run draft -- <笔记.md> <英文短名>')
  single(source, id, outputDirectory())
}
