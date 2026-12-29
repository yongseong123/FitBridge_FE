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
  const response = await fetch(new URL(url, window.location.origin), options)
  if (!response.ok) {
    throw new ApiError(response.status, await readErrorCode(response))
  }
  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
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
