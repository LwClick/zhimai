import { compile, formatYear } from './library.ts'
const notes = import.meta.glob('../../content/notes/**/*.md', {
  query: '?raw',
  eager: true,
  import: 'default',
}) as Record<string, string>
const topics = import.meta.glob('../../content/topics/*.yaml', {
  query: '?raw',
  eager: true,
  import: 'default',
}) as Record<string, string>
export const library = compile(notes, topics)
export const base = import.meta.env.BASE_URL.replace(/\/?$/, '/')
export const catalog = library.map((t) => ({
  ...t,
  art: base + t.cover + '.webp',
  entries: t.entries.map(({ id, title, summary, label, time }) => ({
    id,
    label,
    title,
    summary,
    year: time ? formatYear(time.start) : undefined,
    key: t.id + '/' + id,
    url: base + 'read/' + t.id + '/' + id + '/',
  })),
}))
export type Catalog = typeof catalog
