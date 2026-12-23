import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test, type TestContext } from 'node:test'

function review(t: TestContext, raw: string) {
  const dir = mkdtempSync(join(tmpdir(), 'zhimai-review-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const path = join(dir, 'private.md')
  writeFileSync(path, raw)
  const result = spawnSync(process.execPath, ['scripts/review.ts', path], { encoding: 'utf8' })
  assert.equal(readFileSync(path, 'utf8'), raw)
  assert.deepEqual(readdirSync(dir), ['private.md'])
  assert.ok(!(result.stdout + result.stderr).includes(dir))
  return result
}

test('Skill 示例能作为新稿试检，未插入任何专题', (t) => {
  const guide = readFileSync('.agents/skills/zhimai/references/workflow.md', 'utf8')
  const example = guide.split('```markdown\n')[1].split('```')[0]
  const result = review(t, example)
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(JSON.parse(result.stdout), {
    mode: 'new',
    matches: [],
    usedBy: [],
    hasQuiz: true,
    sourceCount: 0,
    original: true,
  })
})

test('新 ID 仍能查出相同正文和标题，共用来源只提示复核', (t) => {
  const note = readFileSync('content/notes/web-open.md', 'utf8')
  const result = review(t, note.replace('id: web-open', 'id: another-id'))
  assert.equal(result.status, 0, result.stderr)
  const { matches, mode } = JSON.parse(result.stdout)
  assert.equal(mode, 'new')
  assert.ok(
    matches.some(
      (m: { id: string; reasons: string[] }) =>
        m.id === 'web-open' && m.reasons.includes('body') && m.reasons.includes('title'),
    ),
  )
  assert.ok(matches.some((m: { reasons: string[] }) => m.reasons.join() === 'source'))
})

test('同 ID 试改校验跨专题引用，原文保持不变', (t) => {
  const file = 'content/notes/cpc-02.md'
  const note = readFileSync(file, 'utf8')
  const valid = review(t, note.replace('中共二大：最高纲领与最低纲领', '修订标题'))
  assert.equal(valid.status, 0, valid.stderr)
  const report = JSON.parse(valid.stdout)
  assert.equal(report.mode, 'revision')
  assert.deepEqual(report.usedBy, ['congress', 'charter'])
  const broken = review(t, note.replace('## 第一部党章', '## 新标题'))
  assert.equal(broken.status, 1)
  assert.match(broken.stderr, /不存在的段落 第一部党章/)
  assert.equal(readFileSync(file, 'utf8'), note)
})

test('不合格的草稿不输出私人内容', (t) => {
  for (const raw of [
    '---\nid: [PRIVATE-TEXT\n---\n正文',
    '---\nid: sample\ntitle: !custom PRIVATE-TEXT\nsummary: 摘要\noriginal: true\n---\n正文',
    '---\nid: sample\ntitle: PRIVATE-TEXT\nsummary: 摘要\n---\n正文',
  ]) {
    const result = review(t, raw)
    assert.equal(result.status, 1)
    assert.equal(result.stdout, '')
    assert.doesNotMatch(result.stderr, /PRIVATE-TEXT/)
  }
})
