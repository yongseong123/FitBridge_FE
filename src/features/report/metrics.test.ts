import { expect, test } from 'vitest'
import { shortNumber, ticks } from './metrics.ts'

test('만부터 줄여 적는다', () => {
  expect([0, 4467.5, 9999, 25_098.2, 126_475.5].map(shortNumber)).toEqual(['0', '4,468', '9,999', '2.5만', '12.6만'])
})

test('눈금은 0부터 가장 큰 값을 덮는 딱 떨어지는 숫자다', () => {
  expect(ticks(126_475.5)).toEqual([0, 50_000, 100_000, 150_000])
  expect(ticks(242)).toEqual([0, 100, 200, 300])
  expect(ticks(1)).toEqual([0, 1])
  expect(ticks(0)).toEqual([0])
})

test.each([1, 3, 7, 99, 1234.5, 999_999])('눈금은 많아야 다섯 개이고 %d를 덮는다', (max) => {
  const values = ticks(max)
  expect(values.length).toBeLessThanOrEqual(5)
  expect(values.at(-1)).toBeGreaterThanOrEqual(max)
})
