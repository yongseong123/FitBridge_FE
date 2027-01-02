import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, expect, test } from 'vitest'
import type {
  CommitRequest,
  PreviewRequest,
  PreviewResponse,
  SessionChange,
  SetItem,
} from '../../api/generated/model/index.ts'
import { renderApp, signIn } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

const PREVIEW = '*/api/v1/imports/preview'
const COMMIT = '*/api/v1/imports/commit'
const SLASH = 'SLASH_MEANING:N(/N)+'
const QUESTION = "'7/6/5'의 숫자는 무엇을 뜻하나요?"
const MEMO = '2025-12-23 등\n워밍업 랫풀다운 45 12회\n풀업 7/6/5\n풀업 1/2/3 못함\n휴식 90초'

const latPulldown: SetItem = {
  lineNumber: 2,
  outcome: 'SUCCESS',
  reps: 12,
  durationSeconds: null,
  distanceMeters: null,
  weight: { value: 45, unit: 'KG' },
  warmup: true,
  resolvedBy: 'DEFAULT',
}

const pullUps: SetItem[] = [7, 6, 5].map((reps) => ({
  lineNumber: 3,
  outcome: 'SUCCESS',
  reps,
  durationSeconds: null,
  distanceMeters: null,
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
          { number: 1, text: '2025-12-23 등', kind: 'DATE', verdict: 'READY', reason: null, questionKey: null, leftOut: [] },
          { number: 2, text: '워밍업 랫풀다운 45 12회', kind: 'SET', verdict: 'READY', reason: null, questionKey: null, leftOut: [] },
          answered
            ? { number: 3, text: '풀업 7/6/5', kind: 'SET', verdict: 'READY', reason: null, questionKey: null, leftOut: [] }
            : {
                number: 3,
                text: '풀업 7/6/5',
                kind: 'SET',
                verdict: 'REVIEW',
                reason: { code: 'SLASH_MEANING', message: '숫자가 세트별 횟수인지 확인해야 합니다.' },
                questionKey: SLASH, leftOut: [],
              },
          {
            number: 4,
            text: '풀업 1/2/3 못함',
            kind: 'SET',
            verdict: 'UNPARSED',
            reason: { code: 'UNKNOWN_NOTATION', message: '아직 지원하지 않는 표기입니다.' },
            questionKey: null, leftOut: [],
          },
          {
            number: 5,
            text: '휴식 90초',
            kind: 'REST',
            verdict: 'EXCLUDED',
            reason: { code: 'REST', message: '휴식 시간은 운동 기록에 넣지 않습니다.' },
            questionKey: null, leftOut: [],
          },
        ],
      },
    ],
    sessions: [
      {
        sessionKey: 'memo-1:1',
        date: '2025-12-23',
        sequence: 1,
        exercises: [
          { documentId: 'memo-1', name: '랫풀다운', standardName: null, bodyPart: 'BACK', titlePart: 'BACK', sets: [latPulldown] },
          ...(answered ? [{ documentId: 'memo-1', name: '풀업', standardName: null, bodyPart: 'BACK' as const, titlePart: 'BACK' as const, sets: pullUps }] : []),
        ],
      },
    ],
    questions: [
      {
        questionKey: SLASH,
        type: 'SLASH_MEANING',
        message: QUESTION,
        lines: [{ documentId: 'memo-1', number: 3 }],
        choices: [
          { value: 'REPS_PER_SET', label: '세트별 횟수' },
          { value: 'EXCLUDE', label: '기록하지 않음' },
        ],
        selected: answered ? 'REPS_PER_SET' : null,
        selectedByRule: false,
        rule: { ruleType: 'SLASH_MEANING', scopeKey: 'N(/N)+' },
      },
    ],
    weeks: [
      {
        start: '2025-12-22',
        end: '2025-12-28',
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
    changes: [],
    unassignedLineCount: 2,
  }
}

const requests: PreviewRequest[] = []

