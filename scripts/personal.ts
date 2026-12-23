import { lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseDocument } from 'yaml'
import { workspaceDirectory } from './workspace.ts'

const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const suffix = '.private.md'
const usage =
  '用法：personal new <笔记本> <短名> | import <笔记本> <短名> <文件.md> | list <笔记本> | search <笔记本> <关键词>'
const template = `## 教材定位

- 书名与版次：
- 章、节、页码：
- 核实状态：待核实
- 公开范围：仅个人使用

## 教材摘录

## 我的理解

## 自拟练习（非官方考题）

- 问题：
- 答案与依据：
`

function read(path: string) {
  const info = lstatSync(path)
  if (!info.isFile() || info.nlink !== 1) throw Error()
  const text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(path))
  if (!text.trim()) throw Error()
  return text
}

// Preserve an existing draft's metadata and body. A private header fails the public schema.
function split(text: string) {
  if (!/^---[ \t]*(?:\r?\n|$)/.test(text))
    return { header: '', body: text, title: '', marked: false }
  const parts = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*\r?\n([\s\S]+)$/.exec(text)
  if (!parts || !parts[2].trim()) throw Error()
  const doc = parseDocument(parts[1])
  if (doc.errors.length || doc.warnings.length) throw Error()
  const title = doc.get('title')
  const marked = doc.get('private') === true
  if (doc.has('private') && !marked) throw Error()
  return {
    header: parts[1] + '\n',
    body: parts[2],
    title: typeof title === 'string' ? title : '',
    marked,
  }
}

function personal([action, book, key, source, ...extra]: string[]) {
  if (!book || !slug.test(book) || extra.length) throw Error(usage)
  const create = action === 'new' || action === 'import'
  if (create) {
    if (!key || !slug.test(key)) throw Error(usage)
    if (action === 'import' ? !source || !/\.md$/i.test(source) : source !== undefined)
      throw Error(usage)
  } else {
    if (source !== undefined) throw Error(usage)
    if (action === 'list' ? key !== undefined : action !== 'search' || !key?.trim())
      throw Error(usage)
  }

  const dir = join(workspaceDirectory('private'), book)
  const info = lstatSync(dir, { throwIfNoEntry: false })
  if ((info && !info.isDirectory()) || lstatSync(join(dir, '.git'), { throwIfNoEntry: false }))
    throw Error()
  if (create) {
    const text = source ? read(source) : '# ' + key + '\n\n' + template
    const { header, body, marked } = split(text)
    const output = marked ? text : '---\nprivate: true\n' + header + '---\n' + body
    if (!split(output).marked) throw Error()
    mkdirSync(dir, { recursive: true, mode: 0o700 })
    const file = key + suffix
    writeFileSync(join(dir, file), output, { flag: 'wx', mode: 0o600 })
    return { book, file }
  }

  const query = key?.trim().toLowerCase()
  const results = []
  for (const file of readdirSync(dir).sort()) {
    if (!file.endsWith(suffix) || !slug.test(file.slice(0, -suffix.length))) continue
    const text = read(join(dir, file))
    const note = split(text)
    if (!note.marked) throw Error()
    if (!query || text.toLowerCase().includes(query)) {
      results.push({ file, title: note.title || note.body.match(/^#[ \t]+(.+)$/m)?.[1] || file })
    }
  }
  return { book, results }
}

try {
  console.log(JSON.stringify(personal(process.argv.slice(2)), null, 2))
} catch (error) {
  console.error(
    error instanceof Error && error.message === usage
      ? usage
      : '无法操作个人笔记。请检查仓库外目录、文件权限、同名冲突和私有标记。',
  )
  process.exitCode = 1
}
