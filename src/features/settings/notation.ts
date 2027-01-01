import type { Rule } from '../../api/generated/model/index.ts'

/** 백엔드가 규칙으로 저장하는 표기의 형태를 예시로 바꾼 것. N은 숫자, W는 단위가 있는 중량이다. */
const NOTATION_EXAMPLE: Record<string, string> = {
  'N(/N)+': '7/6/5',
  'N(,N)+': '10, 8, 6',
  'N(-N)+': '10-8-6',
  'N/N/N': '60/10/3',
  'N N N( N)+': '60 10 10 8',
  'N/N N/N': '40/50 12/10',
  'N/N/N N/N/N': '40/50/60 12/10/8',
  'N+N': '8+2',
  'N+N(+N)+': '10+5+3',
  'N N N': '60 10 3',
  'N~N~N': '60~10~3',
  'W N N': '60kg 10 3',
  'W N~N': '60kg 10~3',
  'N×N×N': '60×10×3',
  'N×N×W': '5×5×100',
  'W N×N': '60kg 10×3',
  'N×N(,N)+': '60×10, 8, 6',
  'W~W R': '60→70→80kg 10회',
}

const CHOICE_LABEL: Record<string, string> = {
  REPS_PER_SET: '세트별 횟수',
  WEIGHT_PER_SET: '세트별 중량',
  WEIGHT_THEN_REPS: '맨 앞은 중량, 나머지는 세트별 횟수',
  WEIGHTS_REPS: '앞은 세트별 중량, 뒤는 세트별 횟수',
  REPS_WEIGHTS: '앞은 세트별 횟수, 뒤는 세트별 중량',
  PAIRS: '세트마다 중량과 횟수',
  ONE_SET: '이어서 한 한 세트',
  FIRST_ONLY: '앞의 횟수만',
  SETS_REPS_WEIGHT: '세트, 횟수, 중량',
  REPS_SETS_WEIGHT: '횟수, 세트, 중량',
  WEIGHT_REPS_SETS: '중량, 횟수, 세트',
  WEIGHT_SETS_REPS: '중량, 세트, 횟수',
  EACH_WEIGHT: '중량마다 한 세트',
  LAST_WEIGHT: '마지막 중량만',
  NEW: '새 종목',
  PREVIOUS: '앞 종목의 세트',
}

/** 처음 보는 이름의 규칙은 그 이름을 보여준다. 모르는 형태나 답이 와도 숨기지 않고 받은 값을 그대로 보여준다. */
export function describeRule({ scopeKey, choice }: Rule): { notation: string; reading: string } {
  return { notation: NOTATION_EXAMPLE[scopeKey] ?? scopeKey, reading: CHOICE_LABEL[choice] ?? choice }
}
