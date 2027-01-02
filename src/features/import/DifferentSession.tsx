import type { Candidate, Session, SessionChange, SessionDifference } from '../../api/generated/model/index.ts'
import { formatFullDate } from '../../components/date.ts'
import type { Choice } from './decisions.ts'
import SessionName from './SessionName.tsx'

type Props = {
  change: SessionChange
  session: Session
  choice: Choice
  onChoose: (choice: Choice) => void
}

/** 같은 날짜에 저장한 기록과 다른 기록. 무엇이 달라지는지 보고 고른다. */
export default function DifferentSession({ change, session, choice, onChoose }: Props) {
  const several = change.candidates.length > 1
  const options: { value: Choice; label: string; candidate?: Candidate }[] = [
    { value: null, label: '저장하지 않기' },
    ...change.candidates.map((candidate) => ({
      value: candidate.sessionId,
      label: several ? `저장한 ${candidate.sequence}번째 기록 고치기` : '저장한 기록 고치기',
      candidate,
    })),
    { value: 'create', label: '새 기록으로 따로 저장하기' },
  ]
  return (
    <fieldset className="min-w-0 rounded-3xl bg-tint p-5">
      <legend className="sr-only">{formatFullDate(session.date)} 저장 방법</legend>
      <SessionName session={session} />
      <div className="mt-2">
        {options.map(({ value, label, candidate }) => (
          <div key={String(value)}>
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="radio"
                name={`save-${change.sessionKey}`}
                className="size-5 shrink-0 accent-action"
                checked={choice === value}
                onChange={() => onChoose(value)}
              />
              {label}
            </label>
            {value === 'create' && change.deletedBefore && (
              <p className="pb-1 pl-8 text-sm">전에 이 날짜의 기록을 지웠습니다. 지운 기록이면 고르지 마세요.</p>
            )}
            {candidate?.edited && (
              <p className="pb-1 pl-8 text-sm">직접 고친 기록입니다. 고르면 그 내용이 메모의 내용으로 바뀝니다.</p>
            )}
            {candidate !== undefined && <Differences differences={candidate.differences} />}
          </div>
        ))}
      </div>
    </fieldset>
  )
}

const VISIBLE_DIFFERENCES = 4

function Differences({ differences }: { differences: SessionDifference[] }) {
  return (
    <div className="pb-2 pl-8 text-sm">
      <DifferenceList differences={differences.slice(0, VISIBLE_DIFFERENCES)} />
      {differences.length > VISIBLE_DIFFERENCES && (
        <details>
          <summary className="min-h-11 cursor-pointer content-center text-muted">
            다른 점 {differences.length - VISIBLE_DIFFERENCES}개 더 보기
          </summary>
          <DifferenceList differences={differences.slice(VISIBLE_DIFFERENCES)} />
        </details>
      )}
    </div>
  )
}

function DifferenceList({ differences }: { differences: SessionDifference[] }) {
  return (
    <ul className="space-y-1.5">
      {differences.map((difference) => (
        <li key={`${difference.type}:${difference.exercise}:${difference.position}`}>
          <span className="font-medium">{difference.exercise}</span> <Difference {...difference} />
        </li>
      ))}
    </ul>
  )
}

function Difference({ type, position, before, after }: SessionDifference) {
  switch (type) {
    case 'EXERCISE_ADDED':
      return <>종목 추가: {after}</>
    case 'EXERCISE_MISSING':
      return <>메모에 없지만 지우지 않고 남깁니다.</>
    case 'EXERCISE_MOVED':
      return (
        <>
          순서 변경: {before}에서 {after}로
        </>
      )
    case 'SET_ADDED':
      return (
        <>
          {position}세트 추가: {after}
        </>
      )
    case 'SET_REMOVED':
      return (
        <>
          {position}세트 삭제: <del>{before}</del>
        </>
      )
    case 'SET_CHANGED':
      return (
        <>
          {position}세트 변경: <del className="text-muted">{before}</del> <ins className="no-underline">{after}</ins>
        </>
      )
  }
}
