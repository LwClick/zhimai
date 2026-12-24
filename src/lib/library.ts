import { parse, parseDocument } from 'yaml'
import { covers } from './covers.ts'
import { dateKey, formatDate, formatYear, parseDate, validRange, type ParsedDate } from './date.ts'
import { z } from 'zod'
import MarkdownIt from 'markdown-it'
import { createHash } from 'node:crypto'

export { dateKey, formatDate, formatYear, parseDate, type ParsedDate }

const str = z.string().trim().min(1)
const id = str.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const date = str.refine((v) => !!parseDate(v), '无效日期')
const quiz = z.strictObject({ q: str, a: str })
const time = z
  .strictObject({ start: date, end: date.optional(), caption: str.optional() })
  .refine((t) => validRange(t.start, t.end), '时间区间倒置')

const group = z.strictObject({ name: str, duties: z.array(str).min(1) })
const link = z
  .strictObject({ from: str, action: str, to: str })
  .refine((edge) => edge.from !== edge.to, '关系两端不能相同')
const visual = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('organization'),
    title: str,
    root: str,
    groups: z.array(group).min(1),
  }),
  z.strictObject({ type: z.literal('relations'), title: str, links: z.array(link).min(1) }),
  z.strictObject({
    type: z.literal('comparison'),
    title: str,
    columns: z.tuple([str, str]).refine(([a, b]) => a !== b, '对比对象不能相同'),
    rows: z.array(z.tuple([str, str, str])).min(1),
  }),
])
export type Visual = z.infer<typeof visual>

const note = z
  .strictObject({
    id,
    title: str,
    summary: str,
    quiz: quiz.optional(),
    visual: visual.optional(),
    original: z.boolean().optional(),
    time: time.optional(),
    place: str.optional(),
    sources: z
      .array(
        z.strictObject({
          label: str,
          sections: z.array(str).min(1).optional(),
          url: z.url({ protocol: /^https?$/ }),
        }),
      )
      .default([]),
  })
  .refine((n) => n.original || n.sources.length, '请提供出处或明确标记原创')
const topic = z.strictObject({
  id,
  title: str,
  category: str,
  summary: str,
  order: z.number(),
  view: z.enum(['timeline', 'outline']),
  cover: z.enum(covers),
  theme: z.enum(['lake', 'book', 'blocks', 'globe']).default('book'),
  items: z
    .array(
      z.strictObject({
        ref: id,
        label: str,
        explore: id.optional(),
        focus: str.optional(),
        time: time.optional(),
        quiz: quiz.optional(),
      }),
    )
    .min(1),
})
const md = new MarkdownIt({ html: false }).disable('image')
// Extract only visible text, after focus selection. Identical excerpts keep the same anchor.
function renderBody(text: string, sources: z.infer<typeof note>['sources'], focus?: string) {
  const cited = new Set(sources.flatMap((s) => s.sections ?? []))
  let section = focus
  const tokens = md.parse(text, {})
  const boundaries = [{ start: 0, section: focus }]
  const blocks: { id: string; text: string; heading?: boolean; section?: string }[] = []
  const counts = new Map<string, number>()
  for (const [i, token] of tokens.entries()) {
    let target = token
    let value = token.content
    if (token.type === 'inline') {
      target = tokens[i - 1]
      if (target.tag === 'h2' && target.level === 0) {
        section = token.content
        if (cited.size) boundaries.push({ start: i - 1, section })
      }
      // Tight lists suppress their paragraph tags.
      if (target.hidden) target = tokens[i - 2]
      value = (token.children ?? [])
        .map((child) => (child.type.endsWith('break') ? ' ' : child.content))
        .join('')
    } else if (token.type !== 'fence' && token.type !== 'code_block') continue
    value = value.trim()
    if (!value) continue
    const key = 'p-' + createHash('sha256').update(value).digest('hex').slice(0, 12)
    const count = (counts.get(key) ?? 0) + 1
    counts.set(key, count)
    const id = count === 1 ? key : key + '-' + count
    target.attrSet('id', id)
    blocks.push({
      id,
      text: value,
      section: section && cited.has(section) ? section : undefined,
      heading: target.type === 'heading_open' || undefined,
    })
  }
  // Split only at top-level headings, keeping references and anchors from the same parse.
  const parts = boundaries.flatMap(({ start, section }, i) => {
    const end = boundaries[i + 1]?.start ?? tokens.length
    if (start === end) return []
    const html = md.renderer.render(tokens.slice(start, end), md.options, {})
    return [
      { html, section, sources: sources.filter((s) => section && s.sections?.includes(section)) },
    ]
  })
  return { html: parts.map((p) => p.html).join(''), parts, blocks }
}

