import { Link } from 'react-router'
import { useGetWeeklyReport } from '../../api/generated/endpoints/index.ts'
import { buttonClass } from '../../components/button.ts'
import { cn } from '../../components/cn.ts'
import { formatPeriod, monday, today } from '../../components/date.ts'
import { containerClass, titleClass } from '../../components/layout.ts'
import PlateRow from '../../components/PlateRow.tsx'
import QueryState from '../../components/QueryState.tsx'
import Totals from '../../components/Totals.tsx'

/** 로그인한 사람의 메인페이지. 이번 주에 저장한 기록을 보여준다. */
export default function ThisWeek() {
  const report = useGetWeeklyReport({ start: monday(today()) })
  const days = report.data?.days ?? []
  return (
    <section aria-labelledby="week-title" className={cn(containerClass, 'overflow-x-clip pt-8 pb-16 md:pt-12')}>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
        <div>
          <h1 id="week-title" className={titleClass}>
            {report.isSuccess && days.length === 0 ? '이번 주 기록이 아직 없습니다' : '이번 주에 든 무게'}
          </h1>
          {report.isSuccess && (
            <p className="mt-2 text-lg text-muted">{formatPeriod(report.data.start, report.data.end)}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/memo" className={buttonClass('primary', 'min-h-14 px-7')}>
            메모 붙여넣기
          </Link>
          <Link to="/reports" className={buttonClass('secondary', 'min-h-14 px-7')}>
            통계 보기
          </Link>
        </div>
      </div>
      <QueryState isPending={report.isPending} isError={report.isError} onRetry={() => void report.refetch()} />
      {report.isSuccess &&
        (days.length > 0 ? (
          <>
            <Totals totals={report.data.totals} exclusions={report.data.exclusions} large className="mt-8" />
            <PlateRow
              label="날짜별 볼륨"
              days={days.map((day) => ({ date: day.date, value: day.volumeKg }))}
              unit="kg"
              rolling
              className="mt-10"
            />
          </>
        ) : (
          <>
            <p className="mt-8 max-w-md text-lg leading-relaxed text-muted">
              이번 주에 적은 메모를 붙여넣고 저장하면, 운동한 날마다 이 바닥에 원판이 하나씩 섭니다.
            </p>
            <div aria-hidden className="mt-40 border-b-2 border-field" />
          </>
        ))}
    </section>
  )
}
