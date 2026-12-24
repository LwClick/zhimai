import { test } from 'node:test'
import assert from 'node:assert/strict'
import { byEntry } from '../src/lib/progress.ts'

test('旧 hash 进度迁移到笔记 ID，保留较新的标记，专题之间分开保存', () => {
  const progress = byEntry({
    'congress/cpc-02/ab12cd34ef56': { time: 22, state: 'done' },
    'congress/cpc-02/123456789abc': { time: 10, state: 'reading' },
    'charter/cpc-02/111111111111': { time: 21, state: 'review' },
  })
  assert.equal(progress['congress/cpc-02'].state, 'done')
  assert.equal(progress['charter/cpc-02'].state, 'review')
  assert.deepEqual(byEntry(progress), progress)
  assert.deepEqual(
    byEntry({
      'congress/cpc-02': { time: 10, state: 'reading' },
      'congress/cpc-02/ab12cd34ef56': { time: 22, state: 'done' },
    }),
    { 'congress/cpc-02': { time: 22, state: 'done' } },
  )
})

test('本地记录严格校验状态和时间，忽略非法项', () => {
  const progress = byEntry({
    'congress/cpc-02/ab12cd34ef56': { time: 10, state: 'done' },
    'congress/cpc-03': { time: 20, state: 'unknown' },
    'congress/cpc-04': { time: '30', state: 'done' },
    'congress/cpc-05': { time: null, state: 'reading' },
    'congress/cpc-06': { time: 40, state: 'reading', extra: true },
    'congress/cpc-07': null,
    'congress/cpc-08': [],
    'congress/cpc-09': { time: Number.NaN, state: 'done' },
    'congress/cpc-10': { time: Number.POSITIVE_INFINITY, state: 'done' },
  })
  assert.deepEqual(progress, {
    'congress/cpc-02': { time: 10, state: 'done' },
    'congress/cpc-06': { time: 40, state: 'reading' },
  })
})
