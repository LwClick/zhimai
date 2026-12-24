import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compile, formatDate, formatYear, parseDate } from '../src/lib/library.ts'
import { readLibrary } from '../scripts/read-library.ts'
import { join } from 'node:path'

const { notes, topics } = readLibrary()
const second = join('content', 'notes', 'cpc-02.md')
const first = join('content', 'notes', 'cpc-01.md')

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
    [second]: notes[second].replace(field, value),
  })
  assert.throws(() => compile({ ...notes, copy: notes[second] }, topics), /重复/)
  assert.throws(() => compile(patch('id: cpc-02', 'id: foo'), topics), /不存在/)
  assert.throws(() => compile(patch('1922-07-16', '1922-02-31'), topics), /无效日期/)
  assert.throws(() => compile(patch('## 第一部党章', '## 其他'), topics), /不存在的段落/)
})
test('正文不执行嵌入 HTML', () => {
  const data = compile({ ...notes, [first]: notes[first] + '\n<script>alert(1)</script>' }, topics)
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

test('七大至二十大的党章页按通过日展示，保留原文和各自的自测', () => {
  const lib = compile(notes, topics)
  for (const [id, start, end, adopted] of [
    ['cpc-07', '1945-04-23', '1945-06-11', '1945-06-11'],
    ['cpc-08', '1956-09-15', '1956-09-27', '1956-09-26'],
    ['cpc-09', '1969-04-01', '1969-04-24', '1969-04-14'],
    ['cpc-10', '1973-08-24', '1973-08-28', '1973-08-28'],
    ['cpc-11', '1977-08-12', '1977-08-18', '1977-08-18'],
    ['cpc-12', '1982-09-01', '1982-09-11', '1982-09-06'],
    ['cpc-13', '1987-10-25', '1987-11-01', '1987-11-01'],
    ['cpc-14', '1992-10-12', '1992-10-18', '1992-10-18'],
    ['cpc-15', '1997-09-12', '1997-09-18', '1997-09-18'],
    ['cpc-16', '2002-11-08', '2002-11-14', '2002-11-14'],
    ['cpc-17', '2007-10-15', '2007-10-21', '2007-10-21'],
    ['cpc-18', '2012-11-08', '2012-11-14', '2012-11-14'],
    ['cpc-19', '2017-10-18', '2017-10-24', '2017-10-24'],
    ['cpc-20', '2022-10-16', '2022-10-22', '2022-10-22'],
  ]) {
    const find = (topic: string) =>
      lib.find((t) => t.id === topic)?.entries.find((e) => e.id === id)
    const congress = find('congress')
    const charter = find('charter')
    assert.ok(congress && charter)
    assert.equal(congress.time?.start, start)
    assert.equal(congress.time?.end, end)
    assert.deepEqual(charter.time, { start: adopted })
    assert.equal(congress.explore, 'charter')
    assert.equal(charter.explore, 'congress')
    assert.ok(congress.html.includes(charter.html.trim()))
    assert.ok(congress.quiz && charter.quiz)
    assert.notEqual(congress.quiz.q, charter.quiz.q)
  }
})

test('大会和党章时间轴按届次连续排列，各节可自测并能返回对应专题', () => {
  const lib = compile(notes, topics)
  const ids = Array.from({ length: 20 }, (_, i) => 'cpc-' + String(i + 1).padStart(2, '0'))
  for (const topic of ['congress', 'charter']) {
    const entries = lib.find((t) => t.id === topic)!.entries
    const expected = topic === 'congress' ? ids : ids.slice(1)
    assert.deepEqual(
      entries.slice(0, expected.length).map((e) => e.id),
      expected,
    )
    for (const entry of entries) {
      assert.ok(entry.quiz && entry.sources.length, entry.id)
      if (entry.id !== 'cpc-01')
        assert.equal(entry.explore, topic === 'congress' ? 'charter' : 'congress')
    }
  }
})

test('案例按阅读顺序呈现三种图，跨专题只摘录段落时不带全文图', () => {
  const scope = compile(notes, topics).find((t) => t.id === 'scope')!
  assert.deepEqual(
    scope.entries.map((e) => e.visual?.type),
    ['comparison', 'organization', 'relations'],
  )
  const withChart = notes[second].replace(
    'quiz:',
    `visual:
  type: relations
  title: 示例
  links: [{from: 甲, action: 交给, to: 乙}]
quiz:`,
  )
  const lib = compile({ ...notes, [second]: withChart }, topics)
  const entry = (topic: string) =>
    lib.find((t) => t.id === topic)!.entries.find((e) => e.id === 'cpc-02')!
  assert.equal(entry('congress').visual?.type, 'relations')
  assert.equal(entry('charter').visual, undefined)
})

test('图表拒绝空职责、同一人物指向自己、不完整的对比行和未知类型', () => {
  for (const spec of [
    'type: organization, root: 团队, groups: [{name: 甲, duties: []}]',
    'type: relations, links: [{from: 甲, action: 提交, to: 甲}]',
    'type: comparison, columns: [甲, 乙], rows: [[时间, 今天]]',
    'type: html',
  ]) {
    const raw = notes[first].replace('quiz:', 'visual: {title: 示例, ' + spec + '}\nquiz:')
    assert.throws(() => compile({ ...notes, [first]: raw }, topics), /visual/)
  }
})

test('组织体系十节各有条文和自测', () => {
  const lib = compile(notes, topics)
  const entries = lib.find((t) => t.id === 'organization')!.entries
  assert.equal(entries.length, 10)
  for (const entry of entries) {
    assert.ok(entry.sources.some((s) => s.label.includes('条')))
    assert.ok(entry.quiz?.q && entry.quiz.a)
  }
})

test('同专题与跨专题的正文链接均可定位到已有章节', () => {
  const lib = compile(notes, topics)
  const routes = new Set(lib.flatMap((t) => t.entries.map((e) => `/read/${t.id}/${e.id}/`)))
  for (const topic of lib) {
    for (const entry of topic.entries) {
      const base = `https://example.org/read/${topic.id}/${entry.id}/`
      for (const [, target] of entry.html.matchAll(/href="(\.\.\/[^"]+)"/g)) {
        assert.ok(routes.has(new URL(target, base).pathname), base + ' → ' + target)
      }
    }
  }
})

test('中央组织沿革按年份排列，各节注明对照年份、来源与自测', () => {
  const topic = compile(notes, topics).find((t) => t.id === 'central-history')!
  assert.equal(topic.view, 'timeline')
  assert.deepEqual(
    topic.entries.map((e) => e.time?.start.slice(0, 4)),
    [
      '1921',
      '1923',
      '1927',
      '1928',
      '1945',
      '1969',
      '1977',
      '1980',
      '1987',
      '1992',
      '2007',
      '2022',
    ],
  )
  for (const entry of topic.entries) {
    assert.ok(entry.time?.caption?.includes(entry.time.start.slice(0, 4)))
    assert.ok(entry.sources.length >= 2 && entry.quiz?.q && entry.quiz.a)
  }
})

test('各专题封面均存在，且不重复使用同一张图', () => {
  const lib = compile(notes, topics)
  const images = lib.map(({ cover }) => readFileSync(join('public', cover + '.webp')))
  for (const [i, image] of images.entries()) {
    assert.equal(image.toString('ascii', 8, 12), 'WEBP')
    assert.ok(!images.slice(0, i).some((other) => other.equals(image)), lib[i].id)
  }
})

test('会议时间轴区分同年不同月份，保留会期、地点、出处和自测', () => {
  const entries = compile(notes, topics).find((t) => t.id === 'meetings')!.entries
  assert.deepEqual(
    entries.map((e) => e.time?.start),
    [
      '1927-08-07',
      '1929-12-28',
      '1935-01-15',
      '1935-12-17',
      '1937-08-22',
      '1944-05-21',
      '1949-03-05',
      '1978-12-18',
      '1981-06-27',
      '1984-10-20',
      '1988-09-26',
      '1993-11-11',
      '1998-10-12',
      '2003-10-11',
      '2008-10-09',
      '2013-11-09',
      '2018-02-26',
      '2021-11-08',
      '2024-07-15',
      '2025-10-20',
      '2026-10-26',
    ],
  )
  for (const e of entries) {
    assert.ok(e.place && e.sources.length && e.quiz?.q && e.quiz.a)
    const oneDay = ['meeting-august', 'meeting-1984'].includes(e.id)
    assert.equal(!!e.time?.end, !oneDay, e.id)
    if (e.time?.end) assert.ok(e.time.end > e.time.start)
  }
})

function dateNote(id: string, time?: string) {
  return `---
id: ${id}
title: ${id}
summary: 日期测试
original: true
${time ? `time: ${time}\n` : ''}---
正文
`
}

function dateTopic(items: [string, string][]) {
  return `id: date-test
title: 日期测试
category: 党史与党建
summary: 日期测试
order: 1
view: timeline
cover: lake
items:
${items.map(([ref, label]) => `  - { ref: ${ref}, label: "${label}" }`).join('\n')}
`
}

function compileDate(time: string) {
  return compile(
    { 'date-a.md': dateNote('date-a', time) },
    { 'date-test.yaml': dateTopic([['date-a', '测试']]) },
  )
}

test('公元前与早期正年份日期合法解析并正确展示', () => {
  for (const value of ['-2070', '-0221', '-0202-02', '0618', '618', '1921-07-23'])
    assert.ok(parseDate(value), value)
  assert.equal(formatYear('-0221'), '前221')
  assert.equal(formatYear('0618'), '618')
  assert.equal(formatYear('1921-07-23'), '1921')
  assert.equal(formatDate('-0221'), '公元前 221 年')
  assert.equal(formatDate('-0202-02'), '公元前 202 年 2 月')
  assert.equal(formatDate('0618'), '618 年')
  assert.equal(formatDate('1921-07-23'), '1921 年 7 月 23 日')
})

test('拒绝公元 0 年与不存在的日期', () => {
  for (const value of ['0', '0000', '-0000', '2024-02-30', '1922-02-31', '1922-13-01'])
    assert.equal(parseDate(value), undefined, value)
  for (const value of ['0000', '-0000', '2024-02-30', '1922-13-01'])
    assert.throws(() => compileDate(`{ start: "${value}" }`), /无效日期/, value)
})

test('时间区间按实际时间顺序校验，公元前也不倒置', () => {
  assert.equal(compileDate('{ start: "-0221", end: "-0207" }').length, 1)
  assert.throws(
    () => compileDate('{ start: "-0202", end: "-0221" }'),
    /时间区间倒置/,
  )
  assert.throws(
    () => compileDate('{ start: "1921-07-23", end: "1921-07-22" }'),
    /时间区间倒置/,
  )
})

test('时间轴按数值时间排序，公元前与公元后混排且未定年排最后', () => {
  const rows: [string, string | undefined, string][] = [
    ['ce-1927', '1927-08-07', '1927'],
    ['bce-2070', '-2070', '前2070'],
    ['undated', undefined, '未定年'],
    ['ce-1921', '1921-07-23', '1921'],
    ['bce-0202', '-0202', '前202'],
    ['bce-0221', '-0221', '前221'],
    ['early-0025', '0025', '25'],
    ['early-0618', '0618', '618'],
  ]
  const notes = Object.fromEntries(
    rows.map(([id, start]) => [
      id + '.md',
      dateNote(id, start ? `{ start: "${start}" }` : undefined),
    ]),
  )
  const topic = dateTopic(rows.map(([id, , label]) => [id, label]))
  const entries = compile(notes, { 'date-test.yaml': topic })[0].entries
  assert.deepEqual(
    entries.map((e) => e.id),
    [
      'bce-2070',
      'bce-0221',
      'bce-0202',
      'early-0025',
      'early-0618',
      'ce-1921',
      'ce-1927',
      'undated',
    ],
  )
})

test('党史与党建九个专题可按分类查到，每节有自测和出处，精神谱系索引逐项可查', () => {
  const topicsInCategory = compile(notes, topics).filter((t) => t.category === '党史与党建')
  for (const id of [
    'basics',
    'theory',
    'history',
    'congress',
    'charter',
    'organization',
    'central-history',
    'meetings',
    'spirits',
  ]) {
    const topic = topicsInCategory.find((t) => t.id === id)
    assert.ok(topic, id)
    for (const entry of topic.entries) {
      assert.ok(entry.sources.length && entry.quiz?.q && entry.quiz.a, entry.id)
      assert.ok(!entry.blocks.some((block) => block.text.includes('~')), entry.id)
    }
  }
  const index = topicsInCategory.find((t) => t.id === 'spirits')!.entries[0]
  const videos = new Set(index.html.match(/https:\/\/www\.12371\.cn\/[^"]+\/VIDE\d+\.shtml/g))
  assert.equal(videos.size, 46)
})
