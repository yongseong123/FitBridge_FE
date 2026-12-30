import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { server } from '../test/server.ts'
import { apiFetch } from './client.ts'
import { endSession, getSession, refreshSession } from './session.ts'

const URL = '/api/v1/sample'
const REFRESH = '*/api/v1/auth/refresh'

/** 부를 때마다 token-1, token-2를 주는 로그인 상태 */
function signedIn() {
  let count = 0
  server.use(
    http.post(REFRESH, () => {
      count += 1
      return HttpResponse.json({ accessToken: `token-${count}`, expiresInSeconds: 900 })
    }),
  )
  return () => count
}

test('성공하면 응답 본문을 돌려준다', async () => {
  server.use(http.get(`*${URL}`, () => HttpResponse.json({ name: '벤치프레스' })))

  await expect(apiFetch(URL)).resolves.toEqual({ name: '벤치프레스' })
})

test('본문이 없는 204 응답도 처리한다', async () => {
  server.use(http.delete(`*${URL}`, () => new HttpResponse(null, { status: 204 })))

  await expect(apiFetch(URL, { method: 'DELETE' })).resolves.toBeUndefined()
})

test('실패하면 상태와 오류 코드를 알려준다', async () => {
  server.use(http.get(`*${URL}`, () => HttpResponse.json({ code: 'VALIDATION_FAILED' }, { status: 400 })))

  await expect(apiFetch(URL)).rejects.toMatchObject({ status: 400, code: 'VALIDATION_FAILED' })
})

test('JSON이 아닌 오류 응답이면 오류 코드 없이 상태만 알려준다', async () => {
  server.use(http.get(`*${URL}`, () => new HttpResponse('Bad Gateway', { status: 502 })))

  await expect(apiFetch(URL)).rejects.toMatchObject({ status: 502, code: null })
})

test('로그인했으면 토큰을 붙이고, 동시에 보내도 토큰은 한 번만 받는다', async () => {
  const refreshed = signedIn()
  server.use(http.get(`*${URL}`, ({ request }) => HttpResponse.json(request.headers.get('Authorization'))))

  await expect(Promise.all([apiFetch(URL), apiFetch(URL)])).resolves.toEqual(['Bearer token-1', 'Bearer token-1'])
  expect(refreshed()).toBe(1)
})

test('토큰이 만료됐으면 한 번 새로 받아 다시 보낸다', async () => {
  signedIn()
  server.use(
    http.get(`*${URL}`, ({ request }) =>
      request.headers.get('Authorization') === 'Bearer token-2'
        ? HttpResponse.json('성공')
        : HttpResponse.json({ code: 'UNAUTHENTICATED' }, { status: 401 }),
    ),
  )

  await expect(apiFetch(URL)).resolves.toBe('성공')
})

test('로그인이 풀렸으면 로그아웃 상태로 바꾸고 토큰 없이 다시 보낸다', async () => {
  signedIn()
  await refreshSession()
  server.use(
    http.post(REFRESH, () => HttpResponse.json({ code: 'UNAUTHENTICATED' }, { status: 401 })),
    http.get(`*${URL}`, ({ request }) =>
      request.headers.has('Authorization')
        ? HttpResponse.json({ code: 'UNAUTHENTICATED' }, { status: 401 })
        : HttpResponse.json('로그인 없이 성공'),
    ),
  )

  await expect(apiFetch(URL)).resolves.toBe('로그인 없이 성공')
  expect(getSession().status).toBe('signedOut')
})

test('서버에 닿지 못했으면 로그아웃으로 단정하지 않고 다음 요청에서 다시 확인한다', async () => {
  server.use(http.post(REFRESH, () => new HttpResponse(null, { status: 502 }), { once: true }))
  await refreshSession()
  expect(getSession().status).toBe('unavailable')

  signedIn()
  server.use(http.get(`*${URL}`, ({ request }) => HttpResponse.json(request.headers.get('Authorization'))))
  await expect(apiFetch(URL)).resolves.toBe('Bearer token-1')
})

test('로그아웃한 뒤에 도착한 토큰은 쓰지 않는다', async () => {
  signedIn()
  const refreshing = refreshSession()
  endSession()
  await refreshing

  expect(getSession().status).toBe('signedOut')
})
