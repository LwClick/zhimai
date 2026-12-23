import { readFileSync, readdirSync } from 'node:fs'
import { compile } from '../src/lib/library.ts'
const read = (dir: string, ext: string) =>
  Object.fromEntries(
    readdirSync(dir, { recursive: true, encoding: 'utf8' })
      .filter((f) => f.endsWith(ext))
      .map((f) => [f, readFileSync(dir + '/' + f, 'utf8')]),
  )
const library = compile(read('content/notes', '.md'), read('content/topics', '.yaml'))
const topic = library.find((t) => t.id === process.argv[2])
if (!topic) throw Error('可选专题：' + library.map((t) => t.id).join('、'))
const sections = topic.entries.map((e, i) => {
  const seconds = 15
  return {
    index: i + 1,
    ref: e.id,
    version: e.version,
    seconds,
    title: e.title,
    narration:
      e.summary ||
      e.html
        .replace(/<[^>]*>/g, '')
        .trim()
        .split('。')[0] + '。',
    prompt: e.quiz?.q,
    sources: e.sources,
  }
})
console.log(JSON.stringify({ id: topic.id, title: topic.title, sections }, null, 2))
