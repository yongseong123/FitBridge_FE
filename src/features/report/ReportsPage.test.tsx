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
  bodyParts: [
    { bodyPart: 'CHEST', successfulSets: 2, successfulReps: 10, volumeKg: 600 },
    { bodyPart: 'LEGS', successfulSets: 1, successfulReps: 10, volumeKg: 900 },
    { bodyPart: null, successfulSets: 3, successfulReps: 10, volumeKg: 1000 },
  ],
  exercises: Array.from({ length: 10 }, (_, index) => ({
    name: `종목 ${index + 1}`,
    bodyPart: index === 0 ? null : 'CHEST',
    successfulSets: 10 - index,
    successfulReps: 10,
    volumeKg: (index + 1) * 100,
  })),
  reps: {
    ranges: [
      { minReps: 0, maxReps: 5, sets: 0 },
      { minReps: 6, maxReps: 12, sets: 3 },
      { minReps: 13, maxReps: null, sets: 1 },
    ],
    setsWithoutReps: 2,
  },
  trend: [
    { start: '2026-12-14', end: '2026-12-20', successfulSets: 5, successfulReps: 50, volumeKg: 25098.2 },
    { start: '2026-12-21', end: '2026-12-27', successfulSets: 3, successfulReps: 30, volumeKg: 1800 },
  ],
  progress: null,
}

/** 1일부터 days일까지, 하루에 100kg씩 쌓인 합계 */
const cumulative = (month: string, days: number) =>
  Array.from({ length: days }, (_, index) => ({
    date: `${month}-${String(index + 1).padStart(2, '0')}`,
    successfulSets: index + 1,
    successfulReps: index + 1,
    volumeKg: (index + 1) * 100,
  }))

const month: ReportResponse = {
  ...week,
  start: '2025-12-01',
  end: '2025-12-31',
  days: [{ date: '2025-12-22', successfulSets: 3, successfulReps: 30, volumeKg: 1800 }],
  progress: {
    cumulative: cumulative('2025-12', 31),
    previousCumulative: cumulative('2025-11', 30),
    topWeights: [
      {
        name: '벤치프레스',
        days: [
          { date: '2025-11-03', weight: { value: 135, unit: 'LB' }, weightKg: 61.2 },
          { date: '2025-12-22', weight: { value: 65, unit: 'KG' }, weightKg: 65 },
        ],
      },
    ],
  },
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
            distanceMeters: null,
            weight: { value: 60, unit: 'KG' },
            warmup: false,
          })),
        },
      ],
    },
  ],
}

beforeEach(() => {
  // 올해가 아닌 날짜에는 연도가 붙으므로, 해가 바뀌어도 결과가 같게 오늘을 정해 둔다.
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T12:00:00') })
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
      return HttpResponse.json(month)
    }),
    http.get('*/api/v1/rules', () => HttpResponse.json({ rules: [] })),
    http.get('*/api/v1/workouts', ({ request }) => {
      record(request)
      return HttpResponse.json(workouts)
    }),
  )
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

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

test('주간은 최근 주의 추이와 부위, 종목, 한 세트의 횟수를 고른 값으로 보여준다', async () => {
  renderApp('/reports?period=week&date=2026-12-24')

  const parts = await screen.findByRole('list', { name: '부위별 볼륨' })
  const texts = (list: HTMLElement) => within(list).getAllByRole('listitem').map((item) => item.textContent)
  expect(texts(parts)).toEqual(['하체900kg', '가슴600kg', '부위를 모르는 종목1,000kg'])
  expect(texts(screen.getByRole('list', { name: '종목별 볼륨' }))[0]).toBe('종목 101,000kg')
  expect(screen.getByText('나머지 2종목 보기')).toBeDefined()
  expect(screen.getByText('부위를 모르는 종목 1개의 부위 정하기')).toBeDefined()
  expect(await screen.findByRole('button', { name: '종목 1의 부위 정하기', hidden: true })).toBeDefined()
  expect(screen.getByText('5회 이하').parentElement?.textContent).toContain('0세트')
  expect(screen.getByText('횟수가 없는 2세트는 뺐습니다.')).toBeDefined()
  expect(screen.queryByRole('slider')).toBeNull()

  fireEvent.click(screen.getByRole('button', { name: '세트' }))
  expect(texts(screen.getByRole('list', { name: '종목별 세트' }))[0]).toBe('종목 110세트')

  // 막대를 누르면 그 주로 가고, 고른 값은 그대로다.
  fireEvent.click(screen.getByRole('link', { name: '12월 14일 ~ 12월 20일 5세트' }))
  await waitFor(() => expect(requests).toContain('/reports/weekly?start=2026-12-14'))
  expect(screen.getByRole('button', { name: '세트' }).getAttribute('aria-pressed')).toBe('true')
})

test('월간은 지난달과 견준 누적 합계와 최고 중량의 변화를 날짜마다 보여준다', async () => {
  renderApp('/reports?period=month&date=2025-12-24')

  const total = await screen.findByRole('slider', { name: '1일부터 쌓은 볼륨' })
  // 지난달은 30일까지라 마지막 날의 합계와 견준다.
  expect(total.getAttribute('aria-valuetext')).toBe(
    '이 달 2025년 12월 31일까지 3,100kg, 지난달 2025년 11월 30일까지 3,000kg',
  )
  fireEvent.keyDown(total, { key: 'Home' })
  expect(total.getAttribute('aria-valuetext')).toBe(
    '이 달 2025년 12월 1일까지 100kg, 지난달 2025년 11월 1일까지 100kg',
  )

  const weight = screen.getByRole('slider', { name: '벤치프레스 최고 중량' })
  expect(weight.getAttribute('aria-valuetext')).toBe('2025년 12월 22일 65kg')
  fireEvent.keyDown(weight, { key: 'ArrowLeft' })
  expect(weight.getAttribute('aria-valuetext')).toBe('2025년 11월 3일 135lb')
})

test('기록이 없는 기간은 앞 기간의 추이만 보여준다', async () => {
  server.use(
    http.get('*/api/v1/reports/monthly', () =>
      HttpResponse.json({ ...month, days: [], bodyParts: [], exercises: [], progress: { ...month.progress, topWeights: [] } }),
    ),
  )
  renderApp('/reports?period=month&date=2025-12-24')

  expect(await screen.findByRole('list', { name: '최근 2개월 볼륨' })).toBeDefined()
  expect(screen.queryByRole('slider')).toBeNull()
  expect(screen.queryByRole('heading', { name: '부위별 볼륨' })).toBeNull()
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
