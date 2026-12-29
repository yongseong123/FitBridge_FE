import type { ParsedLine, ParsedLineVerdict } from '../../api/generated/model/index.ts'
import { cn } from '../../components/cn.ts'
import { VERDICT_COLOR, VERDICT_LABEL } from './preview.ts'

/** 원판을 끼우는 순서와 크기 */
const PLATES: { verdict: ParsedLineVerdict; height: string }[] = [
  { verdict: 'READY', height: 'h-14' },
  { verdict: 'REVIEW', height: 'h-11' },
  { verdict: 'UNPARSED', height: 'h-11' },
  { verdict: 'EXCLUDED', height: 'h-7' },
]

/** 메모가 얼마나 읽혔는지를 바벨에 끼운 원판으로 보여준다. 원판의 너비는 줄 수에 비례한다. */
export default function ReadingBar({ lines }: { lines: ParsedLine[] }) {
  const plates = PLATES.map((plate) => ({
    ...plate,
    count: lines.filter((line) => line.verdict === plate.verdict).length,
  })).filter((plate) => plate.count > 0)

  return (
    <div className="mt-4">
      <div aria-hidden className="relative flex h-14 items-center gap-1 px-5">
        <div className="absolute inset-x-0 h-2 rounded-full bg-line" />
        {plates.map(({ verdict, height, count }) => (
          <div
            key={verdict}
            className={cn('relative min-w-2 rounded-sm', height, VERDICT_COLOR[verdict])}
            style={{ flexGrow: count }}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {plates.map(({ verdict, count }) => (
          <li key={verdict} className="flex items-center gap-1.5">
            <span aria-hidden className={cn('h-3.5 w-1.5 rounded-xs', VERDICT_COLOR[verdict])} />
            {VERDICT_LABEL[verdict]} {count}개
          </li>
        ))}
      </ul>
    </div>
  )
}
