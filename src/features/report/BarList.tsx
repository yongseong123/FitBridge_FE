type Item = { key: string; label: string; value: number }

type Props = {
  label: string
  items: Item[]
  unit: string
  /** 처음에 보여줄 개수. 나머지는 접어 두고 몇 개인지 알린다. */
  visible?: number
  /** 접어 둔 항목을 세는 말. 예: 종목 */
  counter?: string
}

/** 큰 것부터 늘어놓은 가로 막대. 값을 바로 옆에 적는다. */
export default function BarList({ label, items, unit, visible = items.length, counter = '항목' }: Props) {
  const max = Math.max(...items.map((item) => item.value), 0)
  const rest = items.slice(visible)
  return (
    <>
      <Bars label={label} items={items.slice(0, visible)} unit={unit} max={max} />
      {rest.length > 0 && (
        <details className="mt-2">
          <summary className="min-h-11 cursor-pointer content-center text-muted">
            나머지 {rest.length}
            {counter} 보기
          </summary>
          <Bars label={`${label} 나머지`} items={rest} unit={unit} max={max} />
        </details>
      )}
    </>
  )
}

function Bars({ label, items, unit, max }: { label: string; items: Item[]; unit: string; max: number }) {
  return (
    <ul aria-label={label} className="space-y-3">
      {items.map((item) => (
        <li key={item.key}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="min-w-0 font-medium">{item.label}</span>
            <span className="shrink-0 text-muted tabular-nums">
              {item.value.toLocaleString('ko-KR')}
              {unit}
            </span>
          </div>
          <div aria-hidden className="mt-1.5 h-2.5 rounded-r bg-tint">
            <div
              className="h-full rounded-r bg-mint transition-[width] duration-300"
              style={{ width: `${max > 0 ? (item.value / max) * 100 : 0}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}
