import { useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { ApiError } from '../../api/client.ts'
import { useCommitImport } from '../../api/generated/endpoints/index.ts'
import type {
  Candidate,
  CommitRequest,
  Decision,
  PreviewResponse,
  Session,
  SessionChange,
  SessionDifference,
} from '../../api/generated/model/index.ts'
import { buttonClass, textButtonClass } from '../../components/button.ts'
import { formatFullDate } from '../../components/date.ts'
import { sectionTitleClass } from '../../components/layout.ts'
import Notice from '../../components/Notice.tsx'
import SignInLink from '../account/SignInLink.tsx'
import { useSession } from '../account/useSession.ts'
import { sessionsToReview } from './blocks.ts'
import { commitErrorMessage } from './preview.ts'
import type { ImportDraft } from './useImportDraft.ts'

type Props = {
  draft: ImportDraft
  result: PreviewResponse
  onStartOver: () => void
}

/** 저장하지 않으면 null, 새 기록이면 'create', 저장한 기록을 고치면 그 번호 */
type Choice = 'create' | number | null

/** 저장된 기록이 미리보기와 달라져 거절된 경우. 다시 비교하기 전에는 몇 번을 눌러도 실패한다. */
const RECORDS_CHANGED = ['PREVIEW_OUTDATED', 'ALREADY_SAVED', 'NOT_FOUND']

export default function SaveSection({ draft, result, onStartOver }: Props) {
  const { status } = useSession()
  if (result.sessions.length === 0) {
    return null
  }
  // 지난 기록을 가져왔으면 이번 주 통계는 비어 있으므로, 가져온 마지막 날짜의 통계를 연다.
  const lastDate = result.sessions.map((session) => session.date).toSorted().at(-1)
  return (
    <section id="save" aria-labelledby="save-title">
      <h2 id="save-title" className={sectionTitleClass}>
        기록 저장
      </h2>
      {draft.savedCount !== null && (
        <Notice tone="done" className="mt-3">
          <p className="font-bold">기록 {draft.savedCount}개를 저장했습니다.</p>
          <p className="mt-1 flex flex-wrap gap-x-5">
            <Link to={`/reports?period=week&date=${lastDate}`} className={`${textButtonClass} content-center`}>
              통계 보기
            </Link>
            <button type="button" className={textButtonClass} onClick={onStartOver}>
              다른 메모 붙여넣기
            </button>
          </p>
        </Notice>
      )}
      {status === 'signedIn' ? (
        draft.compared ? (
          <SaveForm draft={draft} result={result} />
        ) : (
          <p className="mt-2 text-muted">
            {draft.error === null ? '저장된 기록과 비교하고 있습니다.' : '저장된 기록과 비교하지 못했습니다.'}
          </p>
        )
      ) : (
        <>
          <p className="mt-2 text-muted">로그인하면 기록을 저장하고 주간·월간 통계를 볼 수 있습니다.</p>
          <SignInLink keepTab className="mt-4 min-h-14 w-full" />
        </>
      )}
    </section>
  )
}

function SaveForm({ draft, result }: Omit<Props, 'onStartOver'>) {
  const queryClient = useQueryClient()
  const commit = useCommitImport()
  const [choices, setChoices] = useState<Record<string, Choice>>({})
  /** 응답을 받지 못해 같은 내용을 다시 보낼 때는 같은 번호를 써서 두 번 저장되지 않게 한다. */
  const lastRequest = useRef<{ content: string; requestId: string } | null>(null)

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
    // 새 기록은 처음부터 골라 두고, 저장한 기록을 바꾸는 것은 직접 고르게 한다.
    return choice === undefined ? (change.status === 'NEW' ? 'create' : null) : choice
  }

  function choose(change: SessionChange, choice: Choice) {
    commit.reset()
    setChoices({ ...choices, [change.sessionKey]: choice })
  }

  const decisions = savable.flatMap(({ change }) => toDecision(change, choiceOf(change)))
  const targets = decisions.flatMap((decision) => decision.targetSessionId ?? [])
  const duplicated = new Set(targets).size < targets.length
  const busy = commit.isPending || draft.pending || draft.error !== null

  function save() {
    if (draft.sent === null || busy) {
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
                  <SessionName session={session} />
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
              : `기록 ${decisions.length}개 저장하기`}
        </button>
      )}
    </>
  )
}

