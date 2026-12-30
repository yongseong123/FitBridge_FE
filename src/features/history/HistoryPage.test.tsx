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
    status: 'COMPLETED',
    createdAt: '2026-12-30T03:00:00Z',
    undoable: true,
    changes: [{ sessionId: 1, date: '2026-12-22', changeType: 'CREATED', changedLater: false }],
  }
  server.use(
    http.get('*/api/v1/imports', () =>
      HttpResponse.json({
        imports: [{ importId: 5, status: detail.status, createdAt: detail.createdAt, changeCount: 1 }],
      }),
    ),
    http.get(IMPORT, () => HttpResponse.json(detail)),
  )
})

async function openImport() {
  renderApp('/history')
  const summary = (await screen.findByText('기록 1개')).closest('details')!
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

  expect(screen.getByText(/나중에 한 가져오기부터 취소해 주세요/)).toBeDefined()
  expect(screen.queryByRole('button', { name: /취소하기/ })).toBeNull()
})
