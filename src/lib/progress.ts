import { useEffect, useState } from 'react'

export const states = ['review', 'done', 'reading'] as const
export type State = (typeof states)[number]
export type Progress = Record<string, { time: number; state: State }>
const storageKey = 'zhimai:v1'

function validRecord(value: unknown): value is Progress[string] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  return (
    typeof record.time === 'number' &&
    Number.isFinite(record.time) &&
    states.includes(record.state as State)
  )
}

// Earlier builds appended a content hash. Keep the most recent mark after copy edits.
export function byEntry(data: Record<string, unknown>): Progress {
  const result: Progress = {}
  for (const [key, record] of Object.entries(data)) {
    if (!validRecord(record)) continue
    const id = key.replace(/^(.*?\/[^/]+)\/[0-9a-f]{12}$/, '$1')
    if (!result[id] || result[id].time < record.time)
      result[id] = { time: record.time, state: record.state }
  }
  return result
}

export function parseProgress(text: string): Progress {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw Error('文件不是有效的 JSON')
  }
  if (!data || typeof data !== 'object' || Array.isArray(data))
    throw Error('记录文件格式不正确')
  return byEntry(data as Record<string, unknown>)
}

export function mergeProgress(current: Progress, incoming: Progress): Progress {
  const merged: Progress = { ...current }
  for (const [key, record] of Object.entries(byEntry(incoming))) {
    if (!merged[key] || merged[key].time < record.time) merged[key] = record
  }
  return merged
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
  function write(next: Progress) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setProgress(next)
      setError(false)
      return true
    } catch {
      setError(true)
      return false
    }
  }
  function update(key: string, state: State) {
    write({ ...progress, ...load(), [key]: { time: Date.now(), state } })
  }
  function merge(incoming: Progress) {
    return write(mergeProgress(load(), incoming))
  }
  return { progress, update, merge, error }
}
