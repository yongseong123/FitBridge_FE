import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, expect, test } from 'vitest'
import type { EditRequest, SavedSessionItem, SavedSetItem, Totals } from '../../api/generated/model/index.ts'
import { renderApp, signIn } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

const WORKOUT = '*/api/v1/workouts/:id'

const totals: Totals = {
  workoutDays: 1,
  successfulSets: 3,
  successfulReps: 20,
  failedAttempts: 0,
  volumeKg: 1080,
  warmupSets: 0,
}

const set = (change: Partial<SavedSetItem>): SavedSetItem => ({
  outcome: 'SUCCESS',
  reps: null,
  durationSeconds: null,
  distanceMeters: null,
  weight: null,
  warmup: false,
  ...change,
})

let sessions: SavedSessionItem[]
let sent: { method: string; url: URL; body: EditRequest | null }[]

beforeEach(() => {
  signIn()
  sent = []
  sessions = [
    {
      sessionId: 1,
      version: 4,
      date: '2026-12-22',
      sequence: 1,
      exercises: [
        {
          name: '벤치',
          standardName: '벤치프레스',
          sets: [
            set({ reps: 10, weight: { value: 60, unit: 'KG' } }),
            set({ reps: 8, weight: { value: 62.5, unit: 'KG' } }),
          ],
        },
        { name: '플랭크', standardName: '플랭크', sets: [set({ durationSeconds: 90 })] },
      ],
    },
  ]
  const record = async (request: Request, hasBody: boolean) =>
    sent.push({
      method: request.method,
      url: new URL(request.url),
      body: hasBody ? ((await request.json()) as EditRequest) : null,
    })
  server.use(
    http.get('*/api/v1/reports/weekly', () =>
      HttpResponse.json({
        start: '2026-12-21',
        end: '2026-12-27',
        totals,
        exclusions: { setsWithoutVolume: 0, unknownOutcomeSets: 0 },
        days: [],
        bodyParts: [],
        exercises: [],
        reps: { ranges: [], setsWithoutReps: 0 },
        trend: [],
        progress: null,
      }),
    ),
    http.get('*/api/v1/workouts', () => HttpResponse.json({ sessions })),
    http.post(`${WORKOUT}/preview`, () =>
      HttpResponse.json({ before: totals, after: { ...totals, volumeKg: 1120 } }),
    ),
    http.put(WORKOUT, async ({ request }) => {
      await record(request, true)
      sessions = [{ ...sessions[0], version: 5 }]
      return new HttpResponse(null, { status: 204 })
    }),
    http.delete(WORKOUT, async ({ request }) => {
      await record(request, false)
      sessions = []
      return new HttpResponse(null, { status: 204 })
    }),
  )
})

async function openEditor() {
  renderApp('/reports?period=week&date=2026-12-22')
  fireEvent.click(await screen.findByRole('button', { name: '2026년 12월 22일 (화) 기록 고치기' }))
}

const group = (name: string) => within(screen.getByRole('group', { name }))
const FIRST = '벤치 (벤치프레스) 1세트'
const SECOND = '벤치 (벤치프레스) 2세트'
const PLANK = '플랭크 1세트'

function type(name: string, label: string, value: string) {
  fireEvent.change(group(name).getByLabelText(label), { target: { value } })
}

const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