beforeEach(() => {
  requests.length = 0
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
  renderApp()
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
  expect(weeks.getByRole('heading', { name: '2025년 12월 22일 ~ 12월 28일' })).toBeDefined()
  expect(weeks.getByText('540')).toBeDefined()
  expect(weeks.getByText('워밍업 1세트가 합계에 들어 있습니다.')).toBeDefined()
  expect(weeks.getByText('확인하거나 고쳐야 할 2줄은 합계에서 뺐습니다.')).toBeDefined()
  expect(weeks.getByText('날짜를 알 수 없는 줄 2개는 어느 주에도 넣지 않았습니다.')).toBeDefined()
})

test('올해가 아닌 날짜는 몇 년으로 읽었는지 보여준다', async () => {
  await showResult()

  expect(lineItem('2025-12-23 등').getByText('2025년 12월 23일 (화)')).toBeDefined()
})

test('질문에 답하면 모든 답을 다시 보내 결과를 바꾸고, 답을 지우면 되돌린다', async () => {
  await showResult()
  const question = within(screen.getByRole('group', { name: QUESTION }))
  expect(question.getByText('이 답은 1줄에 적용됩니다.')).toBeDefined()
  expect(question.getByText('2025-12-23 등')).toBeDefined()

  fireEvent.click(question.getByRole('button', { name: '세트별 횟수' }))

  await screen.findByText(/풀업 7회, 6회, 5회/)
  expect(requests.at(-1)?.answers).toEqual([{ questionKey: SLASH, choice: 'REPS_PER_SET' }])
  expect(question.getByText(/세트별 횟수/)).toBeDefined()
  expect(screen.getByRole('heading', { name: '모두 확인했습니다' })).toBeDefined()

  // 다시 고르려고 열기만 했을 때는 결과가 바뀌지 않는다.
  fireEvent.click(question.getByRole('button', { name: '답 바꾸기' }))
  expect(requests).toHaveLength(2)
  expect(question.getByRole('button', { name: '세트별 횟수' }).getAttribute('aria-pressed')).toBe('true')

  fireEvent.click(question.getByRole('button', { name: '답 지우기' }))
  await waitFor(() => expect(screen.queryByText(/풀업 7회, 6회, 5회/)).toBeNull())
  expect(requests.at(-1)?.answers).toEqual([])
})

test('메모를 고치면 형태로 물은 답은 남기고, 특정 줄에만 적용한 답은 다시 묻는다고 알린다', async () => {
  const LINE = 'WEIGHT_UNIT:memo-1:2'
  server.use(
    http.post(PREVIEW, async ({ request }) => {
      const body = (await request.json()) as PreviewRequest
      requests.push(body)
      const selected = (key: string) => body.answers.find((answer) => answer.questionKey === key)?.choice ?? null
      const result = response(selected(SLASH) !== null)
      const [slash] = result.questions
      const lineOnly = {
        ...slash,
        questionKey: LINE,
        message: '이 줄만 묻는 질문',
        choices: [{ value: 'YES', label: '맞습니다' }],
        selected: selected(LINE),
        rule: null,
      }
      return HttpResponse.json({ ...result, questions: [slash, lineOnly] })
    }),
  )
  await showResult()
  fireEvent.click(screen.getByRole('button', { name: '세트별 횟수' }))
  await screen.findByText(/풀업 7회, 6회, 5회/)
  fireEvent.click(screen.getByRole('button', { name: '맞습니다' }))
  await screen.findByRole('heading', { name: '모두 확인했습니다' })

  fireEvent.click(screen.getByRole('button', { name: '메모 고치기' }))
  expect(memoInput().value).toBe(MEMO)
  fireEvent.change(memoInput(), { target: { value: `${MEMO}\n딥스 10회` } })
  expect(screen.getByText('메모를 고쳐서, 특정 줄에만 적용한 답 1개는 다시 물어봅니다.')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: '메모 해석하기' }))

  await screen.findByRole('heading', { name: '메모를 이렇게 읽었습니다' })
  expect(requests.at(-1)?.answers).toEqual([{ questionKey: SLASH, choice: 'REPS_PER_SET' }])
  expect(requests.at(-1)?.documents[0].content).toBe(`${MEMO}\n딥스 10회`)
})

