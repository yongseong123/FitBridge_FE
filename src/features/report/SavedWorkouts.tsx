import { Link } from 'react-router'
import { useGetWorkouts } from '../../api/generated/endpoints/index.ts'
import type { SavedSessionItem } from '../../api/generated/model/index.ts'
import { formatFullDate } from '../../components/date.ts'
import { sectionTitleClass } from '../../components/layout.ts'
import QueryState from '../../components/QueryState.tsx'
import { describeSets, exerciseLabel } from '../../components/sets.ts'

/** 기간 안에 저장한 기록을 최근 날짜부터 세트까지 보여준다. */
export default function SavedWorkouts({ from, to }: { from: string; to: string }) {
  const workouts = useGetWorkouts({ from, to })
  return (
    <section aria-labelledby="workouts-title" className="mt-16">
      <h2 id="workouts-title" className={sectionTitleClass}>
        저장한 기록
      </h2>
      <QueryState isPending={workouts.isPending} isError={workouts.isError} onRetry={() => void workouts.refetch()} />
      {workouts.isSuccess && workouts.data.sessions.length === 0 && (
        <p className="mt-3">
          이 기간에 저장한 기록이 없습니다.{' '}
          <Link to="/memo" className="font-semibold text-link underline underline-offset-4">
            메모 붙여넣기
          </Link>
        </p>
      )}
      {workouts.isSuccess && workouts.data.sessions.length > 0 && (
        <ul className="mt-5 border-t border-line">
          {workouts.data.sessions
            .toSorted((a, b) => b.date.localeCompare(a.date) || a.sequence - b.sequence)
            .map((session) => (
              <Workout key={session.sessionId} session={session} />
            ))}
        </ul>
      )}
    </section>
  )
}

function Workout({ session }: { session: SavedSessionItem }) {
  return (
    <li className="border-b border-line py-6 md:grid md:grid-cols-[16rem_minmax(0,1fr)] md:gap-6">
      <h3 className="text-lg font-bold">
        {formatFullDate(session.date)}
        {session.sequence > 1 && ` ${session.sequence}번째`}
      </h3>
      <dl className="mt-2 space-y-2 md:mt-0">
        {session.exercises.map((exercise, index) => (
          // 한 기록에 같은 종목이 두 번 나올 수 있다.
          <div key={`${index}:${exercise.name}`} className="sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
            <dt className="font-medium">{exerciseLabel(exercise.name, exercise.standardName)}</dt>
            <dd className="text-muted">{describeSets(exercise.sets)}</dd>
          </div>
        ))}
      </dl>
    </li>
  )
}
