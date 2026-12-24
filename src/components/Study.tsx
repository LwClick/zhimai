import type { Catalog } from '../lib/data'
import { useProgress } from '../lib/progress'
import { useState } from 'react'
export default function Study({ catalog }: { catalog: Catalog }) {
  const { progress } = useProgress()
  const [review, set] = useState(true)
  const history = catalog
    .flatMap((t) => t.entries.map((e) => ({ ...e, topic: t.title })))
    .filter((e) => progress[e.key])
    .sort((a, b) => progress[b.key].time - progress[a.key].time)
  const pending = history.filter((e) => progress[e.key].state === 'review')
  const list = review ? pending : history
  return (
    <section className="study">
      <h1>复习本</h1>
      <p>仅记在当前浏览器里，随手标记，方便回看。</p>
      <div className="flex gap-6 my-7">
        <button aria-pressed={review} onClick={() => set(true)}>
          待复习 · {pending.length}
        </button>
        <button aria-pressed={!review} onClick={() => set(false)}>
          最近阅读 · {history.length}
        </button>
      </div>
      {list.map((e) => (
        <a className="record flex justify-between items-center" key={e.key} href={e.url}>
          <span>
            <small>
              {e.topic} / {e.label}
            </small>
            <strong>{e.title}</strong>
          </span>
          <small>
            {{ done: '已掌握', review: '待复习', reading: '阅读中' }[progress[e.key].state]} →
          </small>
        </a>
      ))}
      {!list.length && (
        <div className="empty">
          <h2>{review && history.length ? '暂时没有待复习的内容' : '从一篇笔记开始'}</h2>
          {review && history.length ? (
            <>
              <p>在每节末尾点「待复习」，就会出现在这里。</p>
              <button className="solid" onClick={() => set(false)}>
                查看最近阅读 · {history.length}
              </button>
            </>
          ) : (
            <a className="solid" href={catalog[0].entries[0].url}>
              阅读《{catalog[0].title}》 →
            </a>
          )}
        </div>
      )}
    </section>
  )
}
