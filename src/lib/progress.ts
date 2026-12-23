import { useEffect, useState } from 'react'

export type Progress = Record<string, { time: number; state: 'review' | 'done' | 'reading' }>
const storageKey = 'zhimai:v1'
// Earlier builds appended a content hash. Keep the most recent mark after copy edits.
export function byEntry(data: Progress): Progress {
  const result: Progress = {}
  for (const [key, record] of Object.entries(data)) {
    if (!record || !Number.isFinite(record.time)) continue
    const id = key.replace(/^(.*?\/[^/]+)\/[0-9a-f]{12}$/, '$1')
    if (!result[id] || result[id].time < record.time) result[id] = record
  }
  return result
}
function load(): Progress {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey) || '{}')
    if (data && typeof data === 'object' && !Array.isArray(data)) return byEntry(data)
  } catch {}
  return {}
}
export function useProgress(current?: string) {
  const [progress, setProgress] = useState<Progress>({})
  const [error, setError] = useState(false)
  useEffect(() => {
    const refresh = () => setProgress(load())
    if (current) {
      update(current, load()[current]?.state || 'reading')
    } else refresh()
    window.addEventListener('storage', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      window.removeEventListener('storage', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [current])
  function update(key: string, state: Progress[string]['state']) {
    const next = { ...progress, ...load(), [key]: { time: Date.now(), state } }
    setProgress(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setError(false)
    } catch {
      setError(true)
    }
  }
  return { progress, update, error }
}
