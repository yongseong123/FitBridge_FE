import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from './App.tsx'

test('첫 화면에 서비스 이름이 보인다', () => {
  render(<App />)

  // 이름이 없으면 getByRole이 예외를 던져 테스트가 실패한다.
  expect(screen.getByRole('heading', { name: 'FitBridge' })).toBeDefined()
})
