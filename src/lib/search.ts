import type { Topic } from './library.ts'
import type { Catalog } from './data.ts'
import { formatYear } from './date.ts'

type Entry = Topic['entries'][number]
type SearchTopic = Pick<Topic, 'title' | 'category'> & {
  entries: (Catalog[number]['entries'][number] & Partial<Pick<Entry, 'blocks' | 'sources'>>)[]
}

export function buildSearchIndex(library: Topic[], base: string): SearchTopic[] {
  return library.map(({ id: topic, title, category, entries }) => ({
    title,
    category,
    entries: entries.map(({ id, label, title, summary, time, blocks, sources }) => {
      const key = topic + '/' + id
      return {
        id,
        key,
        url: base + 'read/' + key + '/',
        label,
        title,
        summary,
        year: time ? formatYear(time.start) : undefined,
        blocks,
        sources,
      }
    }),
  }))
}

const aliases = new Map(
  Object.entries({
    地方政府: '地方政府分哪几级',
    街道办事处: '乡镇和街道是什么关系',
    党政机关: '五类机构各是什么性质',
    人大和政府的关系: '人大和政府是什么关系',
    人大和政府的区别: '人大和政府是什么关系',
    政协: '政协和人大、政府有什么不同',
    政协和人大政府的区别: '政协和人大、政府有什么不同',
    纪委监委: '纪委监委为什么合署办公',
    合署办公: '纪委监委为什么合署办公',
    纪委和监委的区别: '纪委监委为什么合署办公',
    全国人大常委会委员长: '历届全国人大常委会委员长',
    委员长: '历届全国人大常委会委员长',
    历届委员长: '历届全国人大常委会委员长',
    全国政协主席: '历届全国政协主席',
    政协主席: '历届全国政协主席',
    历届政协主席: '历届全国政协主席',
    国家监委主任: '国家监委主任从 2018 年算起',
    监委主任: '国家监委主任从 2018 年算起',
    历届监委主任: '国家监委主任从 2018 年算起',
    国务院部长: '26 个组成部门与现任负责人',
    现任部长: '26 个组成部门与现任负责人',
    现任部长是谁: '26 个组成部门与现任负责人',
    部长名单: '26 个组成部门与现任负责人',
    组成部门负责人: '26 个组成部门与现任负责人',
    公务员录用: '录用要经过哪些环节',
    公务员录用流程: '录用要经过哪些环节',
    公务员考试: '哪些职位要考试录用',
    公务员报考: '哪些职位要考试录用',
    公务员试用期: '录用要经过哪些环节',
    公务员晋升: '领导职务和职级怎么晋升',
    公务员晋升程序: '领导职务和职级怎么晋升',
    公务员调任: '调任、转任和挂职有什么区别',
    公务员转任: '调任、转任和挂职有什么区别',
    公务员挂职: '调任、转任和挂职有什么区别',
    公务员交流: '调任、转任和挂职有什么区别',
    公务员考核: '年度考核分哪几个等次',
    公务员辞退: '辞退和不得辞退',
    公务员辞退情形: '辞退和不得辞退',
    公务员退休: '退休和提前退休',
    公务员退休年龄: '退休和提前退休',
    公务员提前退休: '退休和提前退休',
    公务员辞职: '辞去公职和辞去领导职务',
    公务员申诉: '对人事处理不服怎么办',
    公务员复核: '对人事处理不服怎么办',
    公务员职务职级: '公务员职级',
    职级和级别的区别: '同一个职级',
    政府有哪些部门: '国务院组成部门有哪些',
    国务院有哪些部门: '国务院组成部门有哪些',
    国务院部门: '国务院组成部门有哪些',
    政府部门: '国务院组成部门有哪些',
    现任总理是谁: '国务院总理是谁',
    现任国务院总理是谁: '国务院总理是谁',
    现任财政部长是谁: '财政部部长是谁',
    现任总理: '国务院总理是谁',
    现任国务院总理: '国务院总理是谁',
    现任财政部长: '财政部部长是谁',
    财政部长是谁: '财政部部长是谁',
    历届国家主席: '历任国家主席',
    历届总理: '历任国务院总理',
    历任总理: '历任国务院总理',
    历届国务院总理: '历任国务院总理',
    党的最高理想: '最高理想',
    党的最终目标: '最高理想',
    '3会1课': '三会一课',
    '6大纪律': '六大纪律',
    '5种处分': '五种处分',
    '4项基本原则': '四项基本原则',
    '5位一体': '五位一体',
    '4个全面': '四个全面',
    '3大法宝': '三大法宝',
    '3大作风': '三大作风',
    中国共产党的性质: '党的性质',
    中国共产党的根本宗旨: '根本宗旨',
    中国共产党人的初心和使命: '初心使命',
    初心和使命: '初心使命',
    党的群众路线: '群众路线',
    '24字社会主义核心价值观': '社会主义核心价值观',
    社会主义核心价值观24字: '社会主义核心价值观',
    党的宗旨: '根本宗旨',
    党的根本宗旨: '根本宗旨',
    中国共产党的宗旨: '根本宗旨',
    党的初心和使命: '初心使命',
    党的初心使命: '初心使命',
    '10个明确': '十个明确',
    '2个确立': '两个确立',
    '2个维护': '两个维护',
    '2个务必': '两个务必',
    '3个务必': '三个务必',
    '4个意识': '四个意识',
    '4个自信': '四个自信',
    '14个坚持': '十四个坚持',
    '6个必须坚持': '六个必须坚持',
    '13个方面成就': '十三个方面成就',
  }),
)

