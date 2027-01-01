import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import {
  getGetRulesQueryKey,
  useDeleteMe,
  useDeleteRule,
  useGetMe,
  useGetRules,
  useLogout,
} from '../../api/generated/endpoints/index.ts'
import type { Rule } from '../../api/generated/model/index.ts'
import { endSession } from '../../api/session.ts'
import { buttonClass, textButtonClass } from '../../components/button.ts'
import ConfirmButton from '../../components/ConfirmButton.tsx'
import { sectionTitleClass, titleClass } from '../../components/layout.ts'
import Notice from '../../components/Notice.tsx'
import QueryState from '../../components/QueryState.tsx'
import AliasList from './AliasList.tsx'
import BodyPartList from './BodyPartList.tsx'
import { describeRule } from './notation.ts'

/** 저장한 표기 규칙과 종목 별칭, 계정 */
export default function SettingsPage({ onLeave }: { onLeave: () => void }) {
  const rules = useGetRules()
  return (
    <div className="max-w-3xl">
      <h1 className={titleClass}>설정</h1>
      <QueryState isPending={rules.isPending} isError={rules.isError} onRetry={() => void rules.refetch()} />
      {rules.isSuccess && (
        <>
          <NotationRules rules={rules.data.rules.filter((rule) => !isForExercise(rule))} />
          <AliasList aliases={rules.data.rules.filter((rule) => rule.ruleType === 'EXERCISE_ALIAS')} />
          <BodyPartList rules={rules.data.rules.filter((rule) => rule.ruleType === 'EXERCISE_BODY_PART')} />
        </>
      )}
      <Account onLeave={onLeave} />
    </div>
  )
}

/** 표기의 뜻이 아니라 종목에 붙인 규칙인지 */
function isForExercise({ ruleType }: Rule): boolean {
  return ruleType === 'EXERCISE_ALIAS' || ruleType === 'EXERCISE_BODY_PART'
}

function NotationRules({ rules }: { rules: Rule[] }) {
  const queryClient = useQueryClient()
  const remove = useDeleteRule({
    mutation: { onSettled: () => queryClient.invalidateQueries({ queryKey: getGetRulesQueryKey() }) },
  })
  return (
    <section aria-labelledby="rules-title" className="mt-12">
      <h2 id="rules-title" className={sectionTitleClass}>
        표기 규칙
      </h2>
      <p className="mt-2 text-muted">
        질문 없이 바로 적용하는 답입니다. 지우면 다음 메모부터 다시 물어봅니다. 이미 저장한 기록은 바뀌지 않습니다.
      </p>
      {rules.length === 0 ? (
        <p className="mt-4">저장한 규칙이 없습니다. 질문에 답한 뒤 ‘다음 메모에도 이 답 적용하기’를 누르면 여기에 생깁니다.</p>
      ) : (
        <ul className="mt-4 border-t border-line">
          {rules.map((rule) => {
            const { notation, reading } = describeRule(rule)
            return (
              <li key={rule.id} className="flex items-center gap-4 border-b border-line py-3">
                <p className="min-w-0 flex-1">
                  <span className="paper inline-block rounded-md px-3.5 py-1 text-lg font-bold">
                    <span className="marker-line">{notation}</span>
                  </span>
                  <span className="mt-1.5 block text-muted">{reading}</span>
                </p>
                <button
                  type="button"
                  aria-label={`${notation} 규칙 지우기`}
                  className={textButtonClass}
                  disabled={remove.isPending}
                  onClick={() => remove.mutate({ id: rule.id })}
                >
                  지우기
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {remove.isError && (
        <Notice tone="error" className="mt-3">
          규칙을 지우지 못했습니다. 잠시 후 다시 시도해 주세요.
        </Notice>
      )}
    </section>
  )
}

function Account({ onLeave }: { onLeave: () => void }) {
  const navigate = useNavigate()
  const me = useGetMe()
  // 이 기기에 남은 메모와 통계도 함께 지운다.
  function leave() {
    onLeave()
    endSession()
    void navigate('/')
  }
  const logout = useLogout({ mutation: { onSuccess: leave } })
  const deleteMe = useDeleteMe({ mutation: { onSuccess: leave } })
  return (
    <section aria-labelledby="account-title" className="mt-16">
      <h2 id="account-title" className={sectionTitleClass}>
        계정
      </h2>
      {me.isSuccess && <p className="mt-2">{me.data.displayName} 님으로 로그인했습니다.</p>}
      <button
        type="button"
        className={buttonClass('secondary', 'mt-4')}
        disabled={logout.isPending}
        onClick={() => logout.mutate()}
      >
        로그아웃
      </button>
      {logout.isError && (
        <Notice tone="error" className="mt-3">
          로그아웃하지 못했습니다. 잠시 후 다시 시도해 주세요.
        </Notice>
      )}
      <h3 className="mt-12 text-lg font-bold">계정 삭제</h3>
      {/* 30일은 운영 DB 백업의 보관 기간이다. 기간을 바꾸면 함께 고친다. */}
      <p className="mt-2 text-muted">
        저장한 기록, 가져오기 이력, 규칙을 서버에서 바로 지우며 되살려 드리지 않습니다. 장애에 대비한 백업에는 남아 있다가, 30일이 지난 백업부터 차례로 지웁니다.
      </p>
      <ConfirmButton
        label="계정 삭제하기"
        question="계정과 저장한 기록을 모두 지웁니다. 되돌릴 수 없습니다. 필요하면 통계 화면에서 CSV를 먼저 받아 두세요."
        confirmLabel="모두 지우고 계정 삭제하기"
        pending={deleteMe.isPending}
        onConfirm={() => deleteMe.mutate()}
      />
      {deleteMe.isError && (
        <Notice tone="error" className="mt-3">
          계정을 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.
        </Notice>
      )}
    </section>
  )
}
