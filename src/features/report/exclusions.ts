import type { Exclusions, Totals } from '../../api/generated/model/index.ts'

export type Summary = {
  totals: Totals
  /** 저장한 기록의 통계에는 확인할 줄이 없다. */
  exclusions: Omit<Exclusions, 'unresolvedLines'> & Partial<Pick<Exclusions, 'unresolvedLines'>>
}

/** 합계에서 뺐거나, 모르면 합계를 오해할 수 있는 항목 */
export function exclusionNotes({ totals, exclusions }: Summary): string[] {
  const unresolvedLines = exclusions.unresolvedLines ?? 0
  return [
    totals.warmupSets > 0 && `워밍업 ${totals.warmupSets}세트가 합계에 들어 있습니다.`,
    exclusions.setsWithoutVolume > 0 && `중량이나 횟수가 없는 ${exclusions.setsWithoutVolume}세트는 볼륨에서 뺐습니다.`,
    exclusions.unknownOutcomeSets > 0 && `결과를 모르는 ${exclusions.unknownOutcomeSets}세트는 합계에서 뺐습니다.`,
    unresolvedLines > 0 && `확인하거나 고쳐야 할 ${unresolvedLines}줄은 합계에서 뺐습니다.`,
  ].filter((note) => note !== false)
}
