import { lstatSync, readdirSync, readFileSync } from 'node:fs'
import { covers } from '../src/lib/covers.ts'
import { join } from 'node:path'

const reserved = new Set(['private', 'drafts', 'raw'])
const assets = new Set([...covers.map((name) => name + '.webp'), 'mark.svg'])

function directory(path: string) {
  if (!lstatSync(path).isDirectory()) throw Error('公开目录不能使用符号链接')
}

function files(dir: string, ext: string, nested: boolean): string[] {
  directory(dir)
  const paths: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name)
    const name = entry.name.toLowerCase()
    if (entry.isSymbolicLink() || reserved.has(name) || name.endsWith('.private.md'))
      throw Error('公开内容中发现个人目录、私有文件或链接，请移出仓库')
    if (entry.name.startsWith('.')) continue
    if (nested && entry.isDirectory()) paths.push(...files(path, ext, true))
    if (entry.isFile() && entry.name.endsWith(ext)) {
      if (lstatSync(path).nlink !== 1) throw Error('公开文件不能使用硬链接')
      paths.push(path)
    }
  }
  return paths
}

function publicPaths(root: string) {
  const content = join(root, 'content')
  directory(content)
  return {
    notes: files(join(content, 'notes'), '.md', true),
    topics: files(join(content, 'topics'), '.yaml', false),
  }
}

// Astro copies public/ verbatim, including files ignored by Git.
export function checkPublicInputs(root = '.') {
  publicPaths(root)
  const dir = join(root, 'public')
  directory(dir)
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile() || !assets.has(entry.name) || lstatSync(join(dir, entry.name)).nlink !== 1)
      throw Error('public 中存在未经登记的文件或链接，请核对静态资源')
  }
}

export function readLibrary() {
  const paths = publicPaths('.')
  const read = (list: string[]) =>
    Object.fromEntries(list.map((path) => [path, readFileSync(path, 'utf8')]))
  return { notes: read(paths.notes), topics: read(paths.topics) }
}
