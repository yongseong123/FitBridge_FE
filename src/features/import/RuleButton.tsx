import { useQueryClient } from '@tanstack/react-query'
import {
  getGetRulesQueryKey,
  useAddRule,
  useGetRules,
  useUpdateRule,
} from '../../api/generated/endpoints/index.ts'
import type { RuleScope } from '../../api/generated/model/index.ts'
import { textButtonClass } from '../../components/button.ts'
import { cn } from '../../components/cn.ts'

/** 답한 뒤에 누르는 "다음에도 이렇게 읽기". "기록하지 않음"은 백엔드가 규칙으로 받지 않는다. */
export default function RuleButton({ scope, choice }: { scope: RuleScope; choice: string }) {
  const queryClient = useQueryClient()
  const rules = useGetRules()
  const mutation = { onSettled: () => queryClient.invalidateQueries({ queryKey: getGetRulesQueryKey() }) }
  const add = useAddRule({ mutation })
  const update = useUpdateRule({ mutation })
  if (choice === 'EXCLUDE' || !rules.isSuccess) {
    return null
  }
  const saved = rules.data.rules.find((rule) => rule.ruleType === scope.ruleType && rule.scopeKey === scope.scopeKey)
  if (saved?.choice === choice) {
    return <p className="text-sm text-muted">다음 메모부터 이 답을 자동으로 적용합니다.</p>
  }

  function save() {
    if (saved === undefined) {
      add.mutate({ data: { ...scope, choice } })
    } else {
      update.mutate({ id: saved.id, data: { choice, version: saved.version } })
    }
  }

  return (
    <div className="text-sm">
      <button
        type="button"
        className={cn(textButtonClass, 'text-left')}
        disabled={add.isPending || update.isPending}
        onClick={save}
      >
        {saved === undefined ? '다음 메모에도 이 답 적용하기' : '저장한 규칙을 이 답으로 바꾸기'}
      </button>
      {(add.isError || update.isError) && (
        <p role="alert" className="text-danger">
          규칙을 저장하지 못했습니다. 잠시 후 다시 눌러 주세요.
        </p>
      )}
    </div>
  )
}
