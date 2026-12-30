import { useSyncExternalStore } from 'react'
import { getSession, subscribeSession } from '../../api/session.ts'

export function useSession() {
  return useSyncExternalStore(subscribeSession, getSession)
}
