import type { SavedSetItem } from '../api/generated/model/index.ts'

/** 세트 하나를 글로 적는다. 예: 60kg 10회 */
export function describeSet(set: SavedSetItem): string {
  const parts = [
    set.warmup ? '워밍업' : null,
    set.weight === null ? null : `${set.weight.value}${set.weight.unit.toLowerCase()}`,
    set.reps === null ? null : `${set.reps}회`,
    set.distanceMeters === null ? null : describeDistance(set.distanceMeters),
    set.durationSeconds === null ? null : describeDuration(set.durationSeconds),
    set.outcome === 'FAILURE' ? '실패' : set.outcome === 'UNKNOWN' ? '결과 모름' : null,
  ]
  return parts.filter((part) => part !== null).join(' ')
}

function describeDuration(seconds: number): string {
  const parts = [
    [Math.floor(seconds / 3600), '시간'],
    [Math.floor((seconds % 3600) / 60), '분'],
    [seconds % 60, '초'],
  ] as const
  return parts
    .filter(([value]) => value > 0)
    .map(([value, unit]) => `${value}${unit}`)
    .join(' ')
}

/** 적힌 미터 값을 1km부터 km로 줄여 적는다. 값은 바꾸지 않는다. */
function describeDistance(meters: number): string {
  return meters >= 1000 ? `${meters / 1000}km` : `${meters}m`
}

/** 이어진 같은 세트를 묶어 적는다. 예: 60kg 10회 3세트, 60kg 8회 */
export function describeSets(sets: SavedSetItem[]): string {
  const groups: { text: string; count: number }[] = []
  for (const set of sets) {
    const text = describeSet(set)
    const last = groups.at(-1)
    if (last?.text === text) {
      last.count += 1
    } else {
      groups.push({ text, count: 1 })
    }
  }
  return groups.map(({ text, count }) => (count === 1 ? text : `${text} ${count}세트`)).join(', ')
}

/** 표준 이름이 적은 이름과 다르면 함께 보여준다. 예: 벤치 (벤치프레스) */
export function exerciseLabel(name: string, standardName: string | null): string {
  return standardName === null || standardName === name ? name : `${name} (${standardName})`
}
