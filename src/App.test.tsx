import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test } from 'vitest'
import App from './App.tsx'

function renderAt(path: string) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

test('첫 화면에 메모 입력창이 보인다', () => {
  renderAt('/')

  // 입력창이 없으면 getByRole이 예외를 던져 테스트가 실패한다.
  expect(screen.getByRole('textbox', { name: '운동 메모를 붙여넣으세요' })).toBeDefined()
})

test('없는 주소로 들어오면 첫 화면으로 가는 링크를 보여준다', () => {
  renderAt('/unknown')

  expect(screen.getByRole('link', { name: '첫 화면으로 가기' }).getAttribute('href')).toBe('/')
})