/** 메모의 내용이 모두 저장돼 있는지. 메모에 없는 종목은 고쳐도 지우지 않으므로, 그 차이만 있으면 고칠 것이 없다. */
function isSaved(change: SessionChange): boolean {
  return (
    change.status === 'SAME' ||
    (change.status === 'CHANGED' &&
      change.candidates.every(({ differences }) => differences.every(({ type }) => type === 'EXERCISE_MISSING')))
  )
}

function toDecision(change: SessionChange, choice: Choice): Decision[] {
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

function SessionName({ session }: { session: Session }) {
  return (
    <span className="min-w-0">
      <span className="font-medium">{formatFullDate(session.date)}</span>
      {session.sequence > 1 && ` ${session.sequence}번째 기록`}
      <span className="block text-sm text-muted">
        {[...new Set(session.exercises.map((exercise) => exercise.name))].join(', ')}
      </span>
    </span>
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

type DifferentSessionProps = {
  change: SessionChange
  session: Session
  choice: Choice
  onChoose: (choice: Choice) => void
}

/** 같은 날짜에 저장한 기록과 다른 기록. 무엇이 달라지는지 보고 고른다. */
function DifferentSession({ change, session, choice, onChoose }: DifferentSessionProps) {
  const several = change.candidates.length > 1
  const options: { value: Choice; label: string; candidate?: Candidate }[] = [
    { value: null, label: '저장하지 않기' },
    ...change.candidates.map((candidate) => ({
      value: candidate.sessionId,
      label: several ? `저장한 ${candidate.sequence}번째 기록 고치기` : '저장한 기록 고치기',
      candidate,
    })),
    { value: 'create', label: '새 기록으로 따로 저장하기' },
  ]
  return (
    <fieldset className="min-w-0 rounded-3xl bg-tint p-5">
      <legend className="sr-only">{formatFullDate(session.date)} 저장 방법</legend>
      <SessionName session={session} />
      <div className="mt-2">
        {options.map(({ value, label, candidate }) => (
          <div key={String(value)}>
            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="radio"
                name={`save-${change.sessionKey}`}
                className="size-5 shrink-0 accent-action"
                checked={choice === value}
                onChange={() => onChoose(value)}
              />
              {label}
            </label>
            {candidate !== undefined && <Differences differences={candidate.differences} />}
          </div>
        ))}
      </div>
    </fieldset>
  )
}

const VISIBLE_DIFFERENCES = 4

function Differences({ differences }: { differences: SessionDifference[] }) {
  return (
    <div className="pb-2 pl-8 text-sm">
      <DifferenceList differences={differences.slice(0, VISIBLE_DIFFERENCES)} />
      {differences.length > VISIBLE_DIFFERENCES && (
        <details>
          <summary className="min-h-11 cursor-pointer content-center text-muted">
            다른 점 {differences.length - VISIBLE_DIFFERENCES}개 더 보기
          </summary>
          <DifferenceList differences={differences.slice(VISIBLE_DIFFERENCES)} />
        </details>
      )}
    </div>
  )
}

function DifferenceList({ differences }: { differences: SessionDifference[] }) {
  return (
    <ul className="space-y-1.5">
      {differences.map((difference) => (
        <li key={`${difference.type}:${difference.exercise}:${difference.position}`}>
          <span className="font-medium">{difference.exercise}</span> <Difference {...difference} />
        </li>
      ))}
    </ul>
  )
}

function Difference({ type, position, before, after }: SessionDifference) {
  switch (type) {
    case 'EXERCISE_ADDED':
      return <>종목 추가: {after}</>
    case 'EXERCISE_MISSING':
      return <>메모에 없지만 지우지 않고 남깁니다.</>
    case 'EXERCISE_MOVED':
      return (
        <>
          순서 변경: {before}에서 {after}로
        </>
      )
    case 'SET_ADDED':
      return (
        <>
          {position}세트 추가: {after}
        </>
      )
    case 'SET_REMOVED':
      return (
        <>
          {position}세트 삭제: <del>{before}</del>
        </>
      )
    case 'SET_CHANGED':
      return (
        <>
          {position}세트 변경: <del className="text-muted">{before}</del> <ins className="no-underline">{after}</ins>
        </>
      )
  }
}
