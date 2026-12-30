import { useState } from 'react'
import { Link } from 'react-router'
import { cn } from '../../components/cn.ts'
import { shortNumber } from './metrics.ts'

type Column = {
  key: string
  /** 막대 아래에 적는 짧은 이름 */
  tick: string
  /** 정확한 기간 */
  name: string
  value: number
  /** 그 기간의 통계 주소 */
  to: string
}

type Props = {
  label: string
  /** 오래된 것부터. 마지막이 지금 보는 기간이다. */
  columns: Column[]
  unit: string
}

/** 이어진 기간을 견주는 세로 막대. 막대를 누르면 그 기간의 통계로 간다. */
export default function TrendColumns({ label, columns, unit }: Props) {
  const [pointed, setPointed] = useState<string | null>(null)
  const max = Math.max(...columns.map((column) => column.value), 0)
  const current = columns.at(-1)
  const shown = columns.find((column) => column.key === pointed) ?? current
  return (
    <div>
      {shown && (
        <p aria-hidden className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-muted">{shown.name}</span>
          <span className="text-lg font-bold tabular-nums">
            {shown.value.toLocaleString('ko-KR')}
            {unit}
          </span>
        </p>
      )}
      <ol aria-label={label} className="mt-3 flex border-b border-field" onPointerLeave={() => setPointed(null)}>
        {columns.map((column) => (
          <li key={column.key} className="min-w-0 flex-1">
            <Link
              to={column.to}
              replace
              aria-label={`${column.name} ${column.value.toLocaleString('ko-KR')}${unit}`}
              aria-current={column === current ? 'true' : undefined}
              className="group flex h-52 flex-col items-center justify-end rounded-t-lg pt-1 hover:bg-tint"
              onPointerEnter={() => setPointed(column.key)}
              onFocus={() => setPointed(column.key)}
              onBlur={() => setPointed(null)}
            >
              <span
                className={cn(
                  'mb-1 text-xs whitespace-nowrap tabular-nums sm:text-sm',
                  column === current ? 'font-bold' : 'text-muted',
                )}
              >
                {shortNumber(column.value)}
              </span>
              <span
                className={cn('w-3/5 max-w-6 rounded-t', column === current ? 'bg-action' : 'bg-field')}
                style={{ height: `${max > 0 ? (column.value / max) * 80 : 0}%` }}
              />
            </Link>
          </li>
        ))}
      </ol>
      <div aria-hidden className="mt-2 flex text-center text-xs text-muted sm:text-sm">
        {columns.map((column) => (
          <span
            key={column.key}
            className={cn('min-w-0 flex-1 whitespace-nowrap', column === current && 'font-bold text-ink')}
          >
            {column.tick}
          </span>
        ))}
      </div>
    </div>
  )
}
