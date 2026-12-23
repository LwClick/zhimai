import { useState } from 'react'
import { useProgress } from '../lib/progress'
import { Check, RotateCcw } from 'lucide-react'
export default function Recall({ id, quiz }: { id: string; quiz?: { q: string; a: string } }) {
  const { progress, update, error } = useProgress(id)
  const [open, set] = useState(false)
  const state = progress[id]?.state
  return (
    <div className="recall">
      <div className="flex justify-between">
        <small>{quiz ? '课后自测' : '阅读进度'}</small>
        <small role="status">
          {error
            ? '浏览器未能保存进度'
            : state === 'done'
              ? '已掌握'
              : state === 'review'
                ? '已加入待复习'
                : ''}
        </small>
      </div>
      {quiz && <h3>{quiz.q}</h3>}
      {!open && quiz ? (
        <button onClick={() => set(true)}>查看答案</button>
      ) : (
        <>
          {quiz && <p>{quiz.a}</p>}
          <div className="flex gap-3">
            <button aria-pressed={state === 'review'} onClick={() => update(id, 'review')}>
              <RotateCcw size={15} />
              待复习
            </button>
            <button aria-pressed={state === 'done'} onClick={() => update(id, 'done')}>
              <Check size={16} />
              已掌握
            </button>
          </div>
        </>
      )}
    </div>
  )
}
