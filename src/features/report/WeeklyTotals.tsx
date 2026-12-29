import type { Week } from '../../api/generated/model/index.ts'

type Props = {
  weeks: Week[]
  unassignedLineCount: number
}

/** 확정된 기록의 주간 합계. 합계에서 빠진 것을 바로 아래에 함께 적는다. */
export default function WeeklyTotals({ weeks, unassignedLineCount }: Props) {
  return (
    <section aria-labelledby="weeks">
      <h2 id="weeks" className="text-xl font-bold">
        주간 합계
      </h2>
      {weeks.length === 0 && (
        <p className="mt-2">아직 합계를 낼 기록이 없습니다. 확인할 줄에 답하거나 해석하지 못한 줄을 고쳐 주세요.</p>
      )}
      <ul className="mt-4 space-y-4">
        {weeks.map((week) => (
          <li key={week.start} className="rounded-md bg-paper p-4">
            <WeekTotals week={week} />
          </li>
        ))}
      </ul>
      {unassignedLineCount > 0 && (
        <p className="mt-3 text-sm">날짜를 알 수 없는 줄 {unassignedLineCount}개는 어느 주에도 넣지 않았습니다.</p>
      )}
    </section>
  )
}

function WeekTotals({ week: { start, end, totals, exclusions } }: { week: Week }) {
  const notes = [
    totals.warmupSets > 0 && `워밍업 ${totals.warmupSets}세트가 합계에 들어 있습니다.`,
    exclusions.setsWithoutVolume > 0 && `중량이나 횟수가 없는 ${exclusions.setsWithoutVolume}세트는 볼륨에서 뺐습니다.`,
    exclusions.unknownOutcomeSets > 0 && `결과를 모르는 ${exclusions.unknownOutcomeSets}세트는 합계에서 뺐습니다.`,
    exclusions.unresolvedLines > 0 && `확인하거나 고쳐야 할 ${exclusions.unresolvedLines}줄은 합계에서 뺐습니다.`,
  ].filter((note) => note !== false)
  return (
    <>
      <h3 className="font-bold">
        {formatDate(start)}부터 {formatDate(end)}까지
      </h3>
      <dl className="mt-3 grid grid-cols-4 gap-x-3 gap-y-4">
        <div className="col-span-4">
          <dt className="text-sm text-muted">볼륨</dt>
          <dd className="text-4xl font-bold tabular-nums">{totals.volumeKg.toLocaleString('ko-KR')}kg</dd>
        </div>
        <Total label="운동한 날" value={`${totals.workoutDays}일`} />
        <Total label="세트" value={totals.successfulSets.toLocaleString('ko-KR')} />
        <Total label="횟수" value={totals.successfulReps.toLocaleString('ko-KR')} />
        <Total label="실패" value={totals.failedAttempts.toLocaleString('ko-KR')} />
      </dl>
      {notes.length > 0 && (
        <ul className="mt-4 space-y-1 border-t border-line pt-3 text-sm">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
    </>
  )
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-xl font-bold tabular-nums">{value}</dd>
    </div>
  )
}

/** 2026-12-21을 12월 21일로 적는다. 시간대에 따라 날짜가 밀리지 않도록 Date로 바꾸지 않는다. */
function formatDate(date: string): string {
  const [, month, day] = date.split('-').map(Number)
  return `${month}월 ${day}일`
}
