import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'

function setup(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'zhimai-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const home = join(root, 'private')
  const drafts = join(home, 'drafts')
  const input = join(root, 'notes')
  mkdirSync(input)
  function run(...args: string[]) {
    return spawnSync(process.execPath, ['scripts/draft.ts', '--batch', ...args], {
      encoding: 'utf8',
      env: { ...process.env, ZHIMAI_HOME: home },
    })
  }
  function batch(...args: string[]) {
    const result = run(...args)
    assert.equal(result.status, 0, result.stderr)
    return JSON.parse(result.stdout).results as { id: string; target: string; status: string }[]
  }
  return { root, home, drafts, input, run, batch }
}

test('批量预览不落盘，同名文件分开，重叠输入和重复内容只导入一次', (t) => {
  const { input, home, drafts, batch, root } = setup(t)
  mkdirSync(join(input, 'a'))
  const first = join(input, 'a', '笔记.md')
  const second = join(input, '笔记.MD')
  writeFileSync(first, '# 第一篇')
  writeFileSync(second, '# 第二篇')
  writeFileSync(join(input, 'b.md'), '\uFEFF# 第一篇')
  writeFileSync(join(input, '.hidden.md'), '隐藏')
  writeFileSync(join(input, 'other.txt'), '忽略')
  symlinkSync(root, join(input, 'loop'))
  const plan = batch(input, first)
  assert.equal(existsSync(home), false)
  assert.deepEqual(
    plan.map((r) => r.status),
    ['new', 'duplicate', 'new'],
  )
  assert.notEqual(plan[0].id, plan[2].id)
  assert.equal(plan[0].target, plan[1].target)
  assert.deepEqual(batch('--write', input), plan)
  writeFileSync(plan[0].target, '手改')
  assert.deepEqual(
    batch(input, '--write').map((r) => r.status),
    ['unchanged', 'duplicate', 'unchanged'],
  )
  writeFileSync(first, '新版本')
  const [next] = batch(first, '--write')
  assert.equal(next.status, 'update')
  assert.equal(next.id, plan[0].id)
  assert.equal(readFileSync(plan[0].target, 'utf8'), '手改')
  assert.equal(readFileSync(first, 'utf8'), '新版本')
  assert.equal(readdirSync(drafts).length, 3)
  assert.equal(batch(root).length, 3)
})

test('跳过空稿、文件头和无效编码，报告失败并保留可用稿', (t) => {
  const { input, run, drafts } = setup(t)
  writeFileSync(join(input, 'a.md'), ' ')
  writeFileSync(join(input, 'b.md'), '---\r\nid: test\r\n---\r\n正文')
  writeFileSync(join(input, 'c.md'), Buffer.from([255]))
  writeFileSync(join(input, 'd.md'), '正文')
  const result = run(input, '--write')
  assert.equal(result.status, 1)
  assert.deepEqual(
    JSON.parse(result.stdout).results.map((r: { status: string }) => r.status),
    ['skipped', 'skipped', 'skipped', 'new'],
  )
  assert.equal(readdirSync(drafts).length, 1)
})

test('拒绝仓库输出、链接输入和被占用的目标', (t) => {
  const { home, input, run, batch, drafts } = setup(t)
  const file = join(input, 'a.md')
  writeFileSync(file, '正文')
  const [plan] = batch(file)
  symlinkSync(process.cwd(), home)
  assert.match(run(file, '--write').stderr, /仓库之外/)
  assert.match(run(home, '--write').stderr, /仓库之外/)
  rmSync(home)
  mkdirSync(drafts, { recursive: true })
  symlinkSync(file, plan.target)
  assert.match(run(file, '--write').stdout, /conflict/)
  assert.match(run(plan.target, '--write').stderr, /符号链接/)
  assert.equal(readFileSync(file, 'utf8'), '正文')
})
