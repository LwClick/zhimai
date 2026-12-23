import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

// Only regular files under the two public content roots. Never follow a linked draft.
function read(dir: string, ext: string) {
  const files: Record<string, string> = {}
  for (const file of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!file.isFile() || !file.name.endsWith(ext)) continue
    const path = join(file.parentPath, file.name)
    files[path] = readFileSync(path, 'utf8')
  }
  return files
}

export function readLibrary() {
  return { notes: read('content/notes', '.md'), topics: read('content/topics', '.yaml') }
}