test('세트를 고치고, 바뀐 내용과 볼륨을 확인한 뒤 한 번에 저장한다', async () => {
  await openEditor()
  expect(screen.getByRole<HTMLButtonElement>('button', { name: '아직 고친 것이 없습니다' }).disabled).toBe(true)

  type(FIRST, '중량', '65')
  type(FIRST, '횟수', '8')
  fireEvent.click(group(SECOND).getByRole('button', { name: '세트 지우기' }))
  fireEvent.click(within(screen.getByRole('region', { name: '벤치 (벤치프레스)' })).getByRole('button', { name: '세트 추가' }))
  expect(sent).toHaveLength(0)
  press('바뀐 내용 확인')

  const confirm = within(await screen.findByRole('group', { name: '2026년 12월 22일 (화) 바뀐 내용' }))
  expect(confirm.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
    '벤치 (벤치프레스) 1세트: 60kg 10회 → 65kg 8회',
    '벤치 (벤치프레스) 2세트 지움: 62.5kg 8회',
    '벤치 (벤치프레스) 세트 추가: 65kg 8회',
  ])
  expect(confirm.getByText('1,080kg → 1,120kg')).toBeDefined()
  expect(sent).toHaveLength(0)
  press('저장하기')

  expect(await screen.findByText(/기록을 고쳤습니다/)).toBeDefined()
  expect(sent).toHaveLength(1)
  expect(sent[0].body).toEqual({
    expectedVersion: 4,
    exercises: [
      { position: 1, sets: [1, 2].map(() => set({ reps: 8, weight: { value: 65, unit: 'KG' } })) },
      { position: 2, sets: [set({ durationSeconds: 90 })] },
    ],
  })
  expect(screen.getByRole('link', { name: '이력에서 되돌리기' })).toBeDefined()
})

test('시간, 거리, 결과, 워밍업을 고치고, 확인한 뒤에도 이어서 고칠 수 있다', async () => {
  await openEditor()
  expect(group(PLANK).getByLabelText<HTMLInputElement>('시간(분)').value).toBe('1')
  expect(group(PLANK).getByLabelText<HTMLInputElement>('시간(초)').value).toBe('30')
  type(PLANK, '시간(초)', '')
  fireEvent.click(group(FIRST).getByRole('button', { name: '자세히' }))
  type(FIRST, '결과', 'FAILURE')
  type(FIRST, '횟수', '0')
  fireEvent.click(group(FIRST).getByLabelText('워밍업'))
  press('바뀐 내용 확인')
  await screen.findByText('1분')
  press('계속 고치기')

  type(PLANK, '거리(m)', '200')
  press('바뀐 내용 확인')
  await screen.findByText('200m 1분')
  press('저장하기')

  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0].body?.exercises[0].sets[0]).toEqual(
    set({ reps: 0, weight: { value: 60, unit: 'KG' }, outcome: 'FAILURE', warmup: true }),
  )
  expect(sent[0].body?.exercises[1].sets).toEqual([set({ durationSeconds: 60, distanceMeters: 200 })])
})

test('저장할 수 없는 값은 이유를 알리고 확인으로 넘어가지 않는다', async () => {
  await openEditor()
  const problem = (label: string, value: string) => {
    type(FIRST, label, value)
    return group(FIRST).getByRole('alert').textContent
  }

  expect(problem('횟수', '')).toMatch('횟수, 시간, 거리 가운데 하나')
  expect(problem('횟수', '8.5')).toMatch('정수')
  expect(problem('횟수', '0')).toMatch('실패한 세트에만')
  expect(problem('횟수', '1001')).toMatch('1,000까지')
  type(FIRST, '횟수', '10')
  expect(problem('중량', '육십')).toMatch('중량은')
  expect(problem('중량', '1000.5')).toMatch('중량은')
  expect(screen.getByRole<HTMLButtonElement>('button', { name: '잘못 적은 세트가 있습니다' }).disabled).toBe(true)

  // 맨몸 운동이면 중량을 비워 둔다.
  type(FIRST, '중량', '')
  expect(group(FIRST).queryByRole('alert')).toBeNull()
  expect(screen.getByRole<HTMLButtonElement>('button', { name: '바뀐 내용 확인' }).disabled).toBe(false)
})

