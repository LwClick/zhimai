import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
  statSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, type TestContext } from 'node:test'
import { parseNote } from '../src/lib/library.ts'
import { checkPublicInputs } from '../scripts/read-library.ts'

function setup(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'zhimai-personal-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const home = join(root, 'home')
  const dir = join(home, 'private', 'gaoxiang')
  function run(...args: string[]) {
    return spawnSync(process.execPath, ['scripts/personal.ts', ...args], {
      encoding: 'utf8',
      env: { ...process.env, ZHIMAI_HOME: home },
    })
  }
  function ok(...args: string[]) {
    const res = run(...args)
    assert.equal(res.status, 0, res.stderr)
    return JSON.parse(res.stdout)
  }
  return { root, home, dir, run, ok }
}

test('高项模板留在仓库外，同名不覆盖，检索只返回选定笔记本的标题和文件名', (t) => {
  const { root, dir, ok, run } = setup(t)
  ok('new', 'gaoxiang', 'scope')
  const path = join(dir, 'scope.private.md')
  const raw = readFileSync(path, 'utf8')
  for (const part of ['private: true', '版次', '页码', '教材摘录', '我的理解', '自拟练习'])
    assert.ok(raw.includes(part))
  assert.equal(statSync(path).mode & 0o077, 0)
  writeFileSync(path, raw.replace('# scope', '# 范围') + 'BODY-TOKEN')
  assert.equal(run('new', 'gaoxiang', 'scope').status, 1)
  ok('new', 'other', 'hidden')
  const result = { book: 'gaoxiang', results: [{ file: 'scope.private.md', title: '范围' }] }
  assert.deepEqual(ok('list', 'gaoxiang'), result)
  assert.deepEqual(ok('search', 'gaoxiang', 'body-token'), result)
  assert.deepEqual(ok('search', 'other', 'BODY-TOKEN').results, [])
  assert.deepEqual(readdirSync(dir), ['scope.private.md'])
  assert.deepEqual(readdirSync(root), ['home'])
})

test('导入保留原稿和元数据，改名也无法通过公开校验', (t) => {
  const { root, dir, ok, run } = setup(t)
  const source = join(root, 'raw.md')
  const text = '---\nid: sample\ntitle: 样本\nsummary: 摘要\noriginal: true\n---\n正文'
  assert.equal(parseNote('sample.md', text).id, 'sample')
  writeFileSync(source, text)
  ok('import', 'gaoxiang', 'sample', source)
  assert.equal(readFileSync(source, 'utf8'), text)
  assert.equal(ok('list', 'gaoxiang').results[0].title, '样本')
  const copy = readFileSync(join(dir, 'sample.private.md'), 'utf8')
  assert.equal(copy.replace('private: true\n', ''), text)
  assert.throws(() => parseNote('sample.md', copy), /private/)
  writeFileSync(source, '# 普通笔记\n正文')
  ok('import', 'gaoxiang', 'plain', source)
  assert.equal(ok('search', 'gaoxiang', '正文').results.length, 2)
  writeFileSync(source, '---\ntitle: [SECRET\n---\n正文')
  const invalid = run('import', 'gaoxiang', 'bad', source)
  assert.equal(invalid.status, 1)
  assert.equal(invalid.stdout, '')
  assert.ok(!invalid.stderr.includes(root) && !invalid.stderr.includes('SECRET'))
})

test('禁止路径越界、Git 工作区、链接和缺失私有标记', (t) => {
  const { root, dir, home, run } = setup(t)
  assert.equal(run('new', '../escape', 'a').status, 1)
  assert.equal(run('new', 'gaoxiang', '../a').status, 1)
  symlinkSync(process.cwd(), home)
  assert.equal(run('new', 'gaoxiang', 'a').status, 1)
  rmSync(home)
  mkdirSync(join(dir, '.git'), { recursive: true })
  assert.equal(run('new', 'gaoxiang', 'a').status, 1)
  rmSync(join(dir, '.git'), { recursive: true })
  const file = join(dir, 'a.private.md')
  symlinkSync(root, file)
  assert.equal(run('list', 'gaoxiang').status, 1)
  rmSync(file)
  writeFileSync(file, '# 未标记')
  assert.equal(run('list', 'gaoxiang').status, 1)
})

test('构建入口拒绝私有副本、链接和未登记的静态文件', (t) => {
  const { root } = setup(t)
  for (const d of ['public', 'content/notes', 'content/topics'])
    mkdirSync(join(root, d), { recursive: true })
  checkPublicInputs(root)
  for (const file of ['public/notes.md', 'content/notes/sample.private.md']) {
    writeFileSync(join(root, file), '')
    assert.throws(() => checkPublicInputs(root))
    rmSync(join(root, file))
  }
  symlinkSync(root, join(root, 'content/notes/link'))
  assert.throws(() => checkPublicInputs(root))
})

test('对工作区批量制稿时不遍历个人笔记本', (t) => {
  const { home, ok, dir } = setup(t)
  ok('new', 'gaoxiang', 'sample')
  writeFileSync(join(dir, 'unmarked.md'), '个人备忘')
  const result = spawnSync(process.execPath, ['scripts/draft.ts', '--batch', home], {
    encoding: 'utf8',
    env: { ...process.env, ZHIMAI_HOME: home },
  })
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(JSON.parse(result.stdout).results, [])
})
