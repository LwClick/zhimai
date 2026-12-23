import { test } from 'node:test'
import assert from 'node:assert/strict'
import { byEntry } from '../src/lib/progress.ts'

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