const congressNumbers =
  '一 二 三 四 五 六 七 八 九 十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十'.split(' ')
for (const [i, number] of congressNumbers.entries()) {
  const label = '中共' + number + '大'
  aliases.set('党的' + number + '大', label)
  for (const prefix of ['', '中共', '中国共产党', '党的']) {
    aliases.set(prefix + (i + 1) + '大', label)
    for (const n of [number, i + 1]) aliases.set(prefix + '第' + n + '次全国代表大会', label)
  }
}

// Avoid counting 十八大 as 八大, or 二十大 as 十大.
export function matchPosition(value: string, term: string) {
  const text = value.toLowerCase()
  let at = text.indexOf(term)
  if (/^[一二三四五六七八九十]大/.test(term)) {
    while (at > 0 && /[一二三四五六七八九十]/.test(text[at - 1])) at = text.indexOf(term, at + 1)
  }
  return at
}

export function searchCatalog(catalog: SearchTopic[], query: string) {
  const input = query
    .trim()
    .toLowerCase()
    .replace(/[０-９]/g, (d) => d.normalize('NFKC'))
  const keyword = input.replace(/(?:是什么|有哪些|在哪一条)[？?]?$|[？?]$/, '').trim()
  const hits = matchCatalog(catalog, input)
  return hits.length || !keyword || keyword === input ? hits : matchCatalog(catalog, keyword)
}

function matchCatalog(catalog: SearchTopic[], input: string) {
  const alias = aliases.get(input)
  const terms = alias ? [input, alias] : [input]
  return catalog
    .flatMap((topic) =>
      topic.entries.flatMap((entry) => {
        const { label, title, summary, year, blocks = [] } = entry
        const match = (value = '') => terms.some((term) => matchPosition(value, term) >= 0)
        const heading = input && blocks.find((b) => b.heading && match(b.text))
        const block = heading || (input && blocks.find((b) => match(b.text)))
        const metadata = [topic.title, topic.category, label, title, summary, year].join(' ')
        const rank = [
          match(label),
          match(title),
          !!year && match(year),
          !!heading,
          match(summary),
          !!block,
          match(metadata),
        ].indexOf(true)
        if (rank < 0) return []
        const excerpt = input && rank <= 1 && blocks[0]?.section === title
        const context = block
          ? block.text + (heading ? '　' + (blocks[blocks.indexOf(block) + 1]?.text ?? '') : '')
          : excerpt
            ? blocks[0].text
            : summary
        const term = terms.find((t) => matchPosition(context, t) >= 0) ?? input
        const pos = matchPosition(context, term)
        const start = Math.max(0, pos - 32)
        const end = Math.max(start + 110, pos + term.length)
        const snippet =
          (start ? '…' : '') + context.slice(start, end) + (end < context.length ? '…' : '')
        // In an excerpt the section heading is the page title, outside the body.
        const section = block ? block.section : excerpt ? title : undefined
        const sectionSources = section
          ? entry.sources?.filter((s) => s.sections?.includes(section))
          : undefined
        return [
          {
            sectionSources,
            ...entry,
            topic: topic.title,
            rank,
            snippet,
            term,
            url:
              block &&
              (rank > 2 || alias || section) &&
              !(entry.key.startsWith('congress/') && rank === 0)
                ? entry.url + '#' + block.id
                : entry.url,
          },
        ]
      }),
    )
    .sort((a, b) => a.rank - b.rank)
}
