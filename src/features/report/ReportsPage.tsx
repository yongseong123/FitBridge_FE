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
import PlateMonth from '../../components/PlateMonth.tsx'
import PlateRow from '../../components/PlateRow.tsx'
import QueryState from '../../components/QueryState.tsx'
import { describeSets, exerciseLabel } from '../../components/sets.ts'
import CsvExport from './CsvExport.tsx'
import Totals from './Totals.tsx'

type Period = 'week' | 'month'
type Metric = 'volumeKg' | 'successfulSets' | 'successfulReps'

const METRICS: { value: Metric; label: string; unit: string }[] = [
  { value: 'volumeKg', label: '볼륨', unit: 'kg' },
  { value: 'successfulSets', label: '세트', unit: '세트' },
  { value: 'successfulReps', label: '횟수', unit: '회' },
]

/** 저장한 기록의 주간·월간 통계. 보고 있는 기간은 주소에 남겨 새로고침하거나 뒤로 가도 그대로다. */
export default function ReportsPage() {
  const [params, setParams] = useSearchParams()
  const period: Period = params.get('period') === 'month' ? 'month' : 'week'
  const requested = params.get('date')
  const date = isDate(requested) ? requested : today()
  const start = period === 'week' ? monday(date) : `${date.slice(0, 7)}-01`
  const end = period === 'week' ? addDays(start, 6) : addDays(addMonths(start, 1), -1)
  const includesToday = start <= today() && today() <= end

  const weekly = useGetWeeklyReport({ start }, { query: { enabled: period === 'week' } })
  const monthly = useGetMonthlyReport({ month: start.slice(0, 7) }, { query: { enabled: period === 'month' } })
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
      <div className="mt-8 flex items-center gap-1">
        <button type="button" aria-label="이전 기간" className={stepClass} onClick={() => step(-1)}>
          <ChevronLeft aria-hidden />
        </button>
        <h2 aria-live="polite" className="text-xl font-bold">
          {period === 'week' ? formatPeriod(start, end) : `${start.slice(0, 4)}년 ${Number(start.slice(5, 7))}월`}
        </h2>
        <button type="button" aria-label="다음 기간" className={stepClass} onClick={() => step(1)}>
          <ChevronRight aria-hidden />
        </button>
        {!includesToday && (
          <button type="button" className={buttonClass('secondary', 'ml-auto px-3 text-sm')} onClick={() => move(period, today())}>
            {period === 'week' ? '이번 주' : '이번 달'}
          </button>
        )}
      </div>
      <QueryState isPending={report.isPending} isError={report.isError} onRetry={() => void report.refetch()} />
      {report.isSuccess && <Report report={report.data} period={period} />}
      <Workouts key={start} from={start} to={end} />
      <CsvExport key={`csv-${start}-${end}`} from={start} to={end} />
    </>
  )
}

const stepClass = 'flex size-11 items-center justify-center rounded-2xl hover:bg-raise first:-ml-2.5'

function Report({ report, period }: { report: ReportResponse; period: Period }) {
  const [selected, setSelected] = useState<Metric>('volumeKg')
  const metric = METRICS.find(({ value }) => value === selected) ?? METRICS[0]
  const label = `날짜별 ${metric.label}`
  const days = report.days.map((day) => ({ date: day.date, value: day[metric.value] }))
  return (
    <div className="mt-4">
      <Totals totals={report.totals} exclusions={report.exclusions} large />
      {report.days.length > 0 && (
        <section aria-label="날짜별 그래프" className="mt-10">
          <div role="group" aria-label="원판의 크기로 나타낼 값" className="mb-6 flex flex-wrap gap-2">
            {METRICS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                aria-pressed={selected === value}
                className={cn(
                  'min-h-11 rounded-full border border-field px-5 font-medium text-muted transition-colors hover:border-ink',
                  selected === value && 'border-ink bg-ink font-bold text-page',
                )}
                onClick={() => setSelected(value)}
              >
                {label}
              </button>
            ))}
          </div>
          {period === 'week' ? (
            <PlateRow label={label} days={days} unit={metric.unit} />
          ) : (
            <div className="max-w-3xl">
              <PlateMonth label={label} start={report.start} end={report.end} days={days} unit={metric.unit} />
            </div>
          )}
          <details className="mt-6">
            <summary className="min-h-11 cursor-pointer content-center text-muted">표로 보기</summary>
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
                {report.days.map((day) => (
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
        </section>
      )}
    </div>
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
