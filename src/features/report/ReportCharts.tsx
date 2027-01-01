import type { PeriodTotal, ReportResponse } from '../../api/generated/model/index.ts'
import { BODY_PARTS } from '../../components/bodyParts.ts'
import BodyPartPicker from '../../components/BodyPartPicker.tsx'
import { cn } from '../../components/cn.ts'
import { formatMonth, formatPeriod } from '../../components/date.ts'
import PlateMonth from '../../components/PlateMonth.tsx'
import PlateRow from '../../components/PlateRow.tsx'
import BarList from './BarList.tsx'
import ChartSection from './ChartSection.tsx'
import CumulativeChart from './CumulativeChart.tsx'
import { type Metric, metricOf } from './metrics.ts'
import RepRanges from './RepRanges.tsx'
import TopWeights from './TopWeights.tsx'
import TrendColumns from './TrendColumns.tsx'

type Props = { report: ReportResponse; metric: Metric }

const gridClass = 'grid gap-x-16 gap-y-14 lg:grid-cols-2'

/** 한 주는 날마다의 크기와 최근 8주를 견준다. */
export function WeekCharts({ report, metric }: Props) {
  const { label, unit } = metricOf(metric)
  return (
    <>
      {report.days.length > 0 && (
        <PlateRow label={`날짜별 ${label}`} days={dayValues(report, metric)} unit={unit} />
      )}
      <div className={cn(gridClass, report.days.length > 0 && 'mt-14')}>
        <div className="min-w-0 space-y-14">
          <Trend report={report} metric={metric} title={`최근 ${report.trend.length}주`} period="week" />
          {report.days.length > 0 && <Reps report={report} />}
        </div>
        {report.days.length > 0 && (
          <div className="min-w-0 space-y-14">
            <BodyParts report={report} metric={metric} />
            <Exercises report={report} metric={metric} />
          </div>
        )}
      </div>
    </>
  )
}

/** 한 달은 달력과 함께, 지난달보다 빠른지와 중량이 늘었는지를 본다. */
export function MonthCharts({ report, metric }: Props) {
  const { label, unit } = metricOf(metric)
  const { progress, days } = report
  return (
    <>
      <div className={gridClass}>
        {days.length > 0 && (
          <PlateMonth
            label={`날짜별 ${label}`}
            start={report.start}
            end={report.end}
            days={dayValues(report, metric)}
            unit={unit}
          />
        )}
        <div className="min-w-0 space-y-14">
          {days.length > 0 && progress !== null && (
            <ChartSection title={`1일부터 쌓은 ${label}`}>
              <CumulativeChart
                key={report.start}
                progress={progress}
                lastRecord={days[days.length - 1].date}
                metric={metric}
              />
            </ChartSection>
          )}
          <Trend report={report} metric={metric} title={`최근 ${report.trend.length}개월`} period="month" />
        </div>
      </div>
      {days.length > 0 && (
        <div className={cn(gridClass, 'mt-14')}>
          <div className="min-w-0 space-y-14">
            <BodyParts report={report} metric={metric} />
            <Reps report={report} />
          </div>
          <Exercises report={report} metric={metric} />
        </div>
      )}
      {progress !== null && progress.topWeights.length > 0 && (
        <ChartSection
          title="최고 중량 변화"
          note="이 달에 자주 한 종목입니다. 최근 6개월 동안 그날 성공한 가장 무거운 중량이며, 눈금은 종목마다 다릅니다."
          className="mt-14"
        >
          <TopWeights key={report.start} exercises={progress.topWeights} />
        </ChartSection>
      )}
    </>
  )
}

function dayValues(report: ReportResponse, metric: Metric) {
  return report.days.map((day) => ({ date: day.date, value: day[metric] }))
}

function Trend({ report, metric, title, period }: Props & { title: string; period: 'week' | 'month' }) {
  const { label, unit } = metricOf(metric)
  const tick = ({ start }: PeriodTotal) =>
    period === 'month' ? `${Number(start.slice(5, 7))}월` : `${Number(start.slice(5, 7))}/${Number(start.slice(8))}`
  const name = ({ start, end }: PeriodTotal) =>
    period === 'month' ? formatMonth(start) : formatPeriod(start, end)
  return (
    <ChartSection title={`${title} ${label}`}>
      <TrendColumns
        label={`${title} ${label}`}
        unit={unit}
        columns={report.trend.map((total) => ({
          key: total.start,
          tick: tick(total),
          name: name(total),
          value: total[metric],
          to: `/reports?period=${period}&date=${total.start}`,
        }))}
      />
    </ChartSection>
  )
}

function BodyParts({ report, metric }: Props) {
  const { label, unit } = metricOf(metric)
  const known = report.bodyParts.filter(({ bodyPart }) => bodyPart !== null)
  const unknown = report.bodyParts.filter(({ bodyPart }) => bodyPart === null)
  const unknownExercises = report.exercises.filter(({ bodyPart }) => bodyPart === null)
  return (
    <ChartSection
      title={`부위별 ${label}`}
      note={unknown.length > 0 && '종목 사전에 없는 종목은 부위를 짐작하지 않고 따로 모았습니다.'}
    >
      <BarList
        label={`부위별 ${label}`}
        unit={unit}
        items={[...known.toSorted((a, b) => b[metric] - a[metric]), ...unknown].map((total) => ({
          key: total.bodyPart ?? 'UNKNOWN',
          label: total.bodyPart === null ? '부위를 모르는 종목' : BODY_PARTS[total.bodyPart],
          value: total[metric],
        }))}
      />
      {unknownExercises.length > 0 && (
        <details className="mt-3">
          <summary className="min-h-11 cursor-pointer content-center text-muted">
            부위를 모르는 종목 {unknownExercises.length}개의 부위 정하기
          </summary>
          <ul className="mt-2 space-y-4">
            {unknownExercises.map(({ name }) => (
              <li key={name}>
                <BodyPartPicker exercise={name} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </ChartSection>
  )
}

function Exercises({ report, metric }: Props) {
  const { label, unit } = metricOf(metric)
  return (
    <ChartSection title={`종목별 ${label}`}>
      <BarList
        label={`종목별 ${label}`}
        unit={unit}
        visible={8}
        counter="종목"
        items={report.exercises
          .toSorted((a, b) => b[metric] - a[metric])
          .map((total) => ({ key: total.name, label: total.name, value: total[metric] }))}
      />
    </ChartSection>
  )
}

function Reps({ report }: { report: ReportResponse }) {
  return (
    <ChartSection title="한 세트의 횟수" note="성공한 세트를 횟수로 나눴습니다.">
      <RepRanges reps={report.reps} />
    </ChartSection>
  )
}
