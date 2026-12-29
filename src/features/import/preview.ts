import { ApiError } from '../../api/client.ts'
import type { ParsedLineVerdict, SetItem } from '../../api/generated/model/index.ts'

export const VERDICT_LABEL: Record<ParsedLineVerdict, string> = {
  READY: '읽은 줄',
  REVIEW: '확인할 줄',
  UNPARSED: '해석하지 못한 줄',
  EXCLUDED: '제외한 줄',
}

export const VERDICT_COLOR: Record<ParsedLineVerdict, string> = {
  READY: 'bg-plate-blue',
  REVIEW: 'bg-plate-yellow',
  UNPARSED: 'bg-plate-red',
  EXCLUDED: 'bg-plate-gray',
}

/** 사용자의 기기 시간대로 오늘 날짜를 만든다. */
export function today(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'REQUEST_TOO_LARGE' || error.code === 'TOO_MANY_SETS') {
      return '한 번에 해석할 수 있는 양을 넘었습니다. 기간을 나눠서 붙여넣어 주세요.'
    }
    if (error.code === 'VALIDATION_FAILED') {
      return '메모를 해석할 수 없습니다. 비어 있거나 200,000자를 넘는지 확인해 주세요.'
    }
  }
  return '서버에서 결과를 받지 못했습니다. 잠시 후 다시 시도해 주세요.'
}

/** 세트 하나를 글로 적는다. 예: 60kg 10회 */
function describeSet(set: SetItem): string {
  const parts = [
    set.warmup ? '워밍업' : null,
    set.weight === null ? null : `${set.weight.value}${set.weight.unit.toLowerCase()}`,
    set.reps === null ? null : `${set.reps}회`,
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

/** 이어진 같은 세트를 묶어 적는다. 예: 60kg 10회 3세트, 60kg 8회 */
export function describeSets(sets: SetItem[]): string {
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
