import type { KeyboardEvent, PointerEvent } from 'react'
import { cn } from '../../components/cn.ts'

export type Line = {
  key: string
  tone: 'main' | 'quiet'
  /** x는 0부터 1까지의 자리 */
  points: { x: number; value: number }[]
}

type Props = {
  /** 화면 낭독기가 읽을 그래프 이름 */
  label: string
  lines: Line[]
  /** 세로 눈금. 첫 값이 바닥, 마지막 값이 꼭대기다. */
  scale: number[]
  formatTick: (value: number) => string
  /** 고를 수 있는 자리. 왼쪽부터 0에서 1까지 */
  stops: number[]
  /** 지금 고른 자리의 번호 */
  active: number
  /** 고른 자리의 값을 글로 적은 것 */
  activeText: string
  /** 고른 것을 풀면 null */
  onSelect: (index: number | null) => void
  /** 가로축 양 끝에 적는 글 */
  ends: [string, string]
  /** 기록한 날마다 점을 찍는다. */
  dots?: boolean
  className?: string
}

const STROKE = { main: 'stroke-action', quiet: 'stroke-field' }
const FILL = { main: 'bg-action', quiet: 'bg-field' }

/** 시간에 따른 변화를 잇는 선. 가리키거나 화살표 키로 옮긴 자리의 값은 그래프 위에서 글로 보여준다. */
export default function LineChart(props: Props) {
  const { label, lines, scale, formatTick, stops, active, activeText, onSelect, ends, dots = false, className } = props
  const bottom = scale[0]
  const height = (scale.at(-1) ?? bottom) - bottom || 1
  const top = (value: number) => 100 - ((value - bottom) / height) * 100

  function point(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width
    const distances = stops.map((stop) => Math.abs(stop - x))
    onSelect(distances.indexOf(Math.min(...distances)))
  }

  function move(event: KeyboardEvent) {
    const last = stops.length - 1
    const next = {
      ArrowLeft: Math.max(active - 1, 0),
      ArrowDown: Math.max(active - 1, 0),
      ArrowRight: Math.min(active + 1, last),
      ArrowUp: Math.min(active + 1, last),
      Home: 0,
      End: last,
    }[event.key]
    if (next !== undefined) {
      event.preventDefault()
      onSelect(next)
    }
  }

  return (
    <div className={cn('grid grid-cols-[auto_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] gap-x-2 gap-y-2 pt-2', className)}>
      <div aria-hidden className="grid text-right text-xs text-muted tabular-nums">
        {scale.map((value) => (
          // 모두 같은 칸에 겹쳐 두어, 가장 긴 숫자가 너비를 정한다.
          <span key={value} className="relative col-start-1 row-start-1 -mt-2 h-4" style={{ top: `${top(value)}%` }}>
            {formatTick(value)}
          </span>
        ))}
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={stops.length - 1}
        aria-valuenow={active}
        aria-valuetext={activeText}
        className="relative cursor-crosshair touch-pan-y rounded-sm"
        onPointerDown={point}
        onPointerMove={point}
        onPointerLeave={(event) => event.pointerType === 'mouse' && onSelect(null)}
        onKeyDown={move}
      >
        {scale.map((value, index) => (
          <span
            key={value}
            className={cn('absolute inset-x-0 border-t', index === 0 ? 'border-field' : 'border-line')}
            style={{ top: `${top(value)}%` }}
          />
        ))}
        <span className="absolute inset-y-0 border-l border-field" style={{ left: `${stops[active] * 100}%` }} />
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          {lines.map((line) => (
            <polyline
              key={line.key}
              points={line.points.map(({ x, value }) => `${x * 100},${top(value)}`).join(' ')}
              fill="none"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
              className={STROKE[line.tone]}
            />
          ))}
        </svg>
        {lines.flatMap((line) =>
          line.points
            .filter(({ x }) => dots || x === stops[active])
            .map(({ x, value }) => (
              <span
                key={`${line.key}:${x}`}
                className={cn(
                  'absolute -translate-1/2 rounded-full ring-2 ring-page',
                  FILL[line.tone],
                  x === stops[active] ? 'size-3' : 'size-2',
                )}
                style={{ left: `${x * 100}%`, top: `${top(value)}%` }}
              />
            )),
        )}
      </div>
      <p aria-hidden className="col-start-2 flex justify-between text-xs text-muted tabular-nums">
        <span>{ends[0]}</span>
        <span>{ends[1]}</span>
      </p>
    </div>
  )
}
