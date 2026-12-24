import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ListTree,
  Waypoints,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import type { Catalog } from '../lib/data'
import { useEffect, useState } from 'react'
import { useProgress } from '../lib/progress'

function categoryList(catalog: Catalog) {
  const names = [...new Set(catalog.map((t) => t.category))]
  const preferred = ['党史与党建', '政治制度', '中国历史']
  return [
    '全部',
    ...preferred.filter((name) => names.includes(name)),
    ...names.filter((name) => !preferred.includes(name)),
  ]
}

export default function Shelf({ catalog }: { catalog: Catalog }) {
  const [index, setIndex] = useState(0)
  const { progress } = useProgress()
  const [category, setCategory] = useState('全部')
  const categories = categoryList(catalog)
  const visible = catalog.filter((t) => category === '全部' || t.category === category)
  useEffect(() => {
    const requested = new URLSearchParams(location.search).get('category')
    if (requested && categories.includes(requested)) setCategory(requested)
  }, [])
  function selectCategory(name: string) {
    setCategory(name)
    const url = new URL(location.href)
    if (name === '全部') url.searchParams.delete('category')
    else url.searchParams.set('category', name)
    history.replaceState(history.state, '', url.toString())
  }
  const hero = catalog[index]
  const years = hero.entries.flatMap((e) => (e.year ? [e.year] : []))
  const period =
    years.length > 1 && years[0] !== years.at(-1) ? years[0] + ' — ' + years.at(-1) : years[0]
  function start(t: Catalog[number]) {
    const last = t.entries
      .filter((e) => progress[e.key])
      .sort((a, b) => progress[b.key].time - progress[a.key].time)[0]
    const next = t.entries.find((e) => progress[e.key]?.state !== 'done')
    return {
      url: (last && progress[last.key].state !== 'done' ? last : (next ?? t.entries[0])).url,
      label: !last ? '开始阅读' : next ? '继续阅读' : '重新阅读',
    }
  }
  const { url, label } = start(hero)
  return (
    <>
      <section className={'feature ' + hero.theme} data-cover={hero.cover}>
        <img key={hero.id} src={hero.art} alt="" fetchPriority="high" />
        <div className="featureText" aria-live="polite">
          <div className="eyebrow flex items-center gap-3">
            <i />
            精选专题 <span>/</span>{' '}
            {hero.view === 'timeline' ? period || hero.category : hero.category}
          </div>
          <h1 className={hero.title.length >= 9 ? 'long-title' : undefined}>{hero.title}</h1>
          <p>{hero.summary}</p>
          <a className="solid" href={url}>
            {label}
            <ArrowRight size={17} />
          </a>
        </div>
        {catalog.length > 1 && (
          <div className="switch flex items-center gap-3">
            <button
              aria-label="上一个专题"
              onClick={() => setIndex((index + catalog.length - 1) % catalog.length)}
            >
              <ChevronLeft size={18} />
            </button>
            <span>
              {String(index + 1).padStart(2, '0')} / {String(catalog.length).padStart(2, '0')}
            </span>
            <button aria-label="下一个专题" onClick={() => setIndex((index + 1) % catalog.length)}>
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </section>
      <div className="shelfHead flex items-center justify-between">
        <h2>专题书架</h2>
        <span>
          {visible.length} 个专题{' / '}
          {new Set(visible.flatMap((t) => t.entries.map((e) => e.id))).size} 篇笔记
        </span>
      </div>
      <div role="group" aria-label="筛选专题" className="categories">
        {categories.map((name) => (
          <button
            key={name}
            aria-pressed={category === name}
            onClick={() => selectCategory(name)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="shelf">
        {visible.map((t) => {
          const read = t.entries.filter((e) => progress[e.key]?.state === 'done').length
          return (
            <a className={'cover ' + t.theme} href={start(t).url} key={t.id}>
              <div className="picture">
                <img src={t.art} loading="lazy" alt="" />
              </div>
              <div className="coverInfo">
                <small className="flex gap-2 items-center">
                  {t.view === 'timeline' ? <Waypoints size={15} /> : <ListTree size={15} />}
                  {t.category} <span>·</span> {t.view === 'timeline' ? '时间轴' : '章节'}
                </small>
                <h3>{t.title}</h3>
                <p>{t.summary}</p>
                <div className="meta flex items-center justify-between">
                  <span className="flex gap-2 items-center">
                    <BookOpen size={15} />
                    {read
                      ? '已掌握 ' + read + ' / ' + t.entries.length
                      : '共 ' + t.entries.length + ' 节'}
                  </span>
                  <ArrowUpRight size={19} />
                </div>
              </div>
            </a>
          )
        })}
      </div>
    </>
  )
}
