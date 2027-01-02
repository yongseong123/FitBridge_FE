import { useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { ApiError } from '../../api/client.ts'
import { useCommitImport } from '../../api/generated/endpoints/index.ts'
import type { CommitRequest, PreviewResponse, Session, SessionChange } from '../../api/generated/model/index.ts'
import { buttonClass, textButtonClass } from '../../components/button.ts'
import Notice from '../../components/Notice.tsx'
import { linesLeftOut, sessionsToReview } from './blocks.ts'
import { type Choice, isSaved, toDecision } from './decisions.ts'
import DifferentSession from './DifferentSession.tsx'
import { commitErrorMessage, lineId } from './preview.ts'
import SessionName from './SessionName.tsx'
import type { ImportDraft } from './useImportDraft.ts'

type Props = {
  draft: ImportDraft
  result: PreviewResponse
}

/** 저장된 기록이 미리보기와 달라져 거절된 경우. 다시 비교하기 전에는 몇 번을 눌러도 실패한다. */
const RECORDS_CHANGED = ['PREVIEW_OUTDATED', 'ALREADY_SAVED', 'NOT_FOUND']

/** 저장된 기록과 견준 결과에서 저장할 것을 고르고 저장한다. */
export default function SaveForm({ draft, result }: Props) {
  const queryClient = useQueryClient()
  const commit = useCommitImport()
  const [choices, setChoices] = useState<Record<string, Choice>>({})
  /** 응답을 받지 못해 같은 내용을 다시 보낼 때는 같은 번호를 써서 두 번 저장되지 않게 한다. */
  const lastRequest = useRef<{ content: string; requestId: string } | null>(null)

  /** 빠지는 줄을 알린 뒤 저장할지 묻고 있는지 */
  const [asking, setAsking] = useState(false)

  const toReview = sessionsToReview(result)
  const sessions = new Map(result.sessions.map((session) => [session.sessionKey, session]))
  const rows = result.changes.flatMap((change) => {
    const session = sessions.get(change.sessionKey)
    return session === undefined ? [] : [{ change, session, blocked: toReview.has(change.sessionKey) }]
  })
  const savable = rows.filter(({ change, blocked }) => !isSaved(change) && !blocked)
  const added = savable.filter(({ change }) => change.status === 'NEW')
  const different = savable.filter(({ change }) => change.status !== 'NEW')
  const saved = rows.filter(({ change }) => isSaved(change))
  const blocked = rows.filter(({ change, blocked }) => !isSaved(change) && blocked)

  function choiceOf(change: SessionChange): Choice {
    const choice = choices[change.sessionKey]
    if (typeof choice === 'number' && !change.candidates.some((candidate) => candidate.sessionId === choice)) {
      return null
    }
    // 새 기록은 처음부터 골라 둔다. 저장한 기록을 바꾸거나 전에 지운 기록을 다시 저장하는 것은 직접 고르게 한다.
    return choice === undefined ? (change.status === 'NEW' && !change.deletedBefore ? 'create' : null) : choice
  }

  function choose(change: SessionChange, choice: Choice) {
    commit.reset()
    setAsking(false)
    setChoices({ ...choices, [change.sessionKey]: choice })
  }

  const decisions = savable.flatMap(({ change }) => toDecision(change, choiceOf(change)))
  const targets = decisions.flatMap((decision) => decision.targetSessionId ?? [])
  const duplicated = new Set(targets).size < targets.length
  const leftOut = linesLeftOut(result, decisions.map((decision) => decision.sessionKey))
  const busy = commit.isPending || draft.pending || draft.error !== null

  function save() {
    if (draft.sent === null || busy) {
      return
    }
    if (leftOut.length > 0 && !asking) {
      setAsking(true)
      return
    }
    const content: Omit<CommitRequest, 'requestId'> = {
      ...draft.sent,
      // 규칙이 고른 답도 화면에서 본 그대로 보내야 서버가 같은 결과를 저장한다.
      answers: result.questions.flatMap(({ questionKey, selected }) =>
        selected === null ? [] : [{ questionKey, choice: selected }],
      ),
      decisions,
    }
    const text = JSON.stringify(content)
    if (lastRequest.current?.content !== text) {
      lastRequest.current = { content: text, requestId: crypto.randomUUID() }
    }
    commit.mutate(
      { data: { ...content, requestId: lastRequest.current.requestId } },
      {
        onSuccess: (response) => {
          // 저장을 취소한 뒤 같은 내용을 다시 저장할 수 있도록 번호를 새로 만든다.
          lastRequest.current = null
          setChoices({})
          setAsking(false)
          void queryClient.invalidateQueries()
          draft.compareAgain()
          draft.setSavedCount(response.changes.length)
        },
        onError: (error) => {
          if (error instanceof ApiError && error.code !== null && RECORDS_CHANGED.includes(error.code)) {
            draft.compareAgain()
          }
        },
      },
    )
  }

  return (
    <>
      {different.length > 0 && (
        <>
          <p className="mt-2 text-sm text-muted">
            같은 날짜에 이미 저장한 기록이 있습니다. 바꿀 것만 골라 주세요. 고르지 않으면 그대로 둡니다.
          </p>
          <ul className="mt-3 space-y-3">
            {different.map(({ change, session }) => (
              <li key={change.sessionKey}>
                <DifferentSession
                  change={change}
                  session={session}
                  choice={choiceOf(change)}
                  onChoose={(choice) => choose(change, choice)}
                />
              </li>
            ))}
          </ul>
        </>
      )}
      {added.length > 0 && (
        <details className="mt-3 border-y border-line" open={added.length <= 4}>
          <summary className="min-h-12 cursor-pointer content-center font-medium">새 기록 {added.length}개</summary>
          <ul className="pb-2">
            {added.map(({ change, session }) => (
              <li key={change.sessionKey}>
                <label className="flex min-h-12 cursor-pointer items-start gap-3 py-2">
                  <input
                    type="checkbox"
                    className="mt-1 size-5 shrink-0 accent-action"
                    checked={choiceOf(change) === 'create'}
                    onChange={(event) => choose(change, event.target.checked ? 'create' : null)}
                  />
                  <span className="min-w-0">
                    <SessionName session={session} />
                    {change.deletedBefore && (
                      <span className="block text-sm text-muted">
                        전에 이 날짜의 기록을 지웠습니다. 다시 저장하려면 골라 주세요.
                      </span>
                    )}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </details>
      )}
      {blocked.length > 0 && (
        <OtherSessions
          summary={`답하지 않은 질문이 있어 아직 저장할 수 없는 기록 ${blocked.length}개`}
          sessions={blocked.map(({ session }) => session)}
        />
      )}
      {saved.length > 0 && (
        <OtherSessions
          summary={`이미 저장된 기록 ${saved.length}개`}
          sessions={saved.map(({ session }) => session)}
        />
      )}
      {duplicated && (
        <Notice tone="error" className="mt-3">
          저장한 기록 하나를 두 기록으로 고칠 수 없습니다. 하나만 골라 주세요.
        </Notice>
      )}
      {commit.isError && (
        <Notice tone="error" className="mt-3">
          {commitErrorMessage(commit.error)}
        </Notice>
      )}
      {draft.error !== null && (
        <Notice tone="error" className="mt-3">
          <p>최신 결과를 받지 못해 지금은 저장할 수 없습니다.</p>
          <button type="button" className={textButtonClass} onClick={draft.resend}>
            결과 다시 받기
          </button>
        </Notice>
      )}
      {savable.length > 0 && asking && leftOut.length > 0 && (
        <Notice tone="info" className="mt-3">
          <p>
            읽지 못했거나 답하지 않은 줄 {leftOut.length}개는 저장되지 않습니다. 기록이라면 고친 뒤에 저장해 주세요.
          </p>
          <button
            type="button"
            className={textButtonClass}
            onClick={() => document.getElementById(lineId(leftOut[0]))?.scrollIntoView({ block: 'center' })}
          >
            빠지는 줄 보기
          </button>
        </Notice>
      )}
      {savable.length > 0 && (
        <button
          type="button"
          className={buttonClass('primary', 'mt-4 min-h-15 w-full text-lg')}
          disabled={decisions.length === 0 || duplicated}
          aria-disabled={busy}
          onClick={save}
        >
          {commit.isPending
            ? '저장하는 중'
            : decisions.length === 0
              ? '저장할 기록을 골라 주세요'
              : asking && leftOut.length > 0
                ? `이 줄들을 빼고 기록 ${decisions.length}개 저장하기`
                : `기록 ${decisions.length}개 저장하기`}
        </button>
      )}
    </>
  )
}

function OtherSessions({ summary, sessions }: { summary: string; sessions: Session[] }) {
  return (
    <details className="mt-2 text-sm">
      <summary className="min-h-11 cursor-pointer content-center text-muted">{summary}</summary>
      <ul className="space-y-2 pb-2 text-base">
        {sessions.map((session) => (
          <li key={session.sessionKey}>
            <SessionName session={session} />
          </li>
        ))}
      </ul>
    </details>
  )
}