test('해석하지 못한 줄을 고치려 하면 입력창에서 그 줄을 선택한다', async () => {
  await showResult()

  fireEvent.click(lineItem('풀업 1/2/3 못함').getByRole('button', { name: '이 줄 고치기' }))

  const input = memoInput()
  expect(input.value.slice(input.selectionStart, input.selectionEnd)).toBe('풀업 1/2/3 못함')
})

test('해석에 실패해도 붙여넣은 메모가 남아 있다', async () => {
  server.use(http.post(PREVIEW, () => new HttpResponse(null, { status: 502 })))
  renderApp()
  submit()

  expect((await screen.findByRole('alert')).textContent).toContain('서버에서 결과를 받지 못했습니다')
  expect(memoInput().value).toBe(MEMO)
})

test('고친 메모를 해석하지 못하면 앞 메모의 결과를 새 메모의 결과로 보여주지 않는다', async () => {
  await showResult()
  fireEvent.click(screen.getByRole('button', { name: '메모 고치기' }))
  expect(screen.getByRole('button', { name: '해석한 결과 보기' })).toBeDefined()
  server.use(http.post(PREVIEW, () => new HttpResponse(null, { status: 502 })))

  submit(`${MEMO}\n딥스 10회`)

  await screen.findByRole('alert')
  expect(screen.queryByRole('button', { name: '해석한 결과 보기' })).toBeNull()
})

test('답을 보내지 못하면 반영되지 않았다고 그 질문에 알리고 다시 시도한다', async () => {
  await showResult()
  server.use(http.post(PREVIEW, () => HttpResponse.json({ code: 'INTERNAL_ERROR' }, { status: 500 }), { once: true }))
  const question = within(screen.getByRole('group', { name: QUESTION }))

  fireEvent.click(question.getByRole('button', { name: '세트별 횟수' }))
  expect((await question.findByRole('alert')).textContent).toContain('아직 반영하지 못했습니다')
  expect(screen.getByRole('heading', { name: '확인할 것이 1개 있습니다' })).toBeDefined()
  expect(screen.getByText('540')).toBeDefined()

  fireEvent.click(question.getByRole('button', { name: '다시 시도' }))
  await screen.findByText(/풀업 7회, 6회, 5회/)
  expect(screen.queryByRole('alert')).toBeNull()
})

test('너무 긴 메모는 나눠서 붙여넣으라고 알린다', async () => {
  server.use(http.post(PREVIEW, () => HttpResponse.json({ code: 'TOO_MANY_SETS' }, { status: 422 })))
  renderApp()
  submit()

  expect((await screen.findByRole('alert')).textContent).toContain('기간을 나눠서 붙여넣어 주세요')
})

test('메모 파일을 여러 개 넣어 함께 해석한다', async () => {
  renderApp()
  // '스쿼트'를 EUC-KR로 저장한 파일
  const eucKr = new Uint8Array([0xbd, 0xba, 0xc4, 0xf5, 0xc6, 0xae])
  // '풀업'을 윈도우 메모장의 UTF-16으로 저장한 파일
  const utf16 = new Uint8Array([0xff, 0xfe, 0x80, 0xd4, 0xc5, 0xc5])
  fireEvent.change(screen.getByLabelText('TXT·MD 파일 넣기'), {
    target: { files: [new File(['벤치프레스 60kg 10회'], '가슴.txt'), new File([eucKr], '하체.md'), new File([utf16], '등.txt'), new File(['x'], '사진.png')] },
  })

  expect((await screen.findByRole('alert')).textContent).toContain('TXT와 MD 파일만')
  fireEvent.click(await screen.findByRole('button', { name: '하체.md' }))
  expect(memoInput().value).toBe('스쿼트')
  fireEvent.click(screen.getByRole('button', { name: '메모 해석하기' }))

  await screen.findByRole('heading', { name: '메모를 이렇게 읽었습니다' })
  expect(requests.at(-1)?.documents.map((document) => document.content)).toEqual([
    '벤치프레스 60kg 10회',
    '스쿼트',
    '풀업',
  ])
})

