import { library, base } from '../lib/data'
import { buildSearchIndex } from '../lib/search'

export function GET() {
  return Response.json(buildSearchIndex(library, base))
}
