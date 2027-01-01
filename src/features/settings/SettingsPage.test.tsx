import { fireEvent, screen, waitFor } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { beforeEach, expect, test } from 'vitest'
import type { Rule, RuleRequest, RuleUpdateRequest } from '../../api/generated/model/index.ts'
import { renderApp, signIn } from '../../test/render.tsx'
import { server } from '../../test/server.ts'

const updatedAt = '2026-12-30T03:00:00Z'
let rules: Rule[]

beforeEach(() => {
  signIn()
  rules = [
    { id: 1, ruleType: 'NUMBER_ORDER', scopeKey: 'N N N', choice: 'WEIGHT_REPS_SETS', version: 1, updatedAt },
    { id: 2, ruleType: 'EXERCISE_ALIAS', scopeKey: '벤치', choice: '벤치프레스', version: 4, updatedAt },
  ]
  server.use(
    http.get('*/api/v1/me', () => HttpResponse.json({ displayName: '테스트' })),
    http.get('*/api/v1/rules', () => HttpResponse.json({ rules })),
    http.delete('*/api/v1/rules/:id', ({ params }) => {
      rules = rules.filter((rule) => rule.id !== Number(params.id))
      return new HttpResponse(null, { status: 204 })
    }),
  )
})

test('저장한 규칙을 예시로 보여주고 지운다', async () => {
  renderApp('/settings')

  expect(await screen.findByText('60 10 3')).toBeDefined()
  expect(screen.getByText('중량, 횟수, 세트')).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: '60 10 3 규칙 지우기' }))

  expect(await screen.findByText(/저장한 규칙이 없습니다/)).toBeDefined()
})

test('새로 지원한 표기와 처음 보는 이름의 규칙도 알아볼 수 있게 보여준다', async () => {
  rules = [
    { id: 3, ruleType: 'NUMBER_ORDER', scopeKey: 'W~W R', choice: 'EACH_WEIGHT', version: 0, updatedAt },
    { id: 4, ruleType: 'NUMBER_ORDER', scopeKey: 'N×N(,N)+', choice: 'WEIGHT_THEN_REPS', version: 0, updatedAt },
    { id: 5, ruleType: 'NEW_EXERCISE', scopeKey: '막판스퍼트', choice: 'PREVIOUS', version: 0, updatedAt },
  ]
  renderApp('/settings')

  const items = (await screen.findAllByRole('button', { name: /규칙 지우기$/ })).map((button) => button.closest('li')?.textContent)
  expect(items).toEqual([
    expect.stringContaining('60→70→80kg 10회중량마다 한 세트'),
    expect.stringContaining('60×10, 8, 6맨 앞은 중량, 나머지는 세트별 횟수'),
    expect.stringContaining('막판스퍼트앞 종목의 세트'),
  ])
})

test('별칭을 추가하고, 이미 있으면 알린다', async () => {
  server.use(
    http.post('*/api/v1/rules', async ({ request }) => {
      const body = (await request.json()) as RuleRequest
      if (rules.some((rule) => rule.scopeKey === body.scopeKey)) {
        return HttpResponse.json({ code: 'RULE_ALREADY_EXISTS' }, { status: 409 })
      }
      rules = [...rules, { ...body, id: 3, version: 1, updatedAt }]
      return HttpResponse.json(rules.at(-1), { status: 201 })
    }),
  )
  renderApp('/settings')
  const add = (name: string, standardName: string) => {
    fireEvent.change(screen.getByLabelText('메모에 적는 이름'), { target: { value: name } })
    fireEvent.change(screen.getByLabelText('표준 이름'), { target: { value: standardName } })
    fireEvent.click(screen.getByRole('button', { name: '별칭 추가' }))
  }
  await screen.findByLabelText('메모에 적는 이름')

  add('벤치', '벤치프레스')
  expect((await screen.findByRole('alert')).textContent).toContain('이미 별칭이 있는 이름입니다')

  add('데드', '데드리프트')
  expect(await screen.findByText('데드리프트')).toBeDefined()
  expect(screen.queryByRole('alert')).toBeNull()
})

test('별칭을 고칠 때 불러온 버전을 함께 보낸다', async () => {
  const updates: RuleUpdateRequest[] = []
  server.use(
    http.put('*/api/v1/rules/2', async ({ request }) => {
      const body = (await request.json()) as RuleUpdateRequest
      updates.push(body)
      rules = rules.map((rule) => (rule.id === 2 ? { ...rule, choice: body.choice, version: 5 } : rule))
      return HttpResponse.json(rules[1])
    }),
  )
  renderApp('/settings')

  fireEvent.click(await screen.findByRole('button', { name: '벤치 별칭 고치기' }))
  fireEvent.change(screen.getByLabelText('벤치의 표준 이름'), { target: { value: '바벨 벤치프레스' } })
  fireEvent.click(screen.getByRole('button', { name: '저장' }))

  expect(await screen.findByText('바벨 벤치프레스')).toBeDefined()
  expect(updates).toEqual([{ choice: '바벨 벤치프레스', version: 4 }])
})

test('종목의 부위를 표기 규칙과 따로 보여주고, 바꾸거나 지운다', async () => {
  rules = [{ id: 9, ruleType: 'EXERCISE_BODY_PART', scopeKey: '특수기구', choice: 'CHEST', version: 2, updatedAt }]
  const updates: RuleUpdateRequest[] = []
  server.use(
    http.put('*/api/v1/rules/9', async ({ request }) => {
      const body = (await request.json()) as RuleUpdateRequest
      updates.push(body)
      rules = [{ ...rules[0], choice: body.choice, version: 3 }]
      return HttpResponse.json(rules[0])
    }),
  )
  renderApp('/settings')

  const part = await screen.findByLabelText<HTMLSelectElement>('특수기구의 부위')
  expect(part.value).toBe('CHEST')
  expect(screen.getByText(/저장한 규칙이 없습니다/)).toBeDefined()
  fireEvent.change(part, { target: { value: 'BACK' } })
  await waitFor(() => expect(screen.getByLabelText<HTMLSelectElement>('특수기구의 부위').value).toBe('BACK'))
  expect(updates).toEqual([{ choice: 'BACK', version: 2 }])

  await waitFor(() => expect(screen.getByRole<HTMLButtonElement>('button', { name: '특수기구의 부위 지우기' }).disabled).toBe(false))
  fireEvent.click(screen.getByRole('button', { name: '특수기구의 부위 지우기' }))
  expect(await screen.findByText(/정한 부위가 없습니다/)).toBeDefined()
})

test('계정 삭제는 되돌릴 수 없다고 알리고 확인한 뒤에만 보낸다', async () => {
  let deleted = false
  server.use(
    http.delete('*/api/v1/me', () => {
      deleted = true
      return new HttpResponse(null, { status: 204 })
    }),
  )
  renderApp('/settings')

  expect(await screen.findByText(/장애에 대비한 백업에는 남아 있다가, 30일이 지난 백업부터/)).toBeDefined()
  fireEvent.click(screen.getByRole('button', { name: '계정 삭제하기' }))
  expect(screen.getByText(/되돌릴 수 없습니다/)).toBeDefined()
  expect(deleted).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: '모두 지우고 계정 삭제하기' }))

  await waitFor(() => expect(deleted).toBe(true))
  expect(await screen.findByRole('heading', { level: 1, name: /붙여넣기만 하세요/ })).toBeDefined()
  expect(await screen.findByRole('link', { name: 'Google로 로그인' })).toBeDefined()
})
