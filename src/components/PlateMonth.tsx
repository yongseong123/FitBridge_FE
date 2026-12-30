import { cn } from './cn.ts'
import { daysBetween, formatDate, monday } from './date.ts'
import Plate from './Plate.tsx'
import { plateDiameter, plateTone } from './plates.ts'

type Props = {
  label: string
  start: string
  end: string
  /** 기록이 있는 날만 들어 있다. */
  days: { date: string; value: number }[]
  unit: string
}

/** 한 달을 달력으로 놓고, 운동한 날에 원판을 둔다. */
export default function PlateMonth({ label, start, end, days, unit }: Props) {
  const values = new Map(days.map((day) => [day.date, day.value]))
  const max = Math.max(...values.values(), 0)
  const blanks = daysBetween(monday(start), start).length - 1
  return (
    <div>
      <div aria-hidden className="grid grid-cols-7 gap-x-1 text-center text-sm text-muted sm:gap-x-3">
        {['월', '화', '수', '목', '금', '토', '일'].map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <ol aria-label={label} className="mt-2 grid grid-cols-7 gap-x-1 gap-y-3 sm:gap-x-3">
        {daysBetween(start, end).map((date, index) => {
          const value = values.get(date)
          return (
            <li
              key={date}
              className="min-w-0 text-center text-xs sm:text-sm"
              style={index === 0 ? { gridColumnStart: blanks + 1 } : undefined}
            >
              <div className="flex aspect-square items-center justify-center">
                {value === undefined ? (
                  <span aria-hidden className="size-1.5 rounded-full bg-line" />
                ) : (
                  <div style={{ width: `${Math.max(plateDiameter(value, max) * 100, 12)}%` }}>
                    <Plate tone={plateTone(value, max)} />
                  </div>
                )}
              </div>
              <span className="sr-only">{formatDate(date)}</span>
              <span aria-hidden className={cn('tabular-nums', value === undefined ? 'text-muted' : 'font-bold')}>
                {Number(date.slice(8))}
              </span>
              {value !== undefined && (
                <span className="sr-only sm:not-sr-only sm:block sm:text-muted sm:tabular-nums">
                  {value.toLocaleString('ko-KR')}
                  <span className="sr-only">{unit}</span>
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
