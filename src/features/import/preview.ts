import { ApiError } from '../../api/client.ts'
import type { LineRef, ParsedLineVerdict, QuestionItem } from '../../api/generated/model/index.ts'

export const VERDICT_LABEL: Record<ParsedLineVerdict, string> = {
  READY: '읽은 줄',
  REVIEW: '확인할 줄',
  UNPARSED: '해석하지 못한 줄',
  EXCLUDED: '제외한 줄',
}

export const VERDICT_COLOR: Record<ParsedLineVerdict, string> = {
  READY: 'bg-marker-blue',
  REVIEW: 'bg-marker-yellow',
  UNPARSED: 'bg-marker-pink',
  EXCLUDED: 'bg-field',
}

/** 원문의 줄에서 질문으로 옮길 때 쓰는 이름 */
export function questionId(questionKey: string): string {
  return `question-${questionKey}`
}

/** 저장에서 빠지는 줄을 원문에서 찾을 때 쓰는 이름 */
export function lineId({ documentId, number }: LineRef): string {
  return `line-${documentId}-${number}`
}

export type Answers = Record<string, string>

/** 화면에서 고른 답. 직접 고르지 않았으면 저장한 규칙이 고른 답이다. */
export function chosenAnswer(question: QuestionItem, answers: Answers): string | null {
  return answers[question.questionKey] ?? (question.selectedByRule ? question.selected : null)
}

/** 고른 답이 서버의 결과에 반영됐는지. 고르기만 하고 보내지 못한 답을 반영한 것처럼 보여주지 않는다. */
export function isApplied(question: QuestionItem, answers: Answers): boolean {
  return chosenAnswer(question, answers) === question.selected
}

export function previewErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === 'REQUEST_TOO_LARGE' || error.code === 'TOO_MANY_SETS') {
      return '한 번에 해석할 수 있는 양을 넘었습니다. 기간을 나눠서 붙여넣어 주세요.'
    }
    if (error.code === 'VALIDATION_FAILED') {
      return '메모를 해석할 수 없습니다. 메모가 모두 합쳐 200,000자를 넘는지 확인해 주세요.'
    }
  }
  return '서버에서 결과를 받지 못했습니다. 잠시 후 다시 시도해 주세요.'
}

export function commitErrorMessage(error: unknown): string {
  switch (error instanceof ApiError ? error.code : null) {
    case 'UNRESOLVED_QUESTIONS':
      return '고른 날짜에 답하지 않은 질문이 있어 저장하지 않았습니다. 질문에 답한 뒤 다시 저장해 주세요.'
    case 'PREVIEW_OUTDATED':
    // 고치려던 기록이 다른 곳에서 지워졌다.
    case 'NOT_FOUND':
      return '그사이 저장된 기록이 바뀌어 저장하지 않았습니다. 다시 비교한 결과를 확인해 주세요.'
    case 'ALREADY_SAVED':
      return '이미 저장한 기록이 들어 있어 저장하지 않았습니다. 다시 비교한 결과를 확인해 주세요.'
    case 'TOO_MANY_SETS':
      return '한 기록에 넣을 수 있는 세트 수를 넘어 저장하지 않았습니다. 기간을 나눠서 가져와 주세요.'
    case 'UNAUTHENTICATED':
      return '로그인이 풀려 저장하지 않았습니다. 다시 로그인해 주세요.'
    default:
      return '저장했는지 확인하지 못했습니다. 다시 눌러도 같은 기록이 두 번 저장되지 않습니다.'
  }
}
