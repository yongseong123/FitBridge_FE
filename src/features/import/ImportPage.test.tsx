import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, expect, test, vi } from 'vitest'
import type { PreviewRequest, PreviewResponse, SetItem } from '../../api/generated/model/index.ts'
import { server } from '../../test/server.ts'
import ImportPage from './ImportPage.tsx'

const PREVIEW = '*/api/v1/imports/preview'
const SLASH = 'SLASH_MEANING:N(/N)+'
const MEMO = '2026-12-23 등\n워밍업 랫풀다운 45 12회\n풀업 7/6/5\n풀업 1/2/3 못함\n휴식 90초'

const latPulldown: SetItem = {
  lineNumber: 2,
  outcome: 'SUCCESS',
  reps: 12,
  durationSeconds: null,
  weight: { value: 45, unit: 'KG' },
  warmup: true,
  resolvedBy: 'DEFAULT',
}

const pullUps: SetItem[] = [7, 6, 5].map((reps) => ({
  lineNumber: 3,
  outcome: 'SUCCESS',
  reps,
  durationSeconds: null,
  weight: null,
  warmup: false,
  resolvedBy: 'ANSWER',
}))

/** 백엔드가 MEMO에 돌려주는 응답을 답에 따라 만든다. */
function response(answered: boolean): PreviewResponse {
  return {
    parserVersion: '0.1.0',
    documents: [
      {
        documentId: 'memo-1',
        lines: [
          { number: 1, text: '2026-12-23 등', kind: 'DATE', verdict: 'READY', reason: null, questionKey: null },
          { number: 2, text: '워밍업 랫풀다운 45 12회', kind: 'SET', verdict: 'READY', reason: null, questionKey: null },
          answered
            ? { number: 3, text: '풀업 7/6/5', kind: 'SET', verdict: 'READY', reason: null, questionKey: null }
            : {
                number: 3,
                text: '풀업 7/6/5',
                kind: 'SET',
                verdict: 'REVIEW',
                reason: { code: 'SLASH_MEANING', message: '숫자가 세트별 횟수인지 확인해야 합니다.' },
                questionKey: SLASH,
              },
          {
            number: 4,
            text: '풀업 1/2/3 못함',
            kind: 'SET',
            verdict: 'UNPARSED',
            reason: { code: 'UNKNOWN_NOTATION', message: '아직 지원하지 않는 표기입니다.' },
            questionKey: null,
          },
          {
            number: 5,
            text: '휴식 90초',
            kind: 'REST',
            verdict: 'EXCLUDED',
            reason: { code: 'REST', message: '휴식 시간은 운동 기록에 넣지 않습니다.' },
            questionKey: null,
          },
        ],
      },
    ],
    sessions: [
      {
        sessionKey: 'memo-1:1',
        date: '2026-12-23',
        sequence: 1,
        exercises: [
          { name: '랫풀다운', sets: [latPulldown] },
          ...(answered ? [{ name: '풀업', sets: pullUps }] : []),
        ],
      },
    ],
    questions: [
      {
        questionKey: SLASH,
        type: 'SLASH_MEANING',
        message: "'7/6/5'의 숫자는 무엇을 뜻하나요?",
        lines: [{ documentId: 'memo-1', number: 3 }],
        choices: [
          { value: 'REPS_PER_SET', label: '세트별 횟수' },
          { value: 'EXCLUDE', label: '기록하지 않음' },
        ],
        selected: answered ? 'REPS_PER_SET' : null,
      },
    ],
    weeks: [
      {
        start: '2026-12-21',
        end: '2026-12-27',
        totals: {
          workoutDays: 1,
          successfulSets: answered ? 4 : 1,
          successfulReps: answered ? 30 : 12,
          failedAttempts: 0,
          volumeKg: 540,
          warmupSets: 1,
        },
        exclusions: { setsWithoutVolume: answered ? 3 : 0, unknownOutcomeSets: 0, unresolvedLines: answered ? 1 : 2 },
      },
    ],
    unassignedLineCount: 2,
  }
}

const requests: PreviewRequest[] = []

beforeEach(() => {
  requests.length = 0
  vi.stubGlobal('scrollTo', () => {})
  server.use(
    http.post(PREVIEW, async ({ request }) => {
      const body = (await request.json()) as PreviewRequest
      requests.push(body)
      return HttpResponse.json(response(body.answers.length > 0))
    }),
  )
})

function memoInput() {
  return screen.getByRole<HTMLTextAreaElement>('textbox')
}

function submit(memo = MEMO) {
  fireEvent.change(memoInput(), { target: { value: memo } })
  fireEvent.click(screen.getByRole('button', { name: '메모 해석하기' }))
}

async function showResult() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ImportPage />
    </QueryClientProvider>,
  )
  submit()
  await screen.findByRole('heading', { name: '메모를 이렇게 읽었습니다' })
}

function lineItem(text: string) {
  const list = within(screen.getByRole('region', { name: '원문과 읽은 결과' }))
  return within(list.getByText(text).closest('li')!)
}

