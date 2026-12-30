import type { ReactNode } from 'react'
import { cn } from '../../components/cn.ts'
import { exclusionNotes, type Summary } from './exclusions.ts'

type Props = Summary & {
  /** 화면의 주인공일 때 볼륨을 아주 크게 적는다. */
  large?: boolean
  className?: string
}

/** 합계와, 합계에서 빠졌거나 오해할 수 있는 항목의 안내 */
export default function Totals({ totals, exclusions, large = false, className }: Props) {
  const notes = exclusionNotes({ totals, exclusions })
  return (
    <div className={className}>
      {/* 볼륨 옆이 좁으면 나머지 넷이 함께 아랫줄로 내려간다. */}
      <div className="flex flex-wrap items-end gap-x-15 gap-y-4">
        <dl className={cn(!large && 'w-full')}>
          <dt className={cn('text-muted', large ? 'sr-only' : 'text-sm')}>볼륨</dt>
          <dd
            className={cn(
              'font-display font-semibold tracking-[-0.06em] whitespace-nowrap',
              large ? 'text-[min(13.5vw,max(3.1rem,12vw),9.5rem)] leading-[1.15]' : 'text-[2.6rem] leading-tight',
            )}
          >
            {totals.volumeKg.toLocaleString('ko-KR')}
            <span className="ml-[0.15em] text-[0.32em] tracking-normal">kg</span>
          </dd>
        </dl>
        <dl className="flex flex-wrap gap-x-5 gap-y-4 sm:gap-x-9">
          <Total label="운동한 날">{totals.workoutDays}일</Total>
          <Total label="세트">{totals.successfulSets.toLocaleString('ko-KR')}</Total>
          <Total label="횟수">{totals.successfulReps.toLocaleString('ko-KR')}</Total>
          <Total label="실패">{totals.failedAttempts.toLocaleString('ko-KR')}</Total>
        </dl>
      </div>
      {notes.length > 0 && (
        <ul className="mt-4 space-y-1 text-sm text-muted">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Total({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-2xl font-bold tabular-nums">{children}</dd>
    </div>
  )
}
