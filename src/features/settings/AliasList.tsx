import { useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { ApiError } from '../../api/client.ts'
import { getGetRulesQueryKey, useAddRule, useDeleteRule, useUpdateRule } from '../../api/generated/endpoints/index.ts'
import type { Rule } from '../../api/generated/model/index.ts'
import { buttonClass, inputClass, textButtonClass } from '../../components/button.ts'
import { sectionTitleClass } from '../../components/layout.ts'
import Notice from '../../components/Notice.tsx'

/** 메모에 적는 이름과 기록에 남길 이름을 잇는다. */
export default function AliasList({ aliases }: { aliases: Rule[] }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [standardName, setStandardName] = useState('')
  const [editing, setEditing] = useState<Rule | null>(null)
  const mutation = { onSettled: () => queryClient.invalidateQueries({ queryKey: getGetRulesQueryKey() }) }
  const add = useAddRule({ mutation })
  const update = useUpdateRule({ mutation })
  const remove = useDeleteRule({ mutation })
  const pending = add.isPending || update.isPending || remove.isPending
  const error = add.error ?? update.error ?? remove.error

  function resetErrors() {
    add.reset()
    update.reset()
    remove.reset()
  }

  function submitNew(event: FormEvent) {
    event.preventDefault()
    resetErrors()
    add.mutate(
      { data: { ruleType: 'EXERCISE_ALIAS', scopeKey: name, choice: standardName } },
      {
        onSuccess: () => {
          setName('')
          setStandardName('')
        },
      },
    )
  }

  function submitEdit(event: FormEvent, rule: Rule) {
    event.preventDefault()
    resetErrors()
    update.mutate(
      { id: rule.id, data: { choice: rule.choice, version: rule.version } },
      // 실패하면 최신 값을 다시 불러오므로, 옛 버전으로 고치지 않게 함께 닫는다.
      { onSettled: () => setEditing(null) },
    )
  }

  return (
    <section aria-labelledby="aliases-title" className="mt-16">
      <h2 id="aliases-title" className={sectionTitleClass}>
        종목 별칭
      </h2>
      <p className="mt-2 text-muted">줄여 적은 이름을 표준 이름과 잇습니다. 다음 메모부터 적용합니다.</p>
      {aliases.length > 0 && (
        <ul className="mt-4 border-t border-line">
          {aliases.map((alias) => (
            <li key={alias.id} className="border-b border-line py-3">
              {editing?.id === alias.id ? (
                <form className="flex flex-wrap items-end gap-3 py-1" onSubmit={(event) => submitEdit(event, editing)}>
                  <label className="min-w-0 flex-1 basis-48 text-sm font-medium">
                    {alias.scopeKey}의 표준 이름
                    <input
                      className={inputClass}
                      value={editing.choice}
                      maxLength={255}
                      autoFocus
                      onChange={(event) => setEditing({ ...editing, choice: event.target.value })}
                    />
                  </label>
                  <button
                    type="submit"
                    className={buttonClass('primary')}
                    disabled={pending || editing.choice.trim() === ''}
                  >
                    저장
                  </button>
                  <button type="button" className={buttonClass('secondary')} onClick={() => setEditing(null)}>
                    그만두기
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-4">
                  <p className="min-w-0 flex-1">
                    <span className="text-lg font-bold">{alias.scopeKey}</span>
                    <span className="block text-muted">{alias.choice}</span>
                  </p>
                  <button
                    type="button"
                    aria-label={`${alias.scopeKey} 별칭 고치기`}
                    className={textButtonClass}
                    onClick={() => setEditing(alias)}
                  >
                    고치기
                  </button>
                  <button
                    type="button"
                    aria-label={`${alias.scopeKey} 별칭 지우기`}
                    className={textButtonClass}
                    disabled={pending}
                    onClick={() => {
                      resetErrors()
                      remove.mutate({ id: alias.id })
                    }}
                  >
                    지우기
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <form className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end" onSubmit={submitNew}>
        <label className="text-sm font-medium">
          메모에 적는 이름
          <input
            className={inputClass}
            value={name}
            maxLength={255}
            placeholder="벤치"
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <label className="text-sm font-medium">
          표준 이름
          <input
            className={inputClass}
            value={standardName}
            maxLength={255}
            placeholder="벤치프레스"
            onChange={(event) => setStandardName(event.target.value)}
          />
        </label>
        <button
          type="submit"
          className={buttonClass('secondary')}
          disabled={pending || name.trim() === '' || standardName.trim() === ''}
        >
          별칭 추가
        </button>
      </form>
      {error !== null && (
        <Notice tone="error" className="mt-3">
          {aliasErrorMessage(error)}
        </Notice>
      )}
    </section>
  )
}

function aliasErrorMessage(error: unknown): string {
  switch (error instanceof ApiError ? error.code : null) {
    case 'RULE_ALREADY_EXISTS':
      return '이미 별칭이 있는 이름입니다. 목록에서 고쳐 주세요.'
    case 'RULE_OUTDATED':
      return '다른 곳에서 먼저 바꿨습니다. 새로 불러온 값을 확인하고 다시 고쳐 주세요.'
    case 'VALIDATION_FAILED':
      return '쓸 수 없는 이름입니다. 글자나 숫자를 넣어 다시 적어 주세요.'
    default:
      return '별칭을 바꾸지 못했습니다. 잠시 후 다시 시도해 주세요.'
  }
}