/** 저장 버튼을 누르고, 읽지 못한 줄이 빠진다는 안내를 확인한다. */
async function save() {
  fireEvent.click(await screen.findByRole('button', { name: '기록 1개 저장하기' }))
  fireEvent.click(await screen.findByRole('button', { name: '이 줄들을 빼고 기록 1개 저장하기' }))
}

/** 로그인한 상태로, 모든 질문에 답한 결과와 저장된 기록의 비교를 돌려준다. */
function compared(change: Partial<SessionChange>) {
  signIn()
  const result = response(true)
  server.use(
    http.get('*/api/v1/rules', () => HttpResponse.json({ rules: [] })),
    http.post(PREVIEW, () =>
      HttpResponse.json({
        ...result,
        changes: [
          {
            sessionKey: 'memo-1:1',
            status: 'NEW',
            matchedSessionId: null,
            existingSessionIds: [],
            candidates: [],
            deletedBefore: false,
            ...change,
          },
        ],
      }),
    ),
  )
}

/** 저장 요청을 모으고 성공으로 답한다. */
function acceptCommit() {
  const commits: CommitRequest[] = []
  server.use(
    http.post(COMMIT, async ({ request }) => {
      const body = (await request.json()) as CommitRequest
      commits.push(body)
      return HttpResponse.json(
        {
          importId: 1,
          requestId: body.requestId,
          status: 'COMPLETED',
          createdAt: '2026-12-30T03:00:00Z',
          changes: body.decisions.map(({ sessionKey }) => ({ sessionKey, changeType: 'CREATED', sessionId: 10 })),
        },
        { status: 201 },
      )
    }),
  )
  return commits
}

test('로그인하지 않으면 저장하는 대신 로그인하는 방법을 보여준다', async () => {
  await showResult()

  const save = within(screen.getByRole('region', { name: '기록 저장' }))
  expect(save.getByRole('link', { name: /Google로 로그인/ }).getAttribute('target')).toBe('_blank')
})

test('다른 탭에서 로그아웃하면 저장했다는 안내를 지운다', async () => {
  compared({})
  acceptCommit()
  await showResult()
  await save()
  expect(await screen.findByText('기록 1개를 저장했습니다.')).toBeDefined()

  const otherTab = new BroadcastChannel('fitbridge')
  otherTab.postMessage('signed-out')

  const section = within(screen.getByRole('region', { name: '기록 저장' }))
  expect(await section.findByRole('link', { name: /Google로 로그인/ })).toBeDefined()
  expect(screen.queryByText('기록 1개를 저장했습니다.')).toBeNull()
  otherTab.close()
})

test('새 기록을 저장할 때 화면에 보인 답과 그날의 기록 번호를 함께 보낸다', async () => {
  compared({})
  const commits = acceptCommit()
  await showResult()

  compared({ status: 'SAME', matchedSessionId: 10, existingSessionIds: [10] })
  await save()

  expect(await screen.findByText('기록 1개를 저장했습니다.')).toBeDefined()
  expect(commits).toHaveLength(1)
  // 직접 답하지 않고 규칙이 고른 답도 보내야 서버가 저장을 거절하지 않는다.
  expect(commits[0].answers).toEqual([{ questionKey: SLASH, choice: 'REPS_PER_SET' }])
  expect(commits[0].decisions).toEqual([
    {
      sessionKey: 'memo-1:1',
      action: 'CREATE',
      targetSessionId: null,
      expectedVersion: null,
      expectedSessionIds: [],
    },
  ])
  // 저장한 뒤에는 다시 비교해서 같은 기록을 또 저장하지 않게 한다.
  expect(await screen.findByText('이미 저장된 기록 1개')).toBeDefined()
  expect(screen.queryByRole('button', { name: /저장하기/ })).toBeNull()
})

