import { expect, test } from 'vitest'
import { plateRow } from './plates.ts'

test('값이 두 배면 원판의 넓이도 두 배다', () => {
  const [small, large] = plateRow([1000, 2000])

  expect(large.diameter ** 2 / small.diameter ** 2).toBeCloseTo(2)
})

test('일주일 내내 운동해도 원판과 숫자가 한 줄에 들어간다', () => {
  const row = plateRow([100, 9000, 9000, 8800, 9000, 50, 9000])

  expect(row.reduce((sum, { column }) => sum + column, 0)).toBeLessThanOrEqual(100)
})

test('볼륨이 모두 0이면 원판을 그리지 않는다', () => {
  expect(plateRow([0, 0]).map(({ diameter }) => diameter)).toEqual([0, 0])
})
