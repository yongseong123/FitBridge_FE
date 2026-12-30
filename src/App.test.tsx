import { fireEvent, screen, waitFor } from '@testing-library/react'
import { expect, test } from 'vitest'
import { renderApp, signIn } from './test/render.tsx'

test('메인페이지에서 메모 화면으로 간다', () => {
  renderApp('/')
  expect(screen.getByRole('heading', { level: 1, name: /붙여넣기만 하세요/ })).toBeDefined()

  fireEvent.click(screen.getAllByRole('link', { name: '메모 붙여넣기' })[0])

  // 입력창이 없으면 getByRole이 예외를 던져 테스트가 실패한다.
  expect(screen.getByRole('textbox', { name: '운동 메모를 붙여넣으세요' })).toBeDefined()
})

test('없는 주소로 들어오면 첫 화면으로 가는 링크를 보여준다', () => {
  renderApp('/unknown')

  expect(screen.getByRole('link', { name: '첫 화면으로 가기' }).getAttribute('href')).toBe('/')
})

test('로그인하지 않고 통계 주소로 들어오면 로그인하라고 알린다', async () => {
  renderApp('/reports')

  expect(await screen.findByRole('heading', { name: '로그인이 필요합니다' })).toBeDefined()
  expect(screen.queryByRole('navigation', { name: '주 메뉴' })).toBeNull()
})

test('적은 메모가 있으면 새 탭에서 로그인해 메모를 잃지 않게 한다', async () => {
  renderApp()
  const link = await screen.findByRole('link', { name: 'Google로 로그인' })
  expect(link.getAttribute('target')).toBeNull()

  fireEvent.change(screen.getByRole('textbox'), { target: { value: '스쿼트 100kg 5회' } })

  expect(screen.getByRole('link', { name: /Google로 로그인/ }).getAttribute('target')).toBe('_blank')
})

test('다른 탭에서 로그인하면 이 탭도 로그인하고 메모는 그대로 둔다', async () => {
  renderApp()
  await screen.findByRole('link', { name: 'Google로 로그인' })
  fireEvent.change(screen.getByRole('textbox'), { target: { value: '스쿼트 100kg 5회' } })

  signIn()
  const otherTab = new BroadcastChannel('fitbridge')
  const reply = new Promise((resolve) => {
    otherTab.onmessage = (event) => resolve(event.data)
  })
  otherTab.postMessage('signed-in')

  await waitFor(() => expect(screen.getAllByRole('navigation', { name: '주 메뉴' }).length).toBeGreaterThan(0))
  await expect(reply).resolves.toBe('memo-waiting')
  expect(screen.getByRole<HTMLTextAreaElement>('textbox').value).toBe('스쿼트 100kg 5회')
  otherTab.close()
})

test('새 탭에서 로그인한 뒤 로그아웃하면 로그인했다는 안내를 지운다', async () => {
  signIn()
  renderApp()
  await screen.findAllByRole('navigation', { name: '주 메뉴' })
  const memoTab = new BroadcastChannel('fitbridge')
  memoTab.postMessage('memo-waiting')
  expect(await screen.findByText(/메모를 붙여넣은 탭으로 돌아가면/)).toBeDefined()

  memoTab.postMessage('signed-out')

  expect(await screen.findByRole('link', { name: 'Google로 로그인' })).toBeDefined()
  expect(screen.queryByText(/메모를 붙여넣은 탭으로 돌아가면/)).toBeNull()
  memoTab.close()
})

test('로그인에 실패하고 돌아오면 알린다', async () => {
  renderApp('/?login=failed')

  expect((await screen.findByRole('alert')).textContent).toContain('로그인을 마치지 못했습니다')
})
