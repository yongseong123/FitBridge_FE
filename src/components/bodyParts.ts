import type { BodyPartTotal } from '../api/generated/model/index.ts'

export type BodyPart = NonNullable<BodyPartTotal['bodyPart']>

export const BODY_PARTS: Record<BodyPart, string> = {
  CHEST: '가슴',
  BACK: '등',
  LEGS: '하체',
  SHOULDERS: '어깨',
  ARMS: '팔',
  CORE: '코어',
  CARDIO: '유산소',
}

/** 규칙에는 값이 글로 저장된다. 모르는 값이면 숨기지 않고 그대로 보여준다. */
export function bodyPartLabel(value: string): string {
  return BODY_PARTS[value as BodyPart] ?? value
}
