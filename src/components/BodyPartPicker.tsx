import { useQueryClient } from '@tanstack/react-query'
import { type FormEvent, useState } from 'react'
import { useAddRule, useGetRules } from '../api/generated/endpoints/index.ts'
import { BODY_PARTS, type BodyPart, bodyPartLabel } from './bodyParts.ts'
import { buttonClass, inputClass } from './button.ts'

type Props = {
  exercise: string
  /** 메모의 제목에 적힌 부위. 처음에 골라 두기만 하고, 사용자가 눌러야 저장한다. */
  suggestion?: BodyPart | null
}

/** 부위를 모르는 종목의 부위를 한 번 고르면 규칙으로 저장한다. 통계는 백엔드가 다시 계산한다. */
export default function BodyPartPicker({ exercise, suggestion = null }: Props) {
  const queryClient = useQueryClient()
  const rules = useGetRules()
  const add = useAddRule({ mutation: { onSettled: () => queryClient.invalidateQueries() } })
  const [part, setPart] = useState<string>(suggestion ?? '')
  const saved = rules.data?.rules.find((rule) => rule.ruleType === 'EXERCISE_BODY_PART' && rule.scopeKey === exercise)

  if (saved !== undefined) {
    return (
      <p>
        <span className="font-bold">{exercise}</span>{' '}
        <span className="text-muted">통계에서 {bodyPartLabel(saved.choice)}에 모읍니다.</span>
      </p>
    )
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    add.mutate({ data: { ruleType: 'EXERCISE_BODY_PART', scopeKey: exercise, choice: part } })
  }

  return (
    <form onSubmit={submit}>
      <label className="text-sm font-medium">
        {exercise}의 부위
        <span className="flex items-end gap-2">
          <select className={inputClass} value={part} onChange={(event) => setPart(event.target.value)}>
            <option value="">고르지 않음</option>
            {Object.entries(BODY_PARTS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button
            type="submit"
            aria-label={`${exercise}의 부위 정하기`}
            className={buttonClass('secondary', 'shrink-0')}
            disabled={part === '' || add.isPending}
          >
            정하기
          </button>
        </span>
      </label>
      {add.isError && (
        <p role="alert" className="mt-1 text-sm text-danger">
          부위를 저장하지 못했습니다. 잠시 후 다시 눌러 주세요.
        </p>
      )}
    </form>
  )
}
