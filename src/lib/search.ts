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
    党的宗旨: '根本宗旨',
    党的根本宗旨: '根本宗旨',
    中国共产党的宗旨: '根本宗旨',
    党的初心和使命: '初心使命',
    党的初心使命: '初心使命',
    '10个明确': '十个明确',
    '3个务必': '三个务必',
    '4个意识': '四个意识',
    '4个自信': '四个自信',
    '14个坚持': '十四个坚持',
    '6个必须坚持': '六个必须坚持',
    '8大': '中共八大',
    中共第八次全国代表大会: '中共八大',
  }),
)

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
  const input = query.trim().toLowerCase()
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
        const context = block
          ? block.text + (heading ? '　' + (blocks[blocks.indexOf(block) + 1]?.text ?? '') : '')
          : summary
        const term = terms.find((t) => matchPosition(context, t) >= 0) ?? input
        const pos = matchPosition(context, term)
        const start = Math.max(0, pos - 32)
        const end = Math.max(start + 110, pos + term.length)
        const snippet =
          (start ? '…' : '') + context.slice(start, end) + (end < context.length ? '…' : '')
        return [
          {
            ...entry,
            topic: topic.title,
            rank,
            snippet,
            term,
            url: block && (rank > 2 || alias) ? entry.url + '#' + block.id : entry.url,
          },
        ]
      }),
    )
    .sort((a, b) => a.rank - b.rank)
}