test('저장 응답을 받지 못하면 같은 번호로 다시 보내 두 번 저장되지 않게 한다', async () => {
  compared({})
  await showResult()
  const ids: string[] = []
  server.use(
    http.post(COMMIT, async ({ request }) => {
      ids.push(((await request.json()) as CommitRequest).requestId)
      return new HttpResponse(null, { status: 502 })
    }),
  )

  await save()
  expect((await screen.findByRole('alert')).textContent).toContain('저장했는지 확인하지 못했습니다')
  fireEvent.click(await screen.findByRole('button', { name: '이 줄들을 빼고 기록 1개 저장하기' }))

  await waitFor(() => expect(ids).toHaveLength(2))
  expect(ids[0]).toBe(ids[1])
})

test('고치려던 기록이 지워졌으면 알리고 다시 비교한다', async () => {
  const candidate = { sessionId: 7, version: 3, sequence: 1, edited: false }
  compared({
    status: 'CHANGED',
    matchedSessionId: 7,
    existingSessionIds: [7],
    candidates: [
      {
        ...candidate,
        differences: [{ exercise: '풀업', type: 'SET_ADDED', position: 1, before: null, after: '7회' }],
      },
    ],
  })
  await showResult()
  fireEvent.click(await screen.findByRole('radio', { name: '저장한 기록 고치기' }))
  compared({})
  server.use(http.post(COMMIT, () => HttpResponse.json({ code: 'NOT_FOUND' }, { status: 404 })))

  await save()

  expect((await screen.findByRole('alert')).textContent).toContain('저장된 기록이 바뀌어 저장하지 않았습니다')
  expect(await screen.findByText('새 기록 1개')).toBeDefined()
})

test('저장한 뒤 다시 비교하지 못하면 저장 버튼 옆에서 알리고 다시 받는다', async () => {
  compared({})
  acceptCommit()
  await showResult()
  server.use(http.post(PREVIEW, () => new HttpResponse(null, { status: 502 }), { once: true }))

  await save()

  const section = within(screen.getByRole('region', { name: '기록 저장' }))
  const retry = await section.findByRole('button', { name: '결과 다시 받기' })
  compared({ status: 'SAME', matchedSessionId: 10, existingSessionIds: [10] })
  fireEvent.click(retry)
  expect(await section.findByText('이미 저장된 기록 1개')).toBeDefined()
})

test('저장한 기록과 다르면 차이를 보여주고, 직접 고른 뒤에만 고친다', async () => {
  compared({
    status: 'CHANGED',
    matchedSessionId: 7,
    existingSessionIds: [7],
    candidates: [
      {
        sessionId: 7,
        version: 3,
        sequence: 1,
        edited: false,
        differences: [
          { exercise: '랫풀다운', type: 'SET_CHANGED', position: 1, before: '40kg 12회', after: '45kg 12회' },
          { exercise: '딥스', type: 'EXERCISE_MISSING', position: 2, before: '10회', after: null },
        ],
      },
    ],
  })
  const commits = acceptCommit()
  await showResult()

  const choices = within(await screen.findByRole('group', { name: '2025년 12월 23일 (화) 저장 방법' }))
  expect(choices.getByText('40kg 12회')).toBeDefined()
  expect(choices.getByText(/지우지 않고 남깁니다/)).toBeDefined()
  expect(screen.getByRole<HTMLButtonElement>('button', { name: '저장할 기록을 골라 주세요' }).disabled).toBe(true)

  fireEvent.click(choices.getByRole('radio', { name: '저장한 기록 고치기' }))
  await save()

  await waitFor(() => expect(commits).toHaveLength(1))
  expect(commits[0].decisions).toEqual([
    {
      sessionKey: 'memo-1:1',
      action: 'UPDATE',
      targetSessionId: 7,
      expectedVersion: 3,
      expectedSessionIds: null,
    },
  ])
})

