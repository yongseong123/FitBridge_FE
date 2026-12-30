import type { Rule } from '../../api/generated/model/index.ts'

/** 백엔드가 규칙으로 저장하는 표기의 형태를 예시로 바꾼 것. N은 숫자, W는 단위가 있는 중량이다. */
const NOTATION_EXAMPLE: Record<string, string> = {
  'N(/N)+': '7/6/5',
  'N N N': '60 10 3',
  'N~N~N': '60~10~3',
  'W N N': '60kg 10 3',
  'W N~N': '60kg 10~3',
  'N×N×N': '60×10×3',
  'W N×N': '60kg 10×3',
}

const CHOICE_LABEL: Record<string, string> = {
  REPS_PER_SET: '세트별 횟수',
  WEIGHT_PER_SET: '세트별 중량',
  WEIGHT_REPS_SETS: '중량, 횟수, 세트',
  WEIGHT_SETS_REPS: '중량, 세트, 횟수',
}

/** 모르는 형태나 답이 오면 숨기지 않고 받은 값을 그대로 보여준다. */
export function describeRule({ scopeKey, choice }: Rule): { notation: string; reading: string } {
  return { notation: NOTATION_EXAMPLE[scopeKey] ?? scopeKey, reading: CHOICE_LABEL[choice] ?? choice }
}
