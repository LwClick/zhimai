import { test } from 'node:test'
import assert from 'node:assert/strict'
import { searchCatalog } from '../src/lib/search.ts'
import type { Catalog } from '../src/lib/data.ts'

const topic = {
  id: 'congress',
  title: '从一大到八大',
  category: '党史',
  summary: '',
  order: 1,
  art: '',
  theme: 'lake',
  cover: 'lake',
  view: 'timeline',
} as const
const catalog: Catalog = [
  {
    ...topic,
    entries: [
      {
        id: 'one',
        key: 'one',
        url: '/one',
        label: '中共一大',
        title: '上海到嘉兴',
        year: '1921',
        summary: '',
      },
      {
        id: 'eight',
        key: 'eight',
        url: '/eight',
        label: '中共八大',
        title: '两次会议',
        year: '1956',
        summary: '',
      },
    ],
  },
  {
    ...topic,
    id: 'charter',
    title: '党章的演变',
    entries: [
      {
        id: 'eight',
        key: 'term',
        url: '/term',
        label: '大会任期',
        title: '八大党章',
        year: '1956',
        summary: '',
      },
    ],
  },
]
const keys = (q: string) => searchCatalog(catalog, q).map((e) => e.key)

test('章节名和标题排在仅专题名匹配的笔记之前', () => {
  assert.deepEqual(keys(' 八大 '), ['eight', 'term', 'one'])
  assert.deepEqual(keys('1956'), ['eight', 'term'])
  assert.deepEqual(keys('党史 中共八大'), ['eight'])
  assert.deepEqual(keys('党史'), ['one', 'eight', 'term'])
  assert.deepEqual(keys(''), ['one', 'eight', 'term'])
  assert.deepEqual(keys('不存在'), [])
})