test('직접 고친 기록이면 고른 뒤에 메모의 내용으로 바뀐다고 알린다', async () => {
  compared({
    status: 'CHANGED',
    matchedSessionId: 7,
    existingSessionIds: [7],
    candidates: [
      {
        sessionId: 7,
        version: 3,
        sequence: 1,
        edited: true,
        differences: [{ exercise: '랫풀다운', type: 'SET_CHANGED', position: 1, before: '50kg 12회', after: '45kg 12회' }],
      },
    ],
  })
  await showResult()

  expect(await screen.findByText(/직접 고친 기록입니다/)).toBeDefined()
  expect(screen.getByRole<HTMLInputElement>('radio', { name: '저장하지 않기' }).checked).toBe(true)
})

test('같은 날 다른 기록이 있어도 전에 지운 기록일 수 있다고 알린다', async () => {
  compared({
    status: 'CONFLICT',
    existingSessionIds: [7],
    candidates: [{ sessionId: 7, version: 3, sequence: 1, edited: false, differences: [] }],
    deletedBefore: true,
  })
  await showResult()

  expect(await screen.findByText(/전에 이 날짜의 기록을 지웠습니다/)).toBeDefined()
  expect(screen.getByRole<HTMLInputElement>('radio', { name: '저장하지 않기' }).checked).toBe(true)
})

test('전에 지운 날짜의 기록은 알리고, 직접 고른 뒤에만 다시 저장한다', async () => {
  compared({ deletedBefore: true })
  const commits = acceptCommit()
  await showResult()

  expect(await screen.findByText(/전에 이 날짜의 기록을 지웠습니다/)).toBeDefined()
  const choice = screen.getByRole<HTMLInputElement>('checkbox', { name: /2025년 12월 23일/ })
  expect(choice.checked).toBe(false)
  expect(screen.getByRole<HTMLButtonElement>('button', { name: '저장할 기록을 골라 주세요' }).disabled).toBe(true)

  fireEvent.click(choice)
  await save()
  await waitFor(() => expect(commits).toHaveLength(1))
  expect(commits[0].decisions[0].action).toBe('CREATE')
})

test('저장된 기록에 메모에 없는 종목만 더 있으면 고칠 것이 없다고 본다', async () => {
  compared({
    status: 'CHANGED',
    matchedSessionId: 7,
    existingSessionIds: [7],
    candidates: [
      {
        sessionId: 7,
        version: 3,
        sequence: 1,
        edited: false,
        differences: [{ exercise: '딥스', type: 'EXERCISE_MISSING', position: 2, before: '10회', after: null }],
      },
    ],
  })
  await showResult()

  expect(await screen.findByText('이미 저장된 기록 1개')).toBeDefined()
  expect(screen.queryByRole('radio')).toBeNull()
})

test('답하지 않은 질문이 있는 날짜는 저장할 수 없다고 알린다', async () => {
  compared({})
  server.use(
    http.post(PREVIEW, () =>
      HttpResponse.json({
        ...response(false),
        changes: [
          { sessionKey: 'memo-1:1', status: 'NEW', matchedSessionId: null, existingSessionIds: [], candidates: [], deletedBefore: false },
        ],
      }),
    ),
  )
  await showResult()

  expect(await screen.findByText('답하지 않은 질문이 있어 아직 저장할 수 없는 기록 1개')).toBeDefined()
  expect(screen.queryByRole('button', { name: /저장하기/ })).toBeNull()
})

