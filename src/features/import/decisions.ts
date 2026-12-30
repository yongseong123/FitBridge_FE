import type { Decision, SessionChange } from '../../api/generated/model/index.ts'

/** 저장하지 않으면 null, 새 기록이면 'create', 저장한 기록을 고치면 그 번호 */
export type Choice = 'create' | number | null

/** 메모의 내용이 모두 저장돼 있는지. 메모에 없는 종목은 고쳐도 지우지 않으므로, 그 차이만 있으면 고칠 것이 없다. */
export function isSaved(change: SessionChange): boolean {
  return (
    change.status === 'SAME' ||
    (change.status === 'CHANGED' &&
      change.candidates.every(({ differences }) => differences.every(({ type }) => type === 'EXERCISE_MISSING')))
  )
}

export function toDecision(change: SessionChange, choice: Choice): Decision[] {
  if (choice === null) {
    return []
  }
  if (choice === 'create') {
    return [
      {
        sessionKey: change.sessionKey,
        action: 'CREATE',
        targetSessionId: null,
        expectedVersion: null,
        expectedSessionIds: change.existingSessionIds,
      },
    ]
  }
  return change.candidates
    .filter((candidate) => candidate.sessionId === choice)
    .map((candidate) => ({
      sessionKey: change.sessionKey,
      action: 'UPDATE',
      targetSessionId: candidate.sessionId,
      expectedVersion: candidate.version,
      expectedSessionIds: null,
    }))
}
