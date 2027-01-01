import { useQueryClient } from '@tanstack/react-query'
import { useDeleteRule, useUpdateRule } from '../../api/generated/endpoints/index.ts'
import type { Rule } from '../../api/generated/model/index.ts'
import { BODY_PARTS } from '../../components/bodyParts.ts'
import { inputClass, textButtonClass } from '../../components/button.ts'
import { sectionTitleClass } from '../../components/layout.ts'
import Notice from '../../components/Notice.tsx'

/** 사용자가 정한 종목의 부위. 부위별 통계에만 쓰므로 이미 저장한 기록에도 바로 적용된다. */
export default function BodyPartList({ rules }: { rules: Rule[] }) {
  const queryClient = useQueryClient()
  const mutation = { onSettled: () => queryClient.invalidateQueries() }
  const update = useUpdateRule({ mutation })
  const remove = useDeleteRule({ mutation })
  const pending = update.isPending || remove.isPending
  return (
    <section aria-labelledby="parts-title" className="mt-16">
      <h2 id="parts-title" className={sectionTitleClass}>
        종목의 부위
      </h2>
      <p className="mt-2 text-muted">
        부위별 통계에서 이 종목을 넣을 부위입니다. 이미 저장한 기록의 통계도 함께 바뀌며, 지우면 종목 이름으로 다시 찾습니다.
      </p>
      {rules.length === 0 ? (
        <p className="mt-4">정한 부위가 없습니다. 통계나 메모 결과에서 부위를 모르는 종목의 부위를 정하면 여기에 생깁니다.</p>
      ) : (
        <ul className="mt-4 border-t border-line">
          {rules.map((rule) => (
            <li key={rule.id} className="flex items-center gap-4 border-b border-line py-3">
              <label className="min-w-0 flex-1 font-bold">
                {rule.scopeKey}
                <select
                  aria-label={`${rule.scopeKey}의 부위`}
                  className={inputClass}
                  value={rule.choice}
                  disabled={pending}
                  onChange={(event) =>
                    update.mutate({ id: rule.id, data: { choice: event.target.value, version: rule.version } })
                  }
                >
                  {Object.entries(BODY_PARTS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                aria-label={`${rule.scopeKey}의 부위 지우기`}
                className={textButtonClass}
                disabled={pending}
                onClick={() => remove.mutate({ id: rule.id })}
              >
                지우기
              </button>
            </li>
          ))}
        </ul>
      )}
      {(update.isError || remove.isError) && (
        <Notice tone="error" className="mt-3">
          부위를 바꾸지 못했습니다. 잠시 후 다시 시도해 주세요.
        </Notice>
      )}
    </section>
  )
}
