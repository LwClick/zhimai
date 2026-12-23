import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
test('同一笔记重复导入不覆盖手改稿，新版本另存', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'zhimai-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const source = join(root, 'raw.md')
  const drafts = join(root, 'drafts')
  const run = () =>
    execFileSync(process.execPath, ['scripts/draft.ts', source, 'sample'], {
      env: { ...process.env, ZHIMAI_HOME: root },
    })
  writeFileSync(source, '# 标题\n\n正文')
  run()
  const first = join(drafts, readdirSync(drafts)[0])
  assert.match(readFileSync(first, 'utf8'), /title: 标题/)
  writeFileSync(first, '手改')
  run()
  assert.equal(readdirSync(drafts).length, 1)
  assert.equal(readFileSync(first, 'utf8'), '手改')
  assert.equal(readFileSync(source, 'utf8'), '# 标题\n\n正文')
  writeFileSync(source, '# 标题\n\n新增')
  run()
  assert.equal(readdirSync(drafts).length, 2)
})
test('讲稿提纲带版本和出处', () => {
  const story = JSON.parse(
    execFileSync(process.execPath, ['scripts/outline.ts', 'congress'], { encoding: 'utf8' }),
  )
  assert.equal(story.sections[1].ref, 'cpc-02')
  assert.ok(story.sections[1].version && story.sections[1].sources.length > 0)
})