test('형태로 물은 답을 규칙으로 저장한다', async () => {
  compared({})
  const rules: unknown[] = []
  server.use(
    http.get('*/api/v1/rules', () => HttpResponse.json({ rules })),
    http.post('*/api/v1/rules', async ({ request }) => {
      const rule = { id: 1, version: 1, updatedAt: '2026-12-30T03:00:00Z', ...((await request.json()) as object) }
      rules.push(rule)
      return HttpResponse.json(rule, { status: 201 })
    }),
  )
  await showResult()
  // 서버가 이미 고른 답과 화면에서 고른 답을 맞춘다.
  const question = within(screen.getByRole('group', { name: QUESTION }))
  fireEvent.click(question.getByRole('button', { name: '답 바꾸기' }))
  fireEvent.click(question.getByRole('button', { name: '세트별 횟수' }))

  fireEvent.click(await question.findByRole('button', { name: '다음 메모에도 이 답 적용하기' }))

  expect(await question.findByText('다음 메모부터 이 답을 자동으로 적용합니다.')).toBeDefined()
  expect(rules).toMatchObject([{ ruleType: 'SLASH_MEANING', scopeKey: 'N(/N)+', choice: 'REPS_PER_SET' }])
})

test('읽지 못한 줄이 있으면 저장하기 전에 알리고, 고른 날짜에 없으면 바로 저장한다', async () => {
  compared({})
  const commits = acceptCommit()
  await showResult()

  fireEvent.click(await screen.findByRole('button', { name: '기록 1개 저장하기' }))

  expect(screen.getByText(/읽지 못했거나 답하지 않은 줄 1개는 저장되지 않습니다/)).toBeDefined()
  expect(commits).toHaveLength(0)
  // 고른 것을 바꾸면 처음부터 다시 확인한다.
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(screen.getByRole('checkbox'))
  expect(screen.queryByText(/저장되지 않습니다/)).toBeNull()
  await save()
  expect(await screen.findByText('기록 1개를 저장했습니다.')).toBeDefined()
  expect(commits).toHaveLength(1)
})

test('기록하지 않은 말과 거리를 보여주고, 제외한 줄도 고칠 수 있다', async () => {
  const result = response(true)
  result.documents[0].lines[1].leftOut = ['RPE 8', '(힘들었음)']
  result.sessions[0].exercises[0].sets = [{ ...latPulldown, reps: null, weight: null, warmup: false, distanceMeters: 5500, durationSeconds: 1800 }]
  server.use(http.post(PREVIEW, () => HttpResponse.json(result)))
  await showResult()

  expect(screen.getByText('저장하지 않는 말: RPE 8, (힘들었음)')).toBeDefined()
  expect(screen.getByText('랫풀다운 5.5km 30분')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: '기록이면 고치기' }))
  await waitFor(() => expect(memoInput().value.slice(memoInput().selectionStart, memoInput().selectionEnd)).toBe('휴식 90초'))
})

test('부위를 모르는 종목은 제목의 부위를 먼저 보여주고, 정하면 규칙으로 저장한다', async () => {
  compared({})
  const result = response(true)
  result.sessions[0].exercises[0].bodyPart = null
  const rules: unknown[] = []
  server.use(
    http.post(PREVIEW, () => HttpResponse.json(result)),
    http.get('*/api/v1/rules', () => HttpResponse.json({ rules })),
    http.post('*/api/v1/rules', async ({ request }) => {
      const rule = { id: 1, version: 0, updatedAt: '2026-12-30T03:00:00Z', ...((await request.json()) as object) }
      rules.push(rule)
      return HttpResponse.json(rule, { status: 201 })
    }),
  )
  await showResult()

  const section = within(await screen.findByRole('region', { name: '부위를 모르는 종목 1개' }))
  expect((await section.findByRole<HTMLSelectElement>('combobox')).value).toBe('BACK')
  fireEvent.click(section.getByRole('button', { name: '랫풀다운의 부위 정하기' }))

  expect(await section.findByText('통계에서 등에 모읍니다.')).toBeDefined()
  expect(rules).toMatchObject([{ ruleType: 'EXERCISE_BODY_PART', scopeKey: '랫풀다운', choice: 'BACK' }])
})
