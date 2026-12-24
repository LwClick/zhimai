import { test } from 'node:test'
import assert from 'node:assert/strict'
import { byEntry, mergeProgress, parseProgress } from '../src/lib/progress.ts'

test('文字改版保留旧进度，专题之间分开保存', () => {
  const progress = byEntry({
    'congress/cpc-02/ab12cd34ef56': { time: 22, state: 'done' },
    'congress/cpc-02/123456789abc': { time: 10, state: 'reading' },
    'charter/cpc-02/111111111111': { time: 21, state: 'review' },
  })
  assert.equal(progress['congress/cpc-02'].state, 'done')
  assert.equal(progress['charter/cpc-02'].state, 'review')
  assert.deepEqual(byEntry(progress), progress)
})

test('导入记录严格校验状态和时间，忽略非法项', () => {
  const parsed = parseProgress(
    JSON.stringify({
      'congress/cpc-02/ab12cd34ef56': { time: 10, state: 'done' },
      'congress/cpc-03': { time: 20, state: 'unknown' },
      'congress/cpc-04': { time: '30', state: 'done' },
      'congress/cpc-05': { time: null, state: 'reading' },
      'congress/cpc-06': { time: 40, state: 'reading' },
      'congress/cpc-07': null,
    }),
  )
  assert.deepEqual(parsed, {
    'congress/cpc-02': { time: 10, state: 'done' },
    'congress/cpc-06': { time: 40, state: 'reading' },
  })
  assert.throws(() => parseProgress('{bad json'), /JSON/)
  assert.throws(() => parseProgress('[]'), /格式/)
  assert.throws(() => parseProgress('null'), /格式/)
})

test('导入记录与本地进度按较新时间合并，非法数据不破坏现有记录', () => {
  const current = {
    'congress/cpc-02': { time: 20, state: 'done' as const },
    'congress/cpc-03': { time: 5, state: 'reading' as const },
    'congress/cpc-09': { time: 8, state: 'review' as const },
  }
  const snapshot = structuredClone(current)
  const incoming = parseProgress(
    JSON.stringify({
      'congress/cpc-02': { time: 10, state: 'review' },
      'congress/cpc-03': { time: 30, state: 'done' },
      'congress/cpc-04': { time: 15, state: 'review' },
      'congress/cpc-05': { time: 'bad', state: 'done' },
    }),
  )
  assert.deepEqual(mergeProgress(current, incoming), {
    'congress/cpc-02': { time: 20, state: 'done' },
    'congress/cpc-03': { time: 30, state: 'done' },
    'congress/cpc-09': { time: 8, state: 'review' },
    'congress/cpc-04': { time: 15, state: 'review' },
  })
  const invalid = parseProgress('{"congress/cpc-02":{"time":1,"state":"nope"}}')
  assert.deepEqual(invalid, {})
  assert.deepEqual(mergeProgress(current, invalid), current)
  const oldHash = parseProgress(
    JSON.stringify({ 'congress/cpc-02/ab12cd34ef56': { time: 40, state: 'review' } }),
  )
  assert.deepEqual(mergeProgress(current, oldHash)['congress/cpc-02'], {
    time: 40,
    state: 'review',
  })
  assert.deepEqual(current, snapshot)
})