// Use Markdown tokens so fenced examples containing "##" do not split a note.
function sectionReader(body: string) {
  const tokens = md.parse(body, {})
  const headings = tokens.flatMap((token, i) =>
    token.type === 'heading_open' && token.level === 0 && token.tag === 'h2' && token.map
      ? [{ title: tokens[i + 1].content, start: token.map[0], end: token.map[1] }]
      : [],
  )
  return (focus: string) => {
    const index = headings.findIndex((h) => h.title === focus)
    if (index === -1) throw Error('不存在的段落 ' + focus)
    if (headings.some((h, i) => i !== index && h.title === focus)) throw Error('段落重名 ' + focus)
    const text = body
      .split(/\r?\n/)
      .slice(headings[index].end, headings[index + 1]?.start)
      .join('\n')
      .trim()
    if (!text) throw Error('空段落 ' + focus)
    return text
  }
}

function unique(entries: { id: string }[]) {
  if (new Set(entries.map((x) => x.id)).size !== entries.length) throw Error('重复 ID')
}
export function parseNote(file: string, raw: string) {
  const parts = /^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/.exec(raw)
  if (!parts || !parts[2].trim()) throw Error(file + ' 缺少元数据或正文')
  // Inspect diagnostics before conversion so YAML warnings never log draft excerpts.
  const header = parseDocument(parts[1])
  if (header.errors.length) throw header.errors[0]
  if (header.warnings.length) throw Error(file + ' 文件头含不支持的 YAML 语法')
  const meta = note.parse(header.toJS())
  const sections = new Set(meta.sources.flatMap((s) => s.sections ?? []))
  if (sections.size) {
    const read = sectionReader(parts[2])
    for (const section of sections) read(section)
  }
  return { ...meta, body: parts[2] }
}
type Files = Record<string, string>
export function compile(notes: Files, topics: Files) {
  const pages = Object.entries(notes).map(([f, s]) => parseNote(f, s))
  const routes = Object.values(topics)
    .map((s) => topic.parse(parse(s)))
    .sort((a, b) => a.order - b.order)
  unique(pages)
  unique(routes)
  const index = new Map(pages.map((p) => [p.id, p]))
  return routes.map(({ items, ...t }) => {
    unique(items.map((i) => ({ id: i.ref })))
    const entries = items.map((item) => {
      const page = index.get(item.ref)
      if (!page) throw Error(t.id + ' 不存在的引用 ' + item.ref)
      if (
        item.explore &&
        !routes.find((route) => route.id === item.explore)?.items.some((i) => i.ref === item.ref)
      )
        throw Error('专题缺少目标页 ' + item.explore + '/' + item.ref)
      const { body, ...meta } = page
      const text = item.focus ? sectionReader(body)(item.focus) : body
      const version = createHash('sha256')
        .update(JSON.stringify([page, item]))
        .digest('hex')
        .slice(0, 12)
      return {
        ...meta,
        visual: item.focus ? undefined : meta.visual,
        // A section may cover a later event in a different place from the main article.
        time: item.time ?? meta.time,
        place: item.time ? undefined : meta.place,
        title: item.focus || meta.title,
        summary: item.focus ? '' : meta.summary,
        version,
        label: item.label,
        explore: item.explore,
        quiz: item.quiz || meta.quiz,
        ...renderBody(text, meta.sources, item.focus),
      }
    })
    if (t.view === 'timeline')
      entries.sort((a, b) => {
        if (!a.time) return b.time ? 1 : 0
        if (!b.time) return -1
        return dateKey(a.time.start) - dateKey(b.time.start)
      })
    return { ...t, entries }
  })
}
export type Topic = ReturnType<typeof compile>[number]
