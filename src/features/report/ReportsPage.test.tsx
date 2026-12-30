import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { ReportResponse, WorkoutsResponse } from '../../api/generated/model/index.ts'
import { renderApp, signIn } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

const requests: string[] = []

const week: ReportResponse = {
  start: '2026-12-21',
  end: '2026-12-27',
  totals: { workoutDays: 1, successfulSets: 3, successfulReps: 30, failedAttempts: 0, volumeKg: 1800, warmupSets: 0 },
  exclusions: { setsWithoutVolume: 2, unknownOutcomeSets: 0 },
  days: [{ date: '2026-12-22', successfulSets: 3, successfulReps: 30, volumeKg: 1800 }],
}

const workouts: WorkoutsResponse = {
  sessions: [
    {
      sessionId: 1,
      version: 1,
      date: '2026-12-22',
      sequence: 1,
      exercises: [
        {
          name: '벤치',
          standardName: '벤치프레스',
          sets: [1, 2, 3].map(() => ({
            outcome: 'SUCCESS',
            reps: 10,
            durationSeconds: null,
            weight: { value: 60, unit: 'KG' },
            warmup: false,
          })),
        },
      ],
    },
  ],
}

beforeEach(() => {
  requests.length = 0
  signIn()
  const record = (request: Request) => requests.push(request.url.replace(/^.*\/api\/v1/, ''))
  server.use(
    http.get('*/api/v1/reports/weekly', ({ request }) => {
      record(request)
      return HttpResponse.json(week)
    }),
    http.get('*/api/v1/reports/monthly', ({ request }) => {
      record(request)
      return HttpResponse.json({ ...week, start: '2026-12-01', end: '2026-12-31' })
    }),
    http.get('*/api/v1/workouts', ({ request }) => {
      record(request)
      return HttpResponse.json(workouts)
    }),
  )
})

afterEach(() => vi.restoreAllMocks())

test('고른 날짜가 들어 있는 주의 합계, 빠진 항목, 저장한 기록을 보여준다', async () => {
  renderApp('/reports?period=week&date=2026-12-24')

  expect(await screen.findByText('중량이나 횟수가 없는 2세트는 볼륨에서 뺐습니다.')).toBeDefined()
  expect(requests).toContain('/reports/weekly?start=2026-12-21')
  expect(requests).toContain('/workouts?from=2026-12-21&to=2026-12-27')
  expect(await screen.findByText('벤치 (벤치프레스)')).toBeDefined()
  expect(screen.getByText('60kg 10회 3세트')).toBeDefined()
  expect(within(screen.getByRole('table')).getByText('1,800kg')).toBeDefined()
})

test('월간으로 바꾸고 앞뒤 달로 옮긴다', async () => {
  renderApp('/reports?period=week&date=2026-12-24')

  fireEvent.click(await screen.findByRole('button', { name: '월간' }))
  await waitFor(() => expect(requests).toContain('/reports/monthly?month=2026-12'))
  expect(requests).toContain('/workouts?from=2026-12-01&to=2026-12-31')

  fireEvent.click(screen.getByRole('button', { name: '다음 기간' }))
  await waitFor(() => expect(requests).toContain('/reports/monthly?month=2027-01'))
})

test('고른 기간을 CSV로 내려받는다', async () => {
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:csv')
  server.use(
    http.get('*/api/v1/workouts/export', ({ request }) => {
      requests.push(new URL(request.url).search)
      return new HttpResponse('date,exercise', { headers: { 'Content-Type': 'text/csv' } })
    }),
  )
  renderApp('/reports?period=week&date=2026-12-24')

  fireEvent.change(await screen.findByLabelText('시작일'), { target: { value: '2026-12-01' } })
  fireEvent.click(screen.getByRole('button', { name: 'CSV 내려받기' }))

  await waitFor(() => expect(click).toHaveBeenCalledOnce())
  expect(requests).toContain('?from=2026-12-01&to=2026-12-27')
})

test('백엔드가 받지 않는 기간은 보내기 전에 알린다', async () => {
  renderApp('/reports?period=week&date=2026-12-24')

  fireEvent.change(await screen.findByLabelText('시작일'), { target: { value: '2025-12-27' } })
  expect(screen.queryByRole('alert')).toBeNull()

  fireEvent.change(screen.getByLabelText('시작일'), { target: { value: '2025-12-26' } })
  expect(screen.getByRole('alert').textContent).toBe('한 번에 366일까지 받을 수 있습니다.')
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'CSV 내려받기' }).disabled).toBe(true)
})