test('원문의 모든 줄을 읽은 결과나 빠진 이유와 함께 보여준다', async () => {
  await showResult()

  expect(lineItem('워밍업 랫풀다운 45 12회').getByText(/랫풀다운 워밍업 45kg 12회/)).toBeDefined()
  expect(lineItem('워밍업 랫풀다운 45 12회').getByText('단위가 없어 kg으로 계산했습니다.')).toBeDefined()
  expect(lineItem('풀업 7/6/5').getByText(/숫자가 세트별 횟수인지/)).toBeDefined()
  expect(lineItem('풀업 1/2/3 못함').getByText(/아직 지원하지 않는 표기입니다/)).toBeDefined()
  expect(lineItem('휴식 90초').getByText(/휴식 시간은 운동 기록에/)).toBeDefined()
})

test('백엔드가 계산한 주간 합계와 합계에서 빠진 것을 함께 보여준다', async () => {
  await showResult()

  const weeks = within(screen.getByRole('region', { name: '주간 합계' }))
  expect(weeks.getByRole('heading', { name: '12월 21일부터 12월 27일까지' })).toBeDefined()
  expect(weeks.getByText('540kg')).toBeDefined()
  expect(weeks.getByText('워밍업 1세트가 합계에 들어 있습니다.')).toBeDefined()
  expect(weeks.getByText('확인하거나 고쳐야 할 2줄은 합계에서 뺐습니다.')).toBeDefined()
  expect(weeks.getByText('날짜를 알 수 없는 줄 2개는 어느 주에도 넣지 않았습니다.')).toBeDefined()
})

test('질문에 답하면 모든 답을 다시 보내 결과를 바꾸고, 답을 바꾸려 하면 되돌린다', async () => {
  await showResult()
  const question = within(screen.getByRole('group', { name: "'7/6/5'의 숫자는 무엇을 뜻하나요?" }))
  expect(question.getByText('이 답은 1줄에 적용됩니다.')).toBeDefined()

  fireEvent.click(question.getByRole('button', { name: '세트별 횟수' }))

  await screen.findByText(/풀업 7회, 6회, 5회/)
  expect(requests.at(-1)?.answers).toEqual([{ questionKey: SLASH, choice: 'REPS_PER_SET' }])
  expect(question.getByText(/세트별 횟수/)).toBeDefined()
  expect(screen.getByRole('heading', { name: '모두 확인했습니다' })).toBeDefined()

  fireEvent.click(question.getByRole('button', { name: '답 바꾸기' }))

  await waitFor(() => expect(screen.queryByText(/풀업 7회, 6회, 5회/)).toBeNull())
  expect(requests.at(-1)?.answers).toEqual([])
})

test('메모를 고치면 앞의 답을 새 메모에 적용하지 않는다', async () => {
  await showResult()
  fireEvent.click(screen.getByRole('button', { name: '세트별 횟수' }))
  await screen.findByText(/풀업 7회, 6회, 5회/)

  fireEvent.click(screen.getByRole('button', { name: '메모 고치기' }))
  expect(memoInput().value).toBe(MEMO)
  submit(`${MEMO}\n딥스 10회`)

  await screen.findByRole('heading', { name: '메모를 이렇게 읽었습니다' })
  expect(requests.at(-1)?.answers).toEqual([])
  expect(requests.at(-1)?.documents[0].content).toBe(`${MEMO}\n딥스 10회`)
})

test('해석에 실패해도 붙여넣은 메모가 남아 있다', async () => {
  server.use(http.post(PREVIEW, () => new HttpResponse(null, { status: 502 })))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ImportPage />
    </QueryClientProvider>,
  )
  submit()

  expect((await screen.findByRole('alert')).textContent).toContain('서버에서 결과를 받지 못했습니다')
  expect(memoInput().value).toBe(MEMO)
})

test('답을 보내지 못하면 이전 결과를 남기고 고른 답으로 다시 시도한다', async () => {
  await showResult()
  server.use(http.post(PREVIEW, () => HttpResponse.json({ code: 'INTERNAL_ERROR' }, { status: 500 }), { once: true }))

  fireEvent.click(screen.getByRole('button', { name: '세트별 횟수' }))
  await screen.findByRole('alert')
  expect(screen.getByText('540kg')).toBeDefined()

  fireEvent.click(screen.getByRole('button', { name: '다시 시도' }))
  await screen.findByText(/풀업 7회, 6회, 5회/)
  expect(screen.queryByRole('alert')).toBeNull()
})

test('너무 긴 메모는 나눠서 붙여넣으라고 알린다', async () => {
  server.use(http.post(PREVIEW, () => HttpResponse.json({ code: 'TOO_MANY_SETS' }, { status: 422 })))
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ImportPage />
    </QueryClientProvider>,
  )
  submit()

  expect((await screen.findByRole('alert')).textContent).toContain('기간을 나눠서 붙여넣어 주세요')
})