test('지운 세트와 종목은 저장하기 전에 되돌릴 수 있고, 모두 지우면 기록을 지운다고 먼저 알린다', async () => {
  await openEditor()
  fireEvent.click(group(FIRST).getByRole('button', { name: '세트 지우기' }))
  fireEvent.click(group(FIRST).getByRole('button', { name: '되돌리기' }))
  expect(screen.getByRole('button', { name: '아직 고친 것이 없습니다' })).toBeDefined()

  const bench = within(screen.getByRole('region', { name: '벤치 (벤치프레스)' }))
  fireEvent.click(bench.getByRole('button', { name: '종목 지우기' }))
  press('바뀐 내용 확인')
  const confirm = within(await screen.findByRole('group', { name: '2026년 12월 22일 (화) 바뀐 내용' }))
  expect(confirm.getByRole('listitem').textContent).toBe('벤치 (벤치프레스) 종목 지움: 60kg 10회, 62.5kg 8회')
  press('계속 고치기')
  // 마지막 세트를 지우면 종목도 없어진다.
  fireEvent.click(group(PLANK).getByRole('button', { name: '세트 지우기' }))
  press('바뀐 내용 확인')

  expect(await screen.findByText(/이 기록을 통째로 지웁니다/)).toBeDefined()
  expect(sent).toHaveLength(0)
  press('기록 지우기')

  expect(await screen.findByText(/기록을 지웠습니다/)).toBeDefined()
  expect(sent.map(({ method }) => method)).toEqual(['DELETE'])
  expect(sent[0].url.searchParams.get('expectedVersion')).toBe('4')
})

test('기록을 통째로 지울 때 한 번 더 묻는다', async () => {
  await openEditor()
  press('이 기록 지우기')
  expect(sent).toHaveLength(0)
  press('기록 지우기')

  expect(await screen.findByText(/기록을 지웠습니다/)).toBeDefined()
  expect(screen.getByText(/이 기간에 저장한 기록이 없습니다/)).toBeDefined()
})

test('다른 곳에서 먼저 바뀐 기록은 덮어쓰지 않고 지금 기록을 불러온다', async () => {
  server.use(http.put(WORKOUT, () => HttpResponse.json({ code: 'WORKOUT_CHANGED' }, { status: 409 })))
  await openEditor()
  type(FIRST, '횟수', '9')
  press('바뀐 내용 확인')
  fireEvent.click(await screen.findByRole('button', { name: '저장하기' }))

  expect(await screen.findByText(/다른 곳에서 이 기록이 바뀌어 저장하지 않았습니다/)).toBeDefined()
  sessions = [{ ...sessions[0], version: 5, exercises: [sessions[0].exercises[1]] }]
  press('지금 기록 불러오기')

  await waitFor(() => expect(screen.queryByText('벤치 (벤치프레스)')).toBeNull())
  expect(screen.getByRole('button', { name: '2026년 12월 22일 (화) 기록 고치기' })).toBeDefined()
})

test('기록을 다시 불러오지 못해도 고치던 내용이 남아 있다', async () => {
  await openEditor()
  type(FIRST, '횟수', '9')
  server.use(http.get('*/api/v1/workouts', () => HttpResponse.error()))
  // 다른 앱에 다녀오면 다시 불러온다.
  fireEvent(window, new Event('visibilitychange'))

  expect(await screen.findByText(/불러오지 못했습니다/)).toBeDefined()
  expect(group(FIRST).getByLabelText<HTMLInputElement>('횟수').value).toBe('9')
})

test('저장 응답을 받지 못하면 적은 것을 남기고 같은 번호로 다시 보낸다', async () => {
  const ids: (string | null)[] = []
  server.use(
    http.put(WORKOUT, ({ request }) => {
      ids.push(new URL(request.url).searchParams.get('requestId'))
      return ids.length === 1 ? HttpResponse.error() : new HttpResponse(null, { status: 204 })
    }),
  )
  await openEditor()
  type(FIRST, '횟수', '9')
  press('바뀐 내용 확인')
  fireEvent.click(await screen.findByRole('button', { name: '저장하기' }))
  await screen.findByText(/저장했는지 확인하지 못했습니다/)
  press('저장하기')

  await screen.findByText(/기록을 고쳤습니다/)
  expect(ids[0]).not.toBeNull()
  expect(ids[1]).toBe(ids[0])
})
