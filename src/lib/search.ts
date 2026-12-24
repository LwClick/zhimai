import type { Topic } from './library.ts'
import type { Catalog } from './data.ts'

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
        year: time?.start.slice(0, 4),
        blocks,
        sources,
      }
    }),
  }))
}

const aliases = new Map(
  Object.entries({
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
