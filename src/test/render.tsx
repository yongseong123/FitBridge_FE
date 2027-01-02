import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'
import App from '../App.tsx'
import { server } from './server.ts'

/** 앱 전체를 그 주소에서 연다. */
export function renderApp(path = '/memo') {
  vi.stubGlobal('scrollTo', () => {})
  // jsdom에는 화면 배치가 없어 이 함수도 없다.
  Element.prototype.scrollIntoView ??= () => {}
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

/** 브라우저에 로그인 쿠키가 남아 있는 상태로 만든다. */
export function signIn() {
  server.use(
    http.post('*/api/v1/auth/refresh', () => HttpResponse.json({ accessToken: 'test-token', expiresInSeconds: 900 })),
  )
}
