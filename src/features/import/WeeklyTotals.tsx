import { ChevronDown } from 'lucide-react'
import type { Week } from '../../api/generated/model/index.ts'
import { formatPeriod } from '../../components/date.ts'
import { sectionTitleClass } from '../../components/layout.ts'
import Plate from '../../components/Plate.tsx'
import { plateDiameter, plateTone } from '../../components/plates.ts'
import Totals from '../../components/Totals.tsx'

type Props = {
  weeks: Week[]
  unassignedLineCount: number
  /** 답하거나 고칠 줄이 남아 있는지 */
  hasLinesToFix: boolean
}

/** 메모에서 읽은 주간 합계. 최근 주를 먼저 펼쳐 보여준다. */
export default function WeeklyTotals({ weeks, unassignedLineCount, hasLinesToFix }: Props) {
  const [latest, ...earlier] = weeks.toSorted((a, b) => b.start.localeCompare(a.start))
  const max = Math.max(...weeks.map((week) => week.totals.volumeKg), 0)
  return (
    <section id="weeks" aria-labelledby="weeks-title">
      <h2 id="weeks-title" className={sectionTitleClass}>
        주간 합계
      </h2>
      {latest === undefined ? (
        <p className="mt-2">
          {hasLinesToFix
            ? '아직 합계를 낼 기록이 없습니다. 확인할 줄에 답하거나 해석하지 못한 줄을 고쳐 주세요.'
            : '메모에서 운동 기록을 찾지 못했습니다. 날짜와 종목, 세트를 적은 메모인지 확인해 주세요.'}
        </p>
      ) : (
        <div className="mt-3">
          <h3 className="mb-1 font-medium text-muted">{formatPeriod(latest.start, latest.end)}</h3>
          <Totals totals={latest.totals} exclusions={latest.exclusions} />
        </div>
      )}
      {earlier.length > 0 && (
        <ul className="mt-5 border-t border-line">
          {earlier.map((week) => (
            <li key={week.start} className="border-b border-line">
              <details className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden">
                  <span aria-hidden className="flex size-10 shrink-0 items-center justify-center">
                    <span style={{ width: `${Math.max(plateDiameter(week.totals.volumeKg, max) * 100, 20)}%` }}>
                      <Plate tone={plateTone(week.totals.volumeKg, max)} />
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-medium">{formatPeriod(week.start, week.end)}</h3>
                    {Object.values(week.exclusions).some((count) => count > 0) && (
                      <p className="text-sm text-muted">빠진 항목 있음</p>
                    )}
                  </div>
                  <span className="font-bold tabular-nums">{week.totals.volumeKg.toLocaleString('ko-KR')}kg</span>
                  <ChevronDown aria-hidden size={18} className="shrink-0 text-muted group-open:rotate-180" />
                </summary>
                <div className="pt-1 pb-5">
                  <Totals totals={week.totals} exclusions={week.exclusions} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
      {unassignedLineCount > 0 && (
        <p className="mt-3 text-sm">날짜를 알 수 없는 줄 {unassignedLineCount}개는 어느 주에도 넣지 않았습니다.</p>
      )}
    </section>
  )
}
