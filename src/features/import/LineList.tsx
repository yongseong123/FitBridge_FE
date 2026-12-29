import type { ParsedLine, Session, SetItem } from '../../api/generated/model/index.ts'
import { cn } from '../../components/cn.ts'
import { describeSets, VERDICT_COLOR, VERDICT_LABEL } from './preview.ts'

type Props = {
  lines: ParsedLine[]
  sessions: Session[]
}

type Reading = { name: string; sets: SetItem[] }

/** 원문의 모든 줄을 순서대로 보여주고, 바로 아래에 어떻게 읽었는지 적는다. */
export default function LineList({ lines, sessions }: Props) {
  const readings = readingsByLine(sessions)
  return (
    <section aria-labelledby="lines" className="mt-10">
      <h2 id="lines" className="text-xl font-bold">
        원문과 읽은 결과
      </h2>
      <ol className="mt-4 overflow-hidden rounded-md bg-paper">
        {lines.map((line) => (
          <li
            key={line.number}
            className={cn('flex gap-3 border-t border-line pr-4 first:border-t-0', line.kind === 'DATE' && 'bg-line/40')}
          >
            <span aria-hidden className={cn('w-2 shrink-0', VERDICT_COLOR[line.verdict])} />
            <span className="w-7 shrink-0 py-3 text-right text-sm leading-6 text-muted tabular-nums">{line.number}</span>
            <div className="min-w-0 py-3">
              <p className={cn('whitespace-pre-wrap', line.kind === 'DATE' && 'font-bold')}>{line.text}</p>
              <Result line={line} reading={readings.get(line.number)} />
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Result({ line, reading }: { line: ParsedLine; reading: Reading | undefined }) {
  if (line.reason !== null) {
    return (
      <p className="mt-0.5 text-sm text-muted">
        <span className="font-bold text-ink">{VERDICT_LABEL[line.verdict]}</span> {line.reason.message}
      </p>
    )
  }
  if (reading === undefined) {
    return null
  }
  return (
    <p className="mt-0.5 text-sm font-medium text-plate-blue">
      {reading.name} {describeSets(reading.sets)}
      {reading.sets.some((set) => set.resolvedBy === 'DEFAULT') && (
        <span className="block font-normal text-muted">단위가 없어 kg으로 계산했습니다.</span>
      )}
    </p>
  )
}

function readingsByLine(sessions: Session[]): Map<number, Reading> {
  const readings = new Map<number, Reading>()
  for (const { exercises } of sessions) {
    for (const { name, sets } of exercises) {
      for (const set of sets) {
        const reading = readings.get(set.lineNumber)
        if (reading === undefined) {
          readings.set(set.lineNumber, { name, sets: [set] })
        } else {
          reading.sets.push(set)
        }
      }
    }
  }
  return readings
}
