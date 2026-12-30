import { useEffect, useRef, useState } from 'react'
import { endSession, refreshSession, type SessionStatus } from '../../api/session.ts'

type Message = 'signed-in' | 'signed-out' | 'memo-waiting'

/**
 * 열려 있는 탭끼리 로그인과 로그아웃을 맞춘다.
 *
 * Google 로그인은 페이지를 떠났다가 돌아오므로, 붙여넣은 메모가 있으면 새 탭에서 로그인한다.
 * 새 탭이 로그인을 알리면 메모가 있는 탭도 로그인된다. 메모를 브라우저 저장소에 맡기지 않아도 된다.
 *
 * @returns 다른 탭에 저장을 기다리는 메모가 있는지
 */
export function useLoginTabs(status: SessionStatus, hasMemo: boolean): boolean {
  const [memoWaiting, setMemoWaiting] = useState(false)
  const channel = useRef<BroadcastChannel | null>(null)
  const latest = useRef({ status, hasMemo })
  const announced = useRef<SessionStatus>('restoring')

  useEffect(() => {
    latest.current = { status, hasMemo }
  })

  useEffect(() => {
    const opened = new BroadcastChannel('fitbridge')
    channel.current = opened
    opened.onmessage = ({ data }: MessageEvent<Message>) => {
      if (data === 'signed-in' && latest.current.status !== 'signedIn') {
        void refreshSession()
        if (latest.current.hasMemo) {
          opened.postMessage('memo-waiting' satisfies Message)
        }
      } else if (data === 'signed-out') {
        endSession()
      } else if (data === 'memo-waiting') {
        setMemoWaiting(true)
      }
    }
    return () => opened.close()
  }, [])

  useEffect(() => {
    const before = announced.current
    announced.current = status
    // 다른 탭이 알려서 로그인한 탭은 다시 알리지 않는다.
    if (status === 'signedIn' && before === 'restoring') {
      channel.current?.postMessage('signed-in' satisfies Message)
    }
    if (status === 'signedOut' && before === 'signedIn') {
      channel.current?.postMessage('signed-out' satisfies Message)
    }
  }, [status])

  // 로그아웃하면 이어서 저장할 수 없으므로 알리지 않는다.
  return memoWaiting && status === 'signedIn'
}
