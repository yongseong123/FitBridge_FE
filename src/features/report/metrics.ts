/** 통계에서 고를 수 있는 값. 모두 백엔드가 계산한 합계다. */
export type Metric = 'volumeKg' | 'successfulSets' | 'successfulReps'

export const METRICS: { value: Metric; label: string; unit: string }[] = [
  { value: 'volumeKg', label: '볼륨', unit: 'kg' },
  { value: 'successfulSets', label: '세트', unit: '세트' },
  { value: 'successfulReps', label: '횟수', unit: '회' },
]

export function metricOf(metric: Metric) {
  return METRICS.find(({ value }) => value === metric) ?? METRICS[0]
}

const compact = new Intl.NumberFormat('ko-KR', { notation: 'compact', maximumFractionDigits: 1 })

/** 그래프의 좁은 자리에 적는 숫자. 만부터 줄여 적고, 정확한 값은 따로 보여준다. 예: 2.5만 */
export function shortNumber(value: number): string {
  return value >= 10_000 ? compact.format(value) : Math.round(value).toLocaleString('ko-KR')
}

/** 0부터 max까지를 덮는 딱 떨어지는 눈금 */
export function ticks(max: number): number[] {
  if (max <= 0) {
    return [0]
  }
  // 세트와 횟수는 1보다 잘게 나눌 수 없다.
  const power = 10 ** Math.max(Math.floor(Math.log10(max / 3)), 0)
  const step = [1, 2, 5, 10].map((times) => times * power).find((size) => max / size <= 4) ?? max
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step)
}
