import { fireEvent, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import type { ReportResponse } from '../../api/generated/model/index.ts'
import { renderApp, signIn } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

const week: ReportResponse = {
  start: '2026-12-28',
  end: '2027-01-03',
  totals: { workoutDays: 2, successfulSets: 6, successfulReps: 60, failedAttempts: 0, volumeKg: 3000, warmupSets: 0 },
  exclusions: { setsWithoutVolume: 2, unknownOutcomeSets: 0 },
  days: [
    { date: '2026-12-28', successfulSets: 3, successfulReps: 30, volumeKg: 1800 },
    { date: '2026-12-30', successfulSets: 3, successfulReps: 30, volumeKg: 1200 },
  ],
  bodyParts: [],
  exercises: [],
  reps: { ranges: [], setsWithoutReps: 0 },
  trend: [],
  progress: null,
}

function weeklyReport(report: ReportResponse) {
  signIn()
  server.use(http.get('*/api/v1/reports/weekly', () => HttpResponse.json(report)))
}

test('소개의 예시 질문에 답하면 읽은 결과가 바뀐다', () => {
  renderApp('/')

  fireEvent.click(screen.getByRole('button', { name: '세트별 횟수' }))

  expect(screen.getByText('7회, 6회, 5회')).toBeDefined()
  expect(screen.getByRole('button', { name: '세트별 횟수' }).getAttribute('aria-pressed')).toBe('true')
})

test('로그인하면 메인페이지에 이번 주 합계와 날마다의 볼륨, 빠진 항목을 보여준다', async () => {
  weeklyReport(week)
  renderApp('/')

  expect(await screen.findByRole('heading', { level: 1, name: '이번 주에 든 무게' })).toBeDefined()
  expect(await screen.findByText('3,000')).toBeDefined()
  expect(screen.getByText('중량이나 횟수가 없는 2세트는 볼륨에서 뺐습니다.')).toBeDefined()
  const days = within(screen.getByRole('list', { name: '날짜별 볼륨' })).getAllByRole('listitem')
  expect(days.map((day) => day.textContent)).toEqual([
    expect.stringContaining('1,800kg'),
    expect.stringContaining('1,200kg'),
  ])
})

test('이번 주에 저장한 기록이 없으면 메모를 넣으라고 안내한다', async () => {
  weeklyReport({ ...week, days: [], totals: { ...week.totals, volumeKg: 0, workoutDays: 0 } })
  renderApp('/')

  expect(await screen.findByRole('heading', { level: 1, name: '이번 주 기록이 아직 없습니다' })).toBeDefined()
  expect(within(screen.getByRole('main')).getByRole('link', { name: '메모 붙여넣기' }).getAttribute('href')).toBe('/memo')
})
