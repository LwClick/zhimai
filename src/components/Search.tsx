import { useEffect, useRef, useState } from 'react'
import { Search as Glass, X, ArrowUpRight } from 'lucide-react'
import type { buildSearchIndex } from '../lib/search'
import { matchPosition, searchCatalog } from '../lib/search'
function Sources({ title, items }: { title: string; items: { url: string; label: string }[] }) {
  return (
    <details>
      <summary>
        {title} · {items.length}
      </summary>
      {items.map((s) => (
        <a key={s.url + s.label} href={s.url} target="_blank" rel="noopener">
          {s.label} ↗
        </a>
      ))}
    </details>
  )
}

function Highlight({ text, term }: { text: string; term: string }) {
  const at = matchPosition(text, term)
  if (!term || at < 0) return text
  return (
    <>
      {text.slice(0, at)}
      <mark>{text.slice(at, at + term.length)}</mark>
      {text.slice(at + term.length)}
    </>
  )
}

export default function Search({ indexUrl }: { indexUrl: string }) {
  const dialog = useRef<HTMLDialogElement>(null),
    field = useRef<HTMLInputElement>(null),
    results = useRef<HTMLDivElement>(null),
    hitRefs = useRef<(HTMLDivElement | null)[]>([])
  const [query, set] = useState('')
  const [catalog, setCatalog] = useState<ReturnType<typeof buildSearchIndex>>()
  const [failed, setFailed] = useState(false)
  const [active, setActive] = useState(0)
  const pending = useRef(false)
  const scrollOnMove = useRef(false)
  async function load() {
    setFailed(false)
    try {
      const response = await fetch(indexUrl)
      if (!response.ok) throw Error()
      setCatalog(await response.json())
    } catch {
      setFailed(true)
    }
  }
  function open() {
    pending.current = false
    if (!catalog) void load()
    set('')
    setActive(0)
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
  }, [catalog])
  useEffect(() => {
    results.current?.scrollTo(0, 0)
    setActive(0)
  }, [query])
  const hits = searchCatalog(catalog ?? [], query)
  hitRefs.current.length = hits.length
  const current = hits.length ? Math.min(active, hits.length - 1) : 0
  useEffect(() => {
    if (!scrollOnMove.current) return
    scrollOnMove.current = false
    hitRefs.current[current]?.scrollIntoView({ block: 'nearest' })
  }, [current])
  function go() {
    if (!catalog && !failed) pending.current = true
    const hit = hits[current]
    if (hit) {
      dialog.current?.close()
      location.href = hit.url
    }
  }
  function move(step: number) {
    if (!hits.length) return
    scrollOnMove.current = true
    setActive((value) => {
      const index = Math.min(value, hits.length - 1)
      return Math.min(Math.max(index + step, 0), hits.length - 1)
    })
  }
  useEffect(() => {
    if (pending.current && catalog && dialog.current?.open) {
      pending.current = false
      go()
    }
  }, [catalog])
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
            onChange={(e) => {
              pending.current = false
              set(e.target.value)
            }}
            placeholder="搜知识点、正文、专题或年份"
            aria-label="搜索关键词"
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing) return
              if (e.key === 'Enter') {
                e.preventDefault()
                go()
              } else if (e.key === 'ArrowDown') {
                e.preventDefault()
                move(1)
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                move(-1)
              }
            }}
          />
          {query && (
            <button
              type="button"
              className="clear"
              aria-label="清空搜索词"
              onClick={() => {
                pending.current = false
                set('')
                field.current?.focus()
              }}
            >
              清空
            </button>
          )}
          <button type="button" aria-label="关闭搜索" onClick={() => dialog.current?.close()}>
            <X size={19} />
          </button>
        </div>
        <div className="results" ref={results}>
          <p role="status">
            {failed ? (
              <button onClick={load}>索引加载失败，点击重试</button>
            ) : !catalog ? (
              '正在加载全文索引…'
            ) : !hits.length ? (
              '没有匹配的笔记，换个关键词试试。'
            ) : query.trim() ? (
              `找到 ${hits.length} 条结果 · ↑↓ 选择，回车打开`
            ) : (
              '常用速查'
            )}
          </p>
          {catalog && !query.trim() && (
            <div className="quick">
              {[
                '十个明确',
                '三个务必',
                '四个意识',
                '八大',
                '党的宗旨',
                '公务员职级',
                '国务院部门',
                '三省六部',
              ].map(
                (q) => (
                  <button
                    key={q}
                    onClick={() => {
                      set(q)
                      field.current?.focus()
                    }}
                  >
                    {q}
                  </button>
                ),
              )}
            </div>
          )}
          {hits.map((e, i) => (
            <div
              className={'hit' + (i === current ? ' active' : '')}
              key={e.key}
              ref={(node) => {
                hitRefs.current[i] = node
              }}
              onMouseEnter={() => setActive(i)}
            >
              <a href={e.url} onClick={() => dialog.current?.close()}>
                <small>
                  {e.topic} · {e.label}
                  {e.year && ' · ' + e.year}
                </small>
                <div className="flex justify-between gap-2">
                  <strong>
                    <Highlight text={e.title} term={e.term} />
                  </strong>
                  <ArrowUpRight className="shrink-0" size={18} />
                </div>
                {query.trim() && (
                  <div className="snippet">
                    <Highlight text={e.snippet} term={e.term} />
                  </div>
                )}
              </a>
              {query.trim() &&
                (e.sources?.length ? (
                  <div key={query}>
                    {e.sectionSources?.length ? (
                      <Sources title="本节出处" items={e.sectionSources} />
                    ) : null}
                    <Sources title="笔记出处" items={e.sources} />
                  </div>
                ) : (
                  <small className="px-4">原创案例</small>
                ))}
            </div>
          ))}
        </div>
      </dialog>
    </>
  )
}
