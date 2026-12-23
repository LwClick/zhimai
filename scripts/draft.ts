import { readFileSync, writeFileSync, mkdirSync, existsSync, realpathSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { homedir } from 'node:os'
import { createHash } from 'node:crypto'
import { stringify } from 'yaml'

// Only read the one file explicitly selected by the author. No network or Git writes.
const [source, id] = process.argv.slice(2)
if (!source || !/\.md$/i.test(source) || !id || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))
  throw Error('用法：npm run draft -- <笔记.md> <英文短名>')
const raw = readFileSync(source, 'utf8').replace(/^\uFEFF/, '')
if (!raw.trim() || /^---\s*\r?\n/.test(raw))
  throw Error('仅接收没有 YAML 文件头的非空 Markdown 正文')
const signature = createHash('sha256').update(raw).digest('hex').slice(0, 12)
const title = raw.match(/^#\s+(.+)$/m)?.[1] || id
const dir = join(process.env.ZHIMAI_HOME || join(homedir(), 'ZhiMai'), 'drafts')
const root = realpathSync(resolve('.'))
mkdirSync(dir, { recursive: true, mode: 0o700 })
if (realpathSync(dir) === root || realpathSync(dir).startsWith(root + sep))
  throw Error('请把草稿目录放在项目仓库之外')
const target = join(dir, id + '-' + signature + '.md')
if (!existsSync(target)) {
  const meta = stringify({ id, title, summary: '', sources: [] })
  writeFileSync(target, '---\n' + meta + '---\n' + raw, { flag: 'wx', mode: 0o600 })
  console.log('已生成待审核草稿。补齐摘要、核对来源与授权后再手动发布。')
} else console.log('同一版本已有草稿，保留之前的编辑。')
console.log(target)
