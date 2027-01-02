import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useGetWorkouts } from '../../api/generated/endpoints/index.ts'
import type { SavedSessionItem } from '../../api/generated/model/index.ts'
import { buttonClass } from '../../components/button.ts'
import { formatFullDate } from '../../components/date.ts'
import { sectionTitleClass } from '../../components/layout.ts'
import Notice from '../../components/Notice.tsx'
import QueryState from '../../components/QueryState.tsx'
import { describeSets, exerciseLabel } from '../../components/sets.ts'
import WorkoutEditor from './WorkoutEditor.tsx'

type Props = {
  from: string
  to: string
  onRecordsChanged: () => void
}

/** 기간 안에 저장한 기록을 최근 날짜부터 세트까지 보여준다. */
export default function SavedWorkouts({ from, to, onRecordsChanged }: Props) {
  const workouts = useGetWorkouts({ from, to })
  /** 방금 고치거나 지운 기록 */
  const [done, setDone] = useState<{ sessionId: number; result: 'edited' | 'deleted' } | null>(null)
  return (
    <section aria-labelledby="workouts-title" className="mt-16">
      <h2 id="workouts-title" className={sectionTitleClass}>
        저장한 기록
      </h2>
      {done?.result === 'deleted' && <DoneNotice>기록을 지웠습니다.</DoneNotice>}
      <QueryState isPending={workouts.isPending} isError={workouts.isError} onRetry={() => void workouts.refetch()} />
      {/* 다시 불러오지 못해도 고치던 내용이 사라지지 않도록, 앞서 받은 기록이 있으면 계속 보여준다. */}
      {workouts.data?.sessions.length === 0 && (
        <p className="mt-3">
          이 기간에 저장한 기록이 없습니다.{' '}
          <Link to="/memo" className="font-semibold text-link underline underline-offset-4">
            메모 붙여넣기
          </Link>
        </p>
      )}
      {workouts.data !== undefined && workouts.data.sessions.length > 0 && (
        <ul className="mt-5 border-t border-line">
          {workouts.data.sessions
            .toSorted((a, b) => b.date.localeCompare(a.date) || a.sequence - b.sequence)
            .map((session) => (
              <Workout
                key={session.sessionId}
                session={session}
                edited={done?.sessionId === session.sessionId && done.result === 'edited'}
                onDone={(result) => {
                  setDone({ sessionId: session.sessionId, result })
                  onRecordsChanged()
                }}
                onEdit={() => setDone(null)}
              />
            ))}
        </ul>
      )}
    </section>
  )
}

type WorkoutProps = {
  session: SavedSessionItem
  edited: boolean
  onEdit: () => void
  onDone: (result: 'edited' | 'deleted') => void
}

function Workout({ session, edited, onEdit, onDone }: WorkoutProps) {
  const [editing, setEditing] = useState(false)
  return (
    <li className="border-b border-line py-6 md:grid md:grid-cols-[16rem_minmax(0,1fr)] md:gap-6">
      <h3 className="text-lg font-bold">
        {formatFullDate(session.date)}
        {session.sequence > 1 && ` ${session.sequence}번째`}
      </h3>
      {editing ? (
        <WorkoutEditor
          session={session}
          onClose={() => setEditing(false)}
          onDone={(result) => {
            setEditing(false)
            onDone(result)
          }}
        />
      ) : (
        <div>
          {edited && <DoneNotice>기록을 고쳤습니다.</DoneNotice>}
          <Exercises session={session} />
          <button
            type="button"
            aria-label={`${formatFullDate(session.date)}${session.sequence > 1 ? ` ${session.sequence}번째` : ''} 기록 고치기`}
            className={buttonClass('secondary', 'mt-4')}
            onClick={() => {
              onEdit()
              setEditing(true)
            }}
          >
            고치기
          </button>
        </div>
      )}
    </li>
  )
}

/** 누른 버튼이 사라졌으므로 결과로 초점을 옮긴다. */
function DoneNotice({ children }: { children: string }) {
  const notice = useRef<HTMLDivElement>(null)
  useEffect(() => notice.current?.focus(), [])
  return (
    <div ref={notice} tabIndex={-1} className="my-4 scroll-mt-28 outline-none">
      <Notice tone="done">
        {children}{' '}
        <Link to="/history" className="font-semibold text-link underline underline-offset-4">
          이력에서 되돌리기
        </Link>
      </Notice>
    </div>
  )
}

function Exercises({ session }: { session: SavedSessionItem }) {
  return (
    <dl className="mt-2 space-y-2 md:mt-0">
      {session.exercises.map((exercise, index) => (
        // 한 기록에 같은 종목이 두 번 나올 수 있다.
        <div key={`${index}:${exercise.name}`} className="sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
          <dt className="font-medium">{exerciseLabel(exercise.name, exercise.standardName)}</dt>
          <dd className="text-muted">{describeSets(exercise.sets)}</dd>
        </div>
      ))}
    </dl>
  )
}
