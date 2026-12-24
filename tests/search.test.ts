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

import { readLibrary } from '../scripts/read-library.ts'
import { compile } from '../src/lib/library.ts'
import { buildSearchIndex } from '../src/lib/search.ts'

const { notes, topics } = readLibrary()
const library = compile(notes, topics)
const index = buildSearchIndex(library, '/zhimai/')
const find = (q: string) => searchCatalog(index, q)

test('速查优先解释段落，别名能直达带出处的正文', () => {
  for (const [query, id, text] of [
    ['十个明确', 'theory-new', '十个明确分别说了什么'],
    ['三个务必', 'basics-terms', '两个务必和三个务必'],
    ['四个意识', 'basics-terms', '看齐意识'],
    ['党的宗旨', 'basics-purpose', '全心全意为人民服务'],
    ['10个明确', 'theory-new', '十个明确'],
    ['看齐意识', 'basics-terms', '四个意识'],
  ]) {
    const hit = find(query)[0]
    assert.equal(hit.id, id)
    assert.ok(hit.snippet.includes(text))
    assert.ok(hit.sources?.length)
    assert.ok(hit.url.startsWith('/zhimai/read/' + hit.key + '/#p-'))
  }
  assert.equal(find('八大')[0].url, '/zhimai/read/congress/cpc-08/')
  assert.ok(!find('八大').some((e) => e.id === 'cpc-18'))
  assert.equal(find('1956')[0].year, '1956')
  assert.equal(find('科技史')[0].topic, '万维网的诞生')
})

test('党章只匹配摘读正文，过滤链接地址和自测', () => {
  assert.deepEqual(
    find('北京政协礼堂').map((e) => e.key),
    ['congress/cpc-08'],
  )
  assert.deepEqual(
    find('八大二次会议').map((e) => e.key),
    ['congress/cpc-08', 'charter/cpc-08'],
  )
  assert.deepEqual(find('../../charter/'), [])
  assert.deepEqual(find('把工作重点转到社会主义建设上来，是八大哪次会议提出的'), [])
})

test('每个视图的正文锚点唯一且可达，索引不包含 HTML 和自测字段', () => {
  for (const topic of library)
    for (const entry of topic.entries) {
      const ids = [...entry.html.matchAll(/ id="(p-[^"]+)"/g)].map((m) => m[1])
      assert.deepEqual(
        ids,
        entry.blocks.map((b) => b.id),
      )
      assert.equal(new Set(ids).size, ids.length)
    }
  assert.doesNotMatch(JSON.stringify(index), /"(html|quiz|visual|version)":/)
})
