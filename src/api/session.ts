/**
 * 로그인 상태와 접근 토큰. 토큰은 이 파일의 변수에만 두고 브라우저 저장소에 남기지 않는다.
 * 로그인 유지는 브라우저가 가진 HttpOnly 쿠키가 하고, 화면을 새로 열면 그 쿠키로 토큰을 다시 받는다.
 */
export type SessionStatus =
  /** 쿠키로 로그인을 되살리는 중 */
  | 'restoring'
  | 'signedIn'
  | 'signedOut'
  /** 서버에 닿지 못해 로그인했는지 알 수 없음 */
  | 'unavailable'

export type Session = {
  status: SessionStatus
  /** 로그인할 때마다 오른다. 앞의 로그인으로 받은 결과인지 구분하는 데 쓴다. */
  signIns: number
}

const REFRESH_URL = '/api/v1/auth/refresh'

let session: Session = { status: 'restoring', signIns: 0 }
let accessToken: string | null = null
let refreshing: Promise<void> | null = null
/** 로그아웃한 뒤에 끝난 갱신이 다시 로그인시키지 않도록 센다. */
let endings = 0
const listeners = new Set<() => void>()

function setStatus(status: SessionStatus) {
  if (session.status === status) {
    return
  }
  session = { status, signIns: session.signIns + (status === 'signedIn' ? 1 : 0) }
  listeners.forEach((listener) => listener())
}

export function getSession(): Session {
  return session
}

export function getAccessToken(): string | null {
  return accessToken
}

export function subscribeSession(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** 쿠키로 접근 토큰을 새로 받는다. 동시에 여러 번 불러도 요청은 한 번만 보낸다. */
export function refreshSession(): Promise<void> {
  refreshing ??= refresh().finally(() => {
    refreshing = null
  })
  return refreshing
}

async function refresh() {
  const before = endings
  let response: Response
  let token: string | null = null
  try {
    response = await fetch(new URL(REFRESH_URL, window.location.origin), { method: 'POST' })
    if (response.ok) {
      token = ((await response.json()) as { accessToken: string }).accessToken
    }
  } catch {
    if (before === endings) {
      setStatus('unavailable')
    }
    return
  }
  if (before !== endings) {
    return
  }
  if (token !== null) {
    accessToken = token
    setStatus('signedIn')
  } else if (response.status === 401) {
    accessToken = null
    setStatus('signedOut')
  } else {
    setStatus('unavailable')
  }
}

/** 로그인했는지 아직 모르면 먼저 확인한다. */
export async function ensureSession(): Promise<void> {
  if (session.status === 'restoring' || session.status === 'unavailable') {
    await refreshSession()
  }
}

/** 로그아웃하거나 계정을 지운 뒤 이 화면의 로그인을 끝낸다. */
export function endSession() {
  endings += 1
  accessToken = null
  setStatus('signedOut')
}

/** 테스트마다 화면을 새로 연 상태로 되돌린다. */
export function resetSession() {
  endings += 1
  accessToken = null
  refreshing = null
  session = { status: 'restoring', signIns: 0 }
}
