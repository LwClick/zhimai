import type { Catalog } from '../lib/data'
import { parseProgress, useProgress } from '../lib/progress'
import { useRef, useState, type ChangeEvent } from 'react'
export default function Study({ catalog }: { catalog: Catalog }) {
  const { progress, merge } = useProgress()
  const [review, set] = useState(false)
  const [message, setMessage] = useState('')
  const file = useRef<HTMLInputElement>(null)
  const history = catalog
    .flatMap((t) => t.entries.map((e) => ({ ...e, topic: t.title })))
    .filter((e) => progress[e.key])
    .sort((a, b) => progress[b.key].time - progress[a.key].time)
  const pending = history.filter((e) => progress[e.key].state === 'review')
  const list = review ? pending : history
  function exportRecords() {
    const count = Object.keys(progress).length
    if (!count) {
      setMessage('还没有可导出的学习记录。')
      return
    }
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `zhimai-progress-${new Date().toISOString().slice(0, 10)}.json`
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage(`已导出 ${count} 条记录。`)
  }
  async function importRecords(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (!selected) return
    try {
      const records = parseProgress(await selected.text())
      const count = Object.keys(records).length
      if (!count) {
        setMessage('文件中没有有效的学习记录。')
        return
      }
      if (!merge(records)) {
        setMessage('导入失败：浏览器未能写入本地进度。')
        return
      }
      setMessage(`已导入 ${count} 条记录，与本地进度合并。`)
    } catch (error) {
      setMessage('导入失败：' + (error instanceof Error ? error.message : '文件无法读取'))
    }
  }
  return (
    <section className="study">
      <h1>我的学习</h1>
      <p>进度只保存在当前浏览器，清除站点数据后会重置。可导出 JSON 备份或导入旧记录。</p>
      <div className="studyActions">
        <button onClick={exportRecords}>导出记录</button>
        <button onClick={() => file.current?.click()}>导入记录</button>
        <input ref={file} type="file" accept="application/json" hidden onChange={importRecords} />
        {message && <span role="status">{message}</span>}
      </div>
      <div className="flex gap-6 my-7">
        <button aria-pressed={!review} onClick={() => set(false)}>
          最近阅读 · {history.length}
        </button>
        <button aria-pressed={review} onClick={() => set(true)}>
          待复习 · {pending.length}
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
          <h2>{review ? '暂时没有待复习的内容' : '从一篇笔记开始'}</h2>
          <a className="solid" href={catalog[0].entries[0].url}>
            阅读《{catalog[0].title}》 →
          </a>
        </div>
      )}
    </section>
  )
}
