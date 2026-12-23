import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compile } from '../src/lib/library.ts'
import { readFileSync, readdirSync } from 'node:fs'
const read = (dir: string) =>
  Object.fromEntries(
    readdirSync(dir)
      .filter((f) => !f.startsWith('.'))
      .map((f) => [f, readFileSync(dir + '/' + f, 'utf8')]),
  )
const notes = read('content/notes'),
  topics = read('content/topics')
test('同一知识页有不同入口，章节保持作者顺序', () => {
  const lib = compile(notes, topics)
  const views = lib
    .map((t) => t.entries.find((e) => e.id === 'cpc-02'))
    .filter((x) => x !== undefined)
  assert.equal(views.length, 2)
  assert.ok(views[0].html.includes(views[1].html.trim()))
  assert.notEqual(views[0].quiz?.q, views[1].quiz?.q)
  assert.deepEqual(
    lib.find((t) => t.id === 'scope')?.entries.map((e) => e.label),
    ['划定边界', '拆解工作', '核对与验收'],
  )
})
test('拒绝重复、失效引用、无效时间、错别字标题', () => {
  const patch = (field: string, value: string) => ({
    ...notes,
    'cpc-02.md': notes['cpc-02.md'].replace(field, value),
  })
  assert.throws(() => compile({ ...notes, copy: notes['cpc-02.md'] }, topics), /重复/)
  assert.throws(() => compile(patch('id: cpc-02', 'id: foo'), topics), /不存在/)
  assert.throws(() => compile(patch('1922-07-16', '1922-02-31'), topics), /无效日期/)
  assert.throws(() => compile(patch('## 第一部党章', '## 其他'), topics), /不存在的段落/)
})
test('正文不执行嵌入 HTML', () => {
  const data = compile(
    { ...notes, 'cpc-01.md': notes['cpc-01.md'] + '\n<script>alert(1)</script>' },
    topics,
  )
  assert.ok(!data[0].entries[0].html.includes('<script>'))
})

test('大会闭幕和会后修订分属两条时间线', () => {
  const lib = compile(notes, topics)
  const find = (topic: string) =>
    lib.find((t) => t.id === topic)?.entries.find((e) => e.id === 'cpc-05')
  assert.equal(find('congress')?.time?.end, '1927-05-09')
  assert.equal(find('charter')?.time?.start, '1927-06-01')
  assert.equal(find('charter')?.place, undefined)
})
