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

test('大会数字、全角数字与全称均命中对应届次', () => {
  for (const [i, entry] of index.find((t) => t.title === '从一大到二十大')!.entries.entries()) {
    for (const prefix of ['', '中共', '中国共产党']) {
      for (const q of [
        prefix + (i + 1) + '大',
        prefix + '第' + entry.label.slice(2, -1) + '次全国代表大会',
        prefix + '第' + (i + 1) + '次全国代表大会',
      ]) {
        assert.equal(find(q)[0].key, entry.key, q)
      }
    }
  }
  assert.equal(find('１８大')[0].id, 'cpc-18')
  assert.equal(find('13个方面成就')[0].id, 'theory-new')
})

test('按二级标题关联出处，列表、表格沿用所在节，未标注时只列整篇出处', () => {
  for (const [q, count] of [
    ['两个结合', 2],
    ['十个明确', 2],
    ['强军目标涉及', 2],
    ['十四个坚持', 1],
    ['推动构建人类命运共同体、全面从严治党', 1],
    ['十三个方面成就', 2],
    ['六个必须坚持', 1],
  ] as const) {
    const hit = find(q).find((h) => h.id === 'theory-new')!
    assert.equal(hit.sectionSources?.length, count, q)
  }
  assert.equal(find('万维网')[0].sectionSources, undefined)
  const path = Object.keys(notes).find((k) => k.endsWith('theory-new.md'))!
  assert.throws(
    () =>
      compile(
        { ...notes, [path]: notes[path].replace('## 十个明确分别说了什么？', '## 改名') },
        topics,
      ),
    /不存在的段落/,
  )
})

test('基础知识和会议速查区分历史决议、党章与两份报告', () => {
  for (const [query, alias] of [
    ['两个确立', '2个确立'],
    ['两个维护', '2个维护'],
    ['四个意识', '4个意识'],
    ['四个自信', '4个自信'],
    ['两个务必', '2个务必'],
    ['三个务必', '3个务必'],
  ]) {
    const hit = find(query)[0]
    assert.equal(hit.id, query === '两个务必' ? 'meeting-xibaipo' : 'basics-terms')
    assert.match(hit.url, /#p-/)
    assert.equal(find(alias)[0].url, hit.url)
    assert.deepEqual(
      hit.sectionSources?.map((s) => s.url.split('/').pop()),
      query.endsWith('务必')
        ? ['marxist.org-chinese-mao-19490305.htm', 'ARTI1666705047474465.shtml']
        : ['ARTI1637053281483114.shtml', 'ARTI1666788342244946.shtml'],
    )
  }
})

test('性质、宗旨、初心、群众路线与核心价值观分别定位正文并列出对应文献', () => {
  const charter = 'ARTI1666788342244946.shtml'
  const resolution = 'ARTI1637053281483114.shtml'
  const values = ['ARTI1353154601465336_all.shtml', 'ARTI1399975095805631.shtml']
  for (const [queries, context, sources] of [
    [['党的性质', '中国共产党的性质'], '工人阶级的先锋队', [charter]],
    [
      ['党的宗旨', '中国共产党的根本宗旨', '全心全意为人民服务'],
      '党章第二条',
      [charter, resolution],
    ],
    [
      ['初心使命', '初心和使命', '中国共产党人的初心和使命', '党的初心和使命'],
      '为中国人民谋幸福',
      [charter, resolution],
    ],
    [['群众路线', '党的群众路线'], '历史决议', [charter, resolution]],
    [
      ['社会主义核心价值观', '24字社会主义核心价值观', '社会主义核心价值观２４字'],
      '三组“倡导”',
      values,
    ],
    [['爱国、敬业、诚信、友善'], '诚信', values],
  ] as const) {
    for (const q of queries) {
      const hit = find(q)[0]
      assert.equal(hit.key, 'basics/basics-purpose', q)
      assert.match(hit.url, /#p-/)
      assert.ok(hit.snippet.includes(context), q)
      assert.deepEqual(
        hit.sectionSources?.map((s) => s.url.split('/').pop()),
        sources,
        q,
      )
    }
  }
})

test('党史与党建每节正文都有出处，摘读只显示相同标题下的资料', () => {
  const topics = library.filter((t) => t.category === '党史与党建')
  const full = new Map(
    topics
      .filter((t) => t.id !== 'charter')
      .flatMap((t) => t.entries.map((e) => [e.id, e] as const)),
  )
  assert.equal(full.size, 97)
  for (const t of topics)
    for (const e of t.entries) {
      assert.equal(e.parts.map((p) => p.html).join(''), e.html)
      for (const part of e.parts) {
        assert.ok(part.section && part.sources.length, e.id + ' ' + part.section)
        assert.ok(part.sources.every((s) => s.sections?.includes(part.section!)))
        assert.ok(part.html.trim())
      }
      for (const block of e.blocks) {
        const part = e.parts.find((p) => p.html.includes('id="' + block.id + '"'))
        assert.equal(part?.section, block.section, e.id + ' ' + block.text)
      }
      if (t.id === 'charter') {
        assert.equal(e.parts.length, 1)
        assert.equal(e.parts[0].section, e.title)
        const sources = full.get(e.id)!.parts.find((p) => p.section === e.title)!.sources
        const hit = find(e.title).find((h) => h.key === 'charter/' + e.id)!
        assert.deepEqual(hit.sectionSources, sources, e.id)
      }
    }
})

test('会议与精神谱系目录词可以直达对应笔记及本节出处', () => {
  for (const t of library.filter((t) => ['meetings', 'spirits'].includes(t.id)))
    for (const e of t.entries) {
      const hit = find(e.label)[0]
      assert.equal(hit.id, e.id, e.label)
      assert.ok(hit.sectionSources?.length, e.label)
      assert.match(hit.url, /#p-/)
    }
})

test('常用简称和数字写法定位正确的章节', () => {
  for (const [q, id, section] of [
    ['党的最高理想', 'basics-ideals', '最高理想与共同理想'],
    ['党的最终目标', 'basics-ideals', '最高理想与共同理想'],
    ['中国梦', 'basics-ideals', '中国梦与阶段目标'],
    ['3会1课', 'basics-life', '支部日常有哪些会议？'],
    ['6大纪律', 'basics-rules', '纪律按什么划分？'],
    ['5种处分', 'basics-rules', '处分怎样列举？'],
    ['4项基本原则', 'basics-line', '中心与两个基本点'],
    ['5位一体', 'basics-layout', '五个建设领域'],
    ['4个全面', 'basics-layout', '四项战略安排和五个理念'],
    ['3大法宝', 'theory-mao', '三大法宝和三大作风怎样区分？'],
    ['3大作风', 'cpc-07', '工作也会积灰'],
  ]) {
    const hit = find(q)[0]
    assert.equal(hit.id, id, q)
    assert.equal(hit.blocks?.find((b) => hit.url.endsWith('#' + b.id))?.section, section, q)
    assert.ok(hit.sectionSources?.length, q)
  }
  assert.equal(find('党的二十大')[0].key, 'congress/cpc-20')
})
