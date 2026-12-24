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
  assert.equal(full.size, 99)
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

test('补充的知识点可用问句查到原文和分节出处', () => {
  for (const [q, id] of [
    ['党的宗旨是什么？', 'basics-purpose'],
    ['入党誓词', 'basics-join'],
    ['二十届四中全会', 'meeting-2025'],
    ['二十届五中全会', 'meeting-2026'],
  ]) {
    const hit = find(q)[0]
    assert.equal(hit.id, id)
    assert.ok(hit.sectionSources?.length)
    assert.match(hit.url, /#p-/)
  }
  assert.deepEqual(keys('是什么？'), [])
  assert.ok(find('是什么？').every((hit) => hit.term === '是什么？'))
})

test('公务员与国家机构每节有出处，常见问法定位到对应段落', () => {
  const topic = library.find((t) => t.id === 'government')!
  for (const entry of topic.entries) {
    assert.ok(entry.quiz, entry.id)
    for (const part of entry.parts) assert.ok(part.sources.length, part.section)
  }
  for (const [q, id, section] of [
    ['公务员职级', 'civil-ranks', '公务员职级与领导职务'],
    ['职级和级别的区别', 'civil-ranks', '同一个职级能对应几个级别？'],
    ['政府有哪些部门？', 'council-agencies', '国务院组成部门有哪些？'],
    ['人口普查', 'council-agencies', '中央预算和人口普查分别找谁？'],
    ['现任国务院总理是谁？', 'office-records', '国务院总理是谁？'],
    ['现任财政部长是谁？', 'office-records', '财政部部长是谁？'],
    ['历届国家主席', 'state-offices', '历任国家主席'],
    ['历任总理', 'state-offices', '历任国务院总理'],
    ['地方政府', 'local-government', '地方政府分哪几级？'],
    ['街道办事处', 'local-government', '乡镇和街道是什么关系？'],
    ['党政机关', 'party-state-bodies', '五类机构各是什么性质？'],
    ['人大和政府的关系', 'party-state-bodies', '人大和政府是什么关系？'],
    ['政协', 'party-state-bodies', '政协和人大、政府有什么不同？'],
    ['纪委监委', 'party-state-bodies', '纪委监委为什么合署办公？'],
    ['合署办公', 'party-state-bodies', '纪委监委为什么合署办公？'],
    ['全国人大常委会委员长', 'state-leadership-history', '历届全国人大常委会委员长'],
    ['全国政协主席', 'state-leadership-history', '历届全国政协主席'],
    ['国家监委主任', 'state-leadership-history', '国家监委主任从 2018 年算起'],
    ['国务院部长', 'council-heads', '26 个组成部门与现任负责人'],
    ['现任部长是谁', 'council-heads', '26 个组成部门与现任负责人'],
    ['公务员录用', 'civil-service-entry', '录用要经过哪些环节？'],
    ['公务员考试', 'civil-service-entry', '哪些职位要考试录用？'],
    ['公务员晋升', 'civil-service-entry', '领导职务和职级怎么晋升？'],
    ['公务员调任', 'civil-service-entry', '调任、转任和挂职有什么区别？'],
    ['公务员考核', 'civil-service-exit', '年度考核分哪几个等次？'],
    ['公务员辞退', 'civil-service-exit', '辞退和不得辞退'],
    ['公务员退休', 'civil-service-exit', '退休和提前退休'],
    ['公务员申诉', 'civil-service-exit', '对人事处理不服怎么办？'],
    ['共同纲领', 'constitution-history', '为什么《共同纲领》起临时宪法作用？'],
    ['四部宪法', 'constitution-history', '四部宪法分别在哪一年通过？'],
    ['1999 年修正案', 'constitution-history', '1988、1993、1999 年修正案改了什么？'],
    ['2018 年修正案', 'constitution-history', '2004 年和 2018 年修正案改了什么？'],
    ['谁制定哪一类规范', 'npc-legislation', '谁制定哪一类规范？'],
    ['效力位阶', 'npc-legislation', '效力位阶怎么排？'],
    ['法律保留', 'npc-legislation', '哪些事项只能由法律定？'],
    ['部门规章和地方政府规章冲突', 'npc-legislation', '部门规章和地方政府规章冲突找谁裁决？'],
    ['四本预算怎么组成', 'gov-four-budgets', '四本预算怎么组成？'],
    ['一般公共预算', 'gov-four-budgets', '一般公共预算收什么、花在哪？'],
    ['政府性基金预算', 'gov-four-budgets', '政府性基金预算和国有资本经营预算'],
    ['国有资本经营预算', 'gov-four-budgets', '政府性基金预算和国有资本经营预算'],
    ['社会保险基金预算', 'gov-four-budgets', '社会保险基金预算为什么不能平衡其他预算？'],
    ['四本预算之间怎么衔接', 'gov-four-budgets', '四本预算之间怎么衔接？'],
    ['行政编', 'gov-staffing-types', '行政编和公务员是什么关系？'],
    ['参公人员', 'gov-staffing-types', '参公人员是不是公务员？'],
    ['事业编', 'gov-staffing-types', '事业编怎么进人、怎么管理？'],
    ['国企员工', 'gov-staffing-types', '国企员工适用什么规则？'],
    ['四类人员最容易混淆', 'gov-staffing-types', '四类人员最容易混淆的地方'],
  ]) {
    const hit = find(q)[0]
    assert.equal(hit?.id, id, q)
    assert.equal(hit.blocks?.find((b) => hit.url.endsWith('#' + b.id))?.section, section, q)
    assert.ok(hit.sectionSources?.length, q)
  }
})

test('中国古代五大制度演变每节有出处和自测，高频制度词直达对应段落', () => {
  const topic = library.find((t) => t.id === 'ancient-institutions')!
  assert.equal(topic.entries.length, 5)
  for (const entry of topic.entries) {
    assert.ok(entry.quiz && entry.visual, entry.id)
    for (const part of entry.parts) assert.ok(part.sources.length, entry.id + ' ' + part.section)
  }
  for (const [q, id, section] of [
    ['三省六部', 'inst-central-gov', '隋唐三省六部与政事堂'],
    ['军机处', 'inst-central-gov', '清代的议政王大臣会议、南书房与军机处'],
    ['推恩令', 'inst-local-gov', '汉代郡国并行、推恩令与刺史'],
    ['犬牙相入', 'inst-local-gov', '元代行省与犬牙相入'],
    ['九品中正制', 'inst-official-selection', '魏晋南北朝九品中正制'],
    ['糊名', 'inst-official-selection', '宋代糊名、誊录与殿试定制'],
    ['两税法', 'inst-tax-land', '唐建中元年两税法'],
    ['摊丁入亩', 'inst-tax-land', '清代的滋生人丁永不加赋与摊丁入亩'],
    ['府兵制', 'inst-military', '西魏北周至唐前期的府兵制'],
    ['卫所制', 'inst-military', '明代卫所制'],
  ]) {
    const hit = find(q)[0]
    assert.equal(hit?.id, id, q)
    assert.equal(hit.blocks?.find((b) => hit.url.endsWith('#' + b.id))?.section, section, q)
    assert.ok(hit.sectionSources?.length, q)
  }
})
