import type { ReportDay } from '../../api/generated/model/index.ts'
import { formatDate } from '../../components/date.ts'
import { METRICS } from './metrics.ts'

/** 그래프의 정확한 값을 날짜별로 보여준다. */
export default function DayTable({ days }: { days: ReportDay[] }) {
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
