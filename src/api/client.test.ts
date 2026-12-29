import { http, HttpResponse } from 'msw'
import { expect, test } from 'vitest'
import { server } from '../test/server.ts'
import { apiFetch } from './client.ts'

const URL = '/api/v1/sample'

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
