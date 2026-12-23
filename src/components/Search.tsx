import { useEffect, useRef, useState } from 'react'
import { Search as Glass, X, ArrowUpRight } from 'lucide-react'
import type { Catalog } from '../lib/data'
export default function Search({ catalog }: { catalog: Catalog }) {
  const dialog = useRef<HTMLDialogElement>(null),
    field = useRef<HTMLInputElement>(null)
  const [query, set] = useState('')
  function open() {
    set('')
    dialog.current?.showModal()
    field.current?.focus()
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        open()
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [])
  const hits = catalog.flatMap((t) =>
    t.entries
      .filter((e) =>
        [t.title, t.category, e.label, e.title, e.summary, e.year]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      )
      .map((e) => ({ ...e, topic: t.title })),
  )
  return (
    <>
      <button className="search" onClick={open} aria-label="搜索知识">
        <Glass size={17} />
        <span>搜索知识</span>
        <kbd>⌘ K</kbd>
      </button>
      <dialog
        aria-label="搜索知识"
        ref={dialog}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        <div className="field flex gap-3 items-center">
          <Glass size={20} />
          <input
            ref={field}
            value={query}
            onChange={(e) => set(e.target.value)}
            placeholder="搜索专题、标题、摘要或年份"
            aria-label="搜索关键词"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && hits.length) location.href = hits[0].url
            }}
          />
          <button aria-label="关闭" onClick={() => dialog.current?.close()}>
            <X size={19} />
          </button>
        </div>
        <div className="results">
          {hits.map((e) => (
            <a key={e.key} href={e.url}>
              <small>
                {e.topic} · {e.label}
              </small>
              <div className="flex justify-between">
                {e.title}
                <ArrowUpRight size={18} />
              </div>
            </a>
          ))}
          {!hits.length && <p>没有找到相关内容，试试其他关键词。</p>}
        </div>
      </dialog>
    </>
  )
}
