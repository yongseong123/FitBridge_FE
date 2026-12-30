import type { ReactNode } from 'react'
import { refreshSession } from '../../api/session.ts'
import { titleClass } from '../../components/layout.ts'
import QueryState from '../../components/QueryState.tsx'
import SignInLink from './SignInLink.tsx'
import { useSession } from './useSession.ts'

/** 로그인해야 볼 수 있는 화면을 감싼다. */
export default function RequireLogin({ hasMemo, children }: { hasMemo: boolean; children: ReactNode }) {
  const { status } = useSession()
  if (status === 'signedIn') {
    return children
  }
  if (status === 'signedOut') {
    return (
      <>
        <h1 className={titleClass}>로그인이 필요합니다</h1>
        <p className="mt-3 text-lg text-muted">저장한 기록과 통계는 로그인한 뒤에 볼 수 있습니다.</p>
        <SignInLink keepTab={hasMemo} className="mt-7" />
      </>
    )
  }
  return (
    <QueryState
      isPending={status === 'restoring'}
      isError={status === 'unavailable'}
      onRetry={() => void refreshSession()}
    />
  )
}
