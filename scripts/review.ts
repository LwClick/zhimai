import { readFileSync } from 'node:fs'
import { ZodError } from 'zod'
import { compile, parseNote } from '../src/lib/library.ts'
import { readLibrary } from './read-library.ts'

function review(path: string) {
  const raw = readFileSync(path, 'utf8')
  const draft = parseNote('草稿', raw)
  const { notes, topics } = readLibrary()
  const urls = new Set(draft.sources.map((s) => s.url))
  const matches = []
  let target: string | undefined
  for (const [file, text] of Object.entries(notes)) {
    const note = parseNote(file, text)
    const reasons = []
    if (note.id === draft.id) {
      target = file
      reasons.push('id')
    }
    if (note.title === draft.title) reasons.push('title')
    if (note.body.trim() === draft.body.trim()) reasons.push('body')
    if (note.sources.some((s) => urls.has(s.url))) reasons.push('source')
    if (reasons.length) matches.push({ id: note.id, reasons })
  }
  // Use a synthetic key outside content/ so a new ID cannot hide an existing file.
  notes[target ?? 'draft'] = raw
  const library = compile(notes, topics)
  const usedBy = library.filter((t) => t.entries.some((e) => e.id === draft.id)).map((t) => t.id)
  return {
    mode: target ? 'revision' : 'new',
    matches,
    usedBy,
    hasQuiz: !!draft.quiz,
    sourceCount: draft.sources.length,
    original: !!draft.original,
  }
}

const args = process.argv.slice(2)
if (args.length !== 1 || !/\.md$/i.test(args[0])) {
  console.error('用法：npm run --silent review -- <草稿.md>')
  process.exitCode = 1
} else {
  try {
    console.log(JSON.stringify(review(args[0]), null, 2))
  } catch (error) {
    // YAML errors can contain private excerpts. Report only fields or public references.
    if (error instanceof ZodError) {
      for (const issue of error.issues)
        console.error(
          issue.path.join('.') || '文件头',
          issue.code === 'custom' ? issue.message : issue.code,
        )
    } else if (
      error instanceof Error &&
      /^(不存在的段落 |段落重名 |空段落 |草稿 缺少|重复 ID$)/.test(error.message)
    ) {
      console.error(error.message)
    } else {
      console.error('无法检查。请核对文件是否可读、YAML 格式和公开专题引用。')
    }
    process.exitCode = 1
  }
}
