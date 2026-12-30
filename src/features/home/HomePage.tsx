import { useSession } from '../account/useSession.ts'
import Landing from './Landing.tsx'
import ThisWeek from './ThisWeek.tsx'

/** 처음 온 사람에게는 소개를, 로그인한 사람에게는 이번 주를 보여준다. */
export default function HomePage() {
  const { status } = useSession()
  if (status === 'signedIn') {
    return <ThisWeek />
  }
  return (
    // 로그인을 확인하는 짧은 동안 소개가 번쩍이지 않게 한다. 확인이 늦어지면 소개를 먼저 보여준다.
    <div className={status === 'restoring' ? 'animate-late' : undefined}>
      <Landing />
    </div>
  )
}
