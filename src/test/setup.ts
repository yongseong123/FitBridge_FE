import { cleanup } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'
import { resetSession } from '../api/session.ts'
import { server } from './server.ts'

// 응답을 정하지 않은 요청은 실패시켜, 테스트가 실제 서버를 부르지 않게 한다.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
  resetSession()
  // 화면을 열면 항상 로그인을 확인한다. 로그인한 화면은 테스트에서 signIn으로 정한다.
  server.use(http.post('*/api/v1/auth/refresh', () => HttpResponse.json({ code: 'UNAUTHENTICATED' }, { status: 401 })))
})
afterEach(() => {
  // Vitest 전역 함수를 켜지 않으면 Testing Library가 화면을 자동으로 정리하지 않는다.
  cleanup()
  server.resetHandlers()
})
afterAll(() => server.close())
