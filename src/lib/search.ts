import type { Catalog } from './data'

export function searchCatalog(catalog: Catalog, query: string) {
  const term = query.trim().toLowerCase()
  return catalog
    .flatMap((topic) =>
      topic.entries.flatMap((entry) => {
        const { label, title, summary, year } = entry
        const text = [topic.title, topic.category, label, title, summary, year].join(' ')
        if (!text.toLowerCase().includes(term)) return []
        // Keep the reading order within each group, including for an empty query.
        const rank = [label, title, year, summary, text].findIndex((field) =>
          field?.toLowerCase().includes(term),
        )
        return [{ ...entry, topic: topic.title, rank }]
      }),
    )
    .sort((a, b) => a.rank - b.rank)
}
