import { ensureSession, getAccessToken, refreshSession } from './session.ts'

/** 실패한 API 응답. 메모 원문이 섞일 수 있으므로 요청과 응답 본문은 담지 않는다. */
export class ApiError extends Error {
  readonly status: number
  /** 백엔드가 정한 오류 코드. 백엔드까지 닿지 못한 응답이면 null이다. */
  readonly code: string | null

  constructor(status: number, code: string | null) {
    super(`API 요청이 실패했습니다. (${status})`)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

/** Orval이 만든 호출 코드가 모두 거치는 함수 */
export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await authorizedFetch(url, options)
  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}

/** JSON이 아닌 응답을 파일로 받는다. */
export async function apiFetchFile(url: string): Promise<Blob> {
  const response = await authorizedFetch(url)
  return response.blob()
}

/** 로그인했으면 토큰을 붙인다. 토큰이 만료됐으면 한 번만 새로 받아 다시 보낸다. */
async function authorizedFetch(url: string, options?: RequestInit): Promise<Response> {
  await ensureSession()
  const token = getAccessToken()
  let response = await send(url, options, token)
  if (response.status === 401 && token !== null) {
    if (getAccessToken() === token) {
      await refreshSession()
    }
    // 로그인이 풀렸으면 토큰 없이 보낸다. 로그인하지 않아도 되는 요청은 이대로 성공한다.
    if (getAccessToken() !== token) {
      response = await send(url, options, getAccessToken())
    }
  }
  if (!response.ok) {
    throw new ApiError(response.status, await readErrorCode(response))
  }
  return response
}

function send(url: string, options: RequestInit | undefined, token: string | null): Promise<Response> {
  const headers = new Headers(options?.headers)
  if (token !== null) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  return fetch(new URL(url, window.location.origin), { ...options, headers })
}

async function readErrorCode(response: Response): Promise<string | null> {
  try {
    const body: unknown = await response.json()
    if (typeof body === 'object' && body !== null && 'code' in body && typeof body.code === 'string') {
      return body.code
    }
  } catch {
    // 서버가 꺼져 있으면 JSON이 아닌 응답이 올 수 있다. 상태 코드만으로 처리한다.
  }
  return null
}
