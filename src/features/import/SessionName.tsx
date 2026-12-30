import type { Session } from '../../api/generated/model/index.ts'
import { formatFullDate } from '../../components/date.ts'

export default function SessionName({ session }: { session: Session }) {
  return (
    <span className="min-w-0">
      <span className="font-medium">{formatFullDate(session.date)}</span>
      {session.sequence > 1 && ` ${session.sequence}번째 기록`}
      <span className="block text-sm text-muted">
        {[...new Set(session.exercises.map((exercise) => exercise.name))].join(', ')}
      </span>
    </span>
  )
}
