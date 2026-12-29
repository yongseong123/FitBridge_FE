import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './server.ts'

// 응답을 정하지 않은 요청은 실패시켜, 테스트가 실제 서버를 부르지 않게 한다.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  // Vitest 전역 함수를 켜지 않으면 Testing Library가 화면을 자동으로 정리하지 않는다.
  cleanup()
  server.resetHandlers()
})
afterAll(() => server.close())
