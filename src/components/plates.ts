/** 원판의 색. 가장 무거운 날과 견준 크기로 정한다. */
export type PlateTone = 'heavy' | 'middle' | 'light'

export function plateTone(value: number, max: number): PlateTone {
  const share = max > 0 ? value / max : 0
  return share >= 0.75 ? 'heavy' : share >= 0.45 ? 'middle' : 'light'
}

/** 값이 두 배면 원판의 넓이도 두 배가 되게, 가장 큰 값을 1로 본 지름을 구한다. */
export function plateDiameter(value: number, max: number): number {
  return max > 0 ? Math.sqrt(value / max) : 0
}

/** 원판 아래에 숫자를 적을 수 있는 가장 좁은 너비(%) */
const MIN_COLUMN = 14
/** 하루만 운동했을 때도 원판이 화면을 다 차지하지 않게 한다. */
const MAX_DIAMETER = 38

/** 한 줄에 세운 원판들의 지름(%). 합쳐서 한 줄을 넘으면 비율을 지킨 채 함께 줄인다. */
export function plateRow(values: number[]): { diameter: number; column: number }[] {
  const max = Math.max(...values, 0)
  const ratios = values.map((value) => plateDiameter(value, max))
  const layout = (largest: number) =>
    ratios.map((ratio) => ({ diameter: ratio * largest, column: Math.max(ratio * largest, MIN_COLUMN) }))
  let largest = MAX_DIAMETER
  while (largest > MIN_COLUMN && layout(largest).reduce((sum, { column }) => sum + column, 0) > 100) {
    largest -= 0.5
  }
  return layout(largest)
}
