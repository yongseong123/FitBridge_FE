import type { RepDistribution, RepRange } from '../../api/generated/model/index.ts'
import { cn } from '../../components/cn.ts'

const TONES = ['bg-reps-low', 'bg-reps-middle', 'bg-reps-high']

/** 성공한 세트를 한 세트의 횟수로 나눈 막대 */
export default function RepRanges({ reps }: { reps: RepDistribution }) {
  return (
    <div>
      <div aria-hidden className="flex h-10 gap-0.5 overflow-hidden rounded">
        {reps.ranges.map(
          (range, index) =>
            range.sets > 0 && (
              <span key={range.minReps} className={TONES[index]} style={{ flexGrow: range.sets, flexBasis: 0 }} />
            ),
        )}
      </div>
      <ul className="mt-4 space-y-2">
        {reps.ranges.map((range, index) => (
          <li key={range.minReps} className="flex items-center gap-3">
            <span aria-hidden className={cn('size-3 rounded-sm', TONES[index])} />
            <span className="font-medium">{rangeLabel(range)}</span>
            <span className="ml-auto text-muted tabular-nums">{range.sets.toLocaleString('ko-KR')}세트</span>
          </li>
        ))}
      </ul>
      {reps.setsWithoutReps > 0 && (
        <p className="mt-3 text-sm text-muted">횟수가 없는 {reps.setsWithoutReps}세트는 뺐습니다.</p>
      )}
    </div>
  )
}

function rangeLabel({ minReps, maxReps }: RepRange): string {
  if (maxReps === null) {
    return `${minReps}회 이상`
  }
  return minReps === 0 ? `${maxReps}회 이하` : `${minReps}~${maxReps}회`
}
