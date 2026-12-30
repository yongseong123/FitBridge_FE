import { useState } from 'react'
import type { MonthlyProgress, ReportDay } from '../../api/generated/model/index.ts'
import { cn } from '../../components/cn.ts'
import { formatDate, today } from '../../components/date.ts'
import LineChart from './LineChart.tsx'
import { type Metric, METRICS, shortNumber, ticks } from './metrics.ts'

type Props = {
  progress: MonthlyProgress
  /** 이 달에 마지막으로 기록한 날 */
  lastRecord: string
  metric: Metric
}

/** 1일부터 쌓은 합계를 지난달과 견준다. 이번 달은 아직 오지 않은 날을 그리지 않는다. */
export default function CumulativeChart({ progress, lastRecord, metric }: Props) {
  const [selected, setSelected] = useState<number | null>(null)
  const { label, unit } = METRICS.find(({ value }) => value === metric) ?? METRICS[0]
  const end = lastRecord > today() ? lastRecord : today()
  const days = progress.cumulative.filter((day) => day.date <= end)
  const previous = progress.previousCumulative
  const length = Math.max(progress.cumulative.length, previous.length)
  const stops = Array.from({ length }, (_, index) => index / (length - 1))
  const active = selected ?? days.length - 1
  // 달마다 날수가 다르고 아직 오지 않은 날도 있어, 그날이 없으면 마지막 날까지의 합계를 보여준다.
  const until = (list: ReportDay[]) => list[Math.min(active, list.length - 1)]
  const rows = [
    { tone: 'main' as const, name: '이 달', day: until(days) },
    ...(previous.length > 0 ? [{ tone: 'quiet' as const, name: '지난달', day: until(previous) }] : []),
  ]
  const describe = (day: ReportDay) =>
    `${formatDate(day.date)}까지 ${day[metric].toLocaleString('ko-KR')}${unit}`
  return (
    <div>
      <dl aria-hidden className="grid gap-y-1">
        {rows.map(({ tone, name, day }) => (
          <div key={tone} className="flex items-baseline gap-2">
            <dt className="flex w-16 shrink-0 items-center gap-2 text-sm">
              <span className={cn('h-0.5 w-4', tone === 'main' ? 'bg-action' : 'bg-field')} />
              {name}
            </dt>
            <dd className={cn('tabular-nums', tone === 'main' ? 'font-bold' : 'text-muted')}>{describe(day)}</dd>
          </div>
        ))}
      </dl>
      <LineChart
        label={`1일부터 쌓은 ${label}`}
        lines={[
          { key: 'quiet', tone: 'quiet', points: previous.map((day, index) => ({ x: stops[index], value: day[metric] })) },
          { key: 'main', tone: 'main', points: days.map((day, index) => ({ x: stops[index], value: day[metric] })) },
        ]}
        scale={ticks(Math.max(...[...days, ...previous].map((day) => day[metric]), 0))}
        formatTick={shortNumber}
        stops={stops}
        active={active}
        activeText={rows.map(({ name, day }) => `${name} ${describe(day)}`).join(', ')}
        onSelect={setSelected}
        ends={['1일', `${length}일`]}
        className="mt-3 h-56"
      />
    </div>
  )
}
