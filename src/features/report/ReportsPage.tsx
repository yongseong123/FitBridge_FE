import { keepPreviousData } from '@tanstack/react-query'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useGetMonthlyReport, useGetWeeklyReport, useGetWorkouts } from '../../api/generated/endpoints/index.ts'
import type { ReportResponse, SavedSessionItem } from '../../api/generated/model/index.ts'
import { buttonClass } from '../../components/button.ts'
import { cn } from '../../components/cn.ts'
import {
  addDays,
  addMonths,
  formatDate,
  formatFullDate,
  formatPeriod,
  isDate,
  monday,
  today,
} from '../../components/date.ts'
import { sectionTitleClass, titleClass } from '../../components/layout.ts'
import QueryState from '../../components/QueryState.tsx'
import { describeSets, exerciseLabel } from '../../components/sets.ts'
import CsvExport from './CsvExport.tsx'
import { type Metric, METRICS } from './metrics.ts'
import { MonthCharts, WeekCharts } from './ReportCharts.tsx'
import Totals from './Totals.tsx'

type Period = 'week' | 'month'

/** 저장한 기록의 주간·월간 통계. 보고 있는 기간은 주소에 남겨 새로고침하거나 뒤로 가도 그대로다. */
export default function ReportsPage() {
  const [params, setParams] = useSearchParams()
  const [metric, setMetric] = useState<Metric>('volumeKg')
  const period: Period = params.get('period') === 'month' ? 'month' : 'week'
  const requested = params.get('date')
  const date = isDate(requested) ? requested : today()
  const start = period === 'week' ? monday(date) : `${date.slice(0, 7)}-01`
  const end = period === 'week' ? addDays(start, 6) : addDays(addMonths(start, 1), -1)
  const includesToday = start <= today() && today() <= end

  // 다른 기간을 불러오는 동안 앞의 그래프를 흐리게 남겨, 보던 자리가 위로 밀려나지 않게 한다.
  const weekly = useGetWeeklyReport(
    { start },
    { query: { enabled: period === 'week', placeholderData: keepPreviousData } },
  )
  const monthly = useGetMonthlyReport(
    { month: start.slice(0, 7) },
    { query: { enabled: period === 'month', placeholderData: keepPreviousData } },
  )
  const report = period === 'week' ? weekly : monthly

  function move(nextPeriod: Period, nextDate: string) {
    setParams({ period: nextPeriod, date: nextDate }, { replace: true })
  }

  function step(direction: 1 | -1) {
    move(period, period === 'week' ? addDays(start, 7 * direction) : addMonths(start, direction))
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={titleClass}>통계</h1>
        <div role="group" aria-label="기간" className="flex rounded-2xl bg-tint p-1">
          {(['week', 'month'] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={period === value}
              className={cn(
                'min-h-11 rounded-xl px-6 font-medium text-muted transition-colors',
                period === value && 'bg-ink font-bold text-page',
              )}
              onClick={() => move(value, date)}
            >
              {value === 'week' ? '주간' : '월간'}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-1">
        <div className="flex items-center gap-1">
          <button type="button" aria-label="이전 기간" className={stepClass} onClick={() => step(-1)}>
            <ChevronLeft aria-hidden />
          </button>
          <h2 aria-live="polite" className="text-lg font-bold sm:text-xl">
            {period === 'week' ? formatPeriod(start, end) : `${start.slice(0, 4)}년 ${Number(start.slice(5, 7))}월`}
          </h2>
          <button type="button" aria-label="다음 기간" className={stepClass} onClick={() => step(1)}>
            <ChevronRight aria-hidden />
          </button>
        </div>
        {!includesToday && (
          <button
            type="button"
            className={buttonClass('secondary', 'px-3 text-sm whitespace-nowrap sm:ml-auto')}
            onClick={() => move(period, today())}
          >
            {period === 'week' ? '이번 주' : '이번 달'}
          </button>
        )}
      </div>
      <QueryState isPending={report.isPending} isError={report.isError} onRetry={() => void report.refetch()} />
      {report.isSuccess && (
        <div aria-busy={report.isPlaceholderData} className={cn('mt-4', report.isPlaceholderData && 'opacity-40')}>
          <Report report={report.data} period={period} metric={metric} onMetricChange={setMetric} />
        </div>
      )}
      <Workouts key={start} from={start} to={end} />
      <CsvExport key={`csv-${start}-${end}`} from={start} to={end} />
    </>
  )
}

const stepClass = 'flex size-11 items-center justify-center rounded-2xl hover:bg-raise first:-ml-2.5'

type ReportProps = {
  report: ReportResponse
  period: Period
  metric: Metric
  onMetricChange: (metric: Metric) => void
}

function Report({ report, period, metric, onMetricChange }: ReportProps) {
  const hasRecords = report.days.length > 0 || report.trend.some((total) => total.successfulSets > 0)
  return (
    <>
      <Totals totals={report.totals} exclusions={report.exclusions} large />
      {hasRecords && (
        <section aria-label="그래프" className="mt-10">
          <div role="group" aria-label="그래프로 나타낼 값" className="mb-8 flex flex-wrap gap-2">
            {METRICS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={metric === value}
                className={cn(
                  'min-h-11 rounded-full border border-field px-5 font-medium text-muted transition-colors hover:border-ink',
                  metric === value && 'border-ink bg-ink font-bold text-page',
                )}
                onClick={() => onMetricChange(value)}
              >
                {label}
              </button>
            ))}
          </div>
          {period === 'week' ? (
            <WeekCharts report={report} metric={metric} />
          ) : (
            <MonthCharts report={report} metric={metric} />
          )}
          {report.days.length > 0 && <DayTable days={report.days} />}
        </section>
      )}
    </>
  )
}

