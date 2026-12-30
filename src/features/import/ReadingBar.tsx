import type { ParsedLine, ParsedLineVerdict } from '../../api/generated/model/index.ts'
import { cn } from '../../components/cn.ts'
import { VERDICT_COLOR, VERDICT_LABEL } from './preview.ts'

const ORDER: ParsedLineVerdict[] = ['READY', 'REVIEW', 'UNPARSED', 'EXCLUDED']

/** 메모가 얼마나 읽혔는지를 원문에 그은 형광펜과 같은 색의 띠로 보여준다. 너비는 줄 수에 비례한다. */
export default function ReadingBar({ lines }: { lines: ParsedLine[] }) {
  const parts = ORDER.map((verdict) => ({
    verdict,
    count: lines.filter((line) => line.verdict === verdict).length,
  })).filter(({ count }) => count > 0)

  return (
    <div className="mt-6">
      <div aria-hidden className="flex h-5 gap-1">
        {parts.map(({ verdict, count }) => (
          <div
            key={verdict}
            className={cn('min-w-2 rounded-xs transition-[flex-grow] duration-300', VERDICT_COLOR[verdict])}
            style={{ flexGrow: count }}
          />
        ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1">
        {parts.map(({ verdict, count }) => (
          <li key={verdict} className="flex items-center gap-2">
            <span aria-hidden className={cn('h-2.5 w-4 rounded-xs', VERDICT_COLOR[verdict])} />
            <span>
              {VERDICT_LABEL[verdict]} <b className="tabular-nums">{count}</b>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}
