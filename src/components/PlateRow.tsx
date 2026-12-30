import { cn } from './cn.ts'
import { formatDate, weekday } from './date.ts'
import Plate from './Plate.tsx'
import { plateRow, plateTone } from './plates.ts'

type Props = {
  /** 이름은 무엇을 그렸는지 알린다. 예: 날짜별 볼륨 */
  label: string
  days: { date: string; value: number }[]
  unit: string
  /** 처음 나타날 때 원판을 굴려 세운다. */
  rolling?: boolean
  className?: string
}

/** 줄이 이보다 넓어져도(px) 원판은 더 커지지 않아, 요일과 숫자까지 한 화면에 들어온다. */
const WIDEST = 860

/** 운동한 날마다 원판을 하나씩 바닥에 세운다. 값이 클수록 원판이 크다. */
export default function PlateRow({ label, days, unit, rolling = false, className }: Props) {
  const max = Math.max(...days.map((day) => day.value), 0)
  const sizes = plateRow(days.map((day) => day.value))
  return (
    <ol aria-label={label} className={cn('@container flex items-end', className)}>
      {days.map(({ date, value }, index) => (
        <li key={date} className="min-w-0 grow text-center" style={{ flexBasis: `${sizes[index].column}%` }}>
          <div className="border-b-2 border-field">
            <div
              className={cn('mx-auto', rolling ? 'animate-roll-in' : 'transition-[width] duration-300')}
              style={{
                width: `min(${sizes[index].diameter}cqw, ${(sizes[index].diameter * WIDEST) / 100}px)`,
                animationDelay: rolling ? `${index * 130}ms` : undefined,
              }}
            >
              <Plate tone={plateTone(value, max)} engraved />
            </div>
          </div>
          <p
            className={cn(
              'mt-2.5 leading-snug whitespace-nowrap sm:text-base',
              // 거의 매일 운동한 주에도 휴대폰에서 숫자가 옆 칸을 침범하지 않게 한다.
              days.length > 4 ? 'text-xs tracking-tighter sm:tracking-normal' : 'text-sm',
            )}
          >
            <span className="sr-only">{formatDate(date)} </span>
            <span className="text-muted">{weekday(date)}</span>
            <span className="block font-bold tabular-nums sm:text-lg">
              {value.toLocaleString('ko-KR')}
              <span className="sr-only">{unit}</span>
            </span>
          </p>
        </li>
      ))}
    </ol>
  )
}
