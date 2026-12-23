import { lstatSync, realpathSync } from 'node:fs'
import { dirname, join, resolve, sep } from 'node:path'
import { homedir } from 'node:os'

const stat = (path: string) => lstatSync(path, { throwIfNoEntry: false })
const inside = (path: string, root: string) => path === root || path.startsWith(root + sep)

// Resolve existing ancestors without creating anything during a preview.
export function workspaceDirectory(kind: 'drafts' | 'private') {
  const home = resolve(process.env.ZHIMAI_HOME || join(homedir(), 'ZhiMai'))
  let parent = home
  while (!stat(parent)) parent = dirname(parent)
  const dir = join(realpathSync(parent), home.slice(parent.length), kind)
  if (stat(dir)?.isSymbolicLink()) throw Error('个人工作目录不能是符号链接')
  const root = realpathSync(join(import.meta.dirname, '..'))
  if (inside(dir, root)) throw Error('请把个人工作目录放在项目仓库之外')
  for (let p = dir; p !== dirname(p); p = dirname(p)) {
    if (stat(join(p, '.git'))) throw Error('个人工作目录不能位于 Git 仓库内')
  }
  return dir
}
