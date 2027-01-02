import { fireEvent, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, expect, test } from 'vitest'
import type { ImportResponse } from '../../api/generated/model/index.ts'
import { renderApp, signIn } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

const IMPORT = '*/api/v1/imports/:id'

let detail: ImportResponse

beforeEach(() => {
  signIn()
  detail = {
    importId: 5,
    kind: 'IMPORT',
    status: 'COMPLETED',
    createdAt: '2026-12-30T03:00:00Z',
    undoable: true,
    changes: [{ sessionId: 1, date: '2026-12-22', changeType: 'CREATED', changedLater: false }],
  }
  server.use(
    http.get('*/api/v1/imports', () =>
      HttpResponse.json({
        imports: [{ importId: 5, kind: detail.kind, status: detail.status, createdAt: detail.createdAt, changeCount: 1 }],
      }),
    ),
    http.get(IMPORT, () => HttpResponse.json(detail)),
  )
})

async function openImport() {
  renderApp('/history')
  const summary = (await screen.findByText(/기록 1개$/)).closest('details')!
  summary.open = true
  fireEvent(summary, new Event('toggle'))
  await screen.findByText('2026년 12월 22일 (화)')
}

test('한 번 더 확인한 뒤에 가져오기를 취소한다', async () => {
  server.use(
    http.delete(IMPORT, () => {
      detail = { ...detail, status: 'UNDONE', undoable: false }
      return new HttpResponse(null, { status: 204 })
    }),
  )
  await openImport()

  fireEvent.click(screen.getByRole('button', { name: '이 가져오기 취소하기' }))
  expect(detail.status).toBe('COMPLETED')
  fireEvent.click(screen.getByRole('button', { name: '가져오기 취소하기' }))

  expect(await screen.findByText('취소함')).toBeDefined()
  expect(screen.queryByRole('button', { name: /취소하기/ })).toBeNull()
})

test('이후에 고친 기록이 있으면 취소할 수 없는 이유를 보여준다', async () => {
  detail = { ...detail, undoable: false, changes: [{ ...detail.changes[0], changedLater: true }] }
  await openImport()

  expect(screen.getByText(/나중에 한 것부터 취소해 주세요/)).toBeDefined()
  expect(screen.queryByRole('button', { name: /취소하기/ })).toBeNull()
})

test('직접 지운 기록은 무엇을 되돌리는지 알리고 되돌린다', async () => {
  detail = { ...detail, kind: 'DELETE', changes: [{ ...detail.changes[0], sessionId: null, changeType: 'DELETED' }] }
  server.use(
    http.delete(IMPORT, () => {
      detail = { ...detail, status: 'UNDONE', undoable: false }
      return new HttpResponse(null, { status: 204 })
    }),
  )
  await openImport()
  expect(screen.getByText('직접 지움 · 기록 1개')).toBeDefined()
  expect(screen.getByText('지움')).toBeDefined()

  fireEvent.click(screen.getByRole('button', { name: '지운 기록 되돌리기' }))
  fireEvent.click(screen.getByRole('button', { name: '되돌리기' }))

  expect(await screen.findByText('취소함')).toBeDefined()
})

test('지운 뒤에 같은 기록을 다시 저장했으면 되돌리지 않은 이유를 알린다', async () => {
  detail = { ...detail, kind: 'DELETE', changes: [{ ...detail.changes[0], sessionId: null, changeType: 'DELETED' }] }
  server.use(http.delete(IMPORT, () => HttpResponse.json({ code: 'ALREADY_SAVED' }, { status: 409 })))
  await openImport()

  fireEvent.click(screen.getByRole('button', { name: '지운 기록 되돌리기' }))
  fireEvent.click(screen.getByRole('button', { name: '되돌리기' }))

  expect(await screen.findByText(/같은 기록을 다시 저장해서 되돌리지 않았습니다/)).toBeDefined()
})