function DayTable({ days }: { days: ReportResponse['days'] }) {
  return (
    <details className="mt-10">
      <summary className="min-h-11 cursor-pointer content-center text-muted">날짜별 표로 보기</summary>
      <table className="w-full max-w-3xl text-right tabular-nums">
        <thead className="text-muted">
          <tr className="border-b border-line">
            <th className="py-2 text-left font-medium">날짜</th>
            {METRICS.map(({ value, label }) => (
              <th key={value} className="py-2 font-medium">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map((day) => (
            <tr key={day.date} className="border-b border-line">
              <th className="py-2 text-left font-medium">{formatDate(day.date)}</th>
              {METRICS.map(({ value, unit }) => (
                <td key={value} className="py-2">
                  {day[value].toLocaleString('ko-KR')}
                  {unit}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  )
}

function Workouts({ from, to }: { from: string; to: string }) {
  const workouts = useGetWorkouts({ from, to })
  return (
    <section aria-labelledby="workouts-title" className="mt-16">
      <h2 id="workouts-title" className={sectionTitleClass}>
        저장한 기록
      </h2>
      <QueryState isPending={workouts.isPending} isError={workouts.isError} onRetry={() => void workouts.refetch()} />
      {workouts.isSuccess && workouts.data.sessions.length === 0 && (
        <p className="mt-3">
          이 기간에 저장한 기록이 없습니다.{' '}
          <Link to="/memo" className="font-semibold text-link underline underline-offset-4">
            메모 붙여넣기
          </Link>
        </p>
      )}
      {workouts.isSuccess && workouts.data.sessions.length > 0 && (
        <ul className="mt-5 border-t border-line">
          {workouts.data.sessions
            .toSorted((a, b) => b.date.localeCompare(a.date) || a.sequence - b.sequence)
            .map((session) => (
              <Workout key={session.sessionId} session={session} />
            ))}
        </ul>
      )}
    </section>
  )
}

function Workout({ session }: { session: SavedSessionItem }) {
  return (
    <li className="border-b border-line py-6 md:grid md:grid-cols-[16rem_minmax(0,1fr)] md:gap-6">
      <h3 className="text-lg font-bold">
        {formatFullDate(session.date)}
        {session.sequence > 1 && ` ${session.sequence}번째`}
      </h3>
      <dl className="mt-2 space-y-2 md:mt-0">
        {session.exercises.map((exercise, index) => (
          // 한 기록에 같은 종목이 두 번 나올 수 있다.
          <div key={`${index}:${exercise.name}`} className="sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
            <dt className="font-medium">{exerciseLabel(exercise.name, exercise.standardName)}</dt>
            <dd className="text-muted">{describeSets(exercise.sets)}</dd>
          </div>
        ))}
      </dl>
    </li>
  )
}
