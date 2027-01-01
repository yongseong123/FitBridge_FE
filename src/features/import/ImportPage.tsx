import { PencilLine } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { LineRef, PreviewResponse } from '../../api/generated/model/index.ts'
import { textButtonClass } from '../../components/button.ts'
import { cn } from '../../components/cn.ts'
import { titleClass } from '../../components/layout.ts'
import Notice from '../../components/Notice.tsx'
import { useSession } from '../account/useSession.ts'
import { sourceLines } from './blocks.ts'
import LineList from './LineList.tsx'
import MemoForm from './MemoForm.tsx'
import { isApplied, previewErrorMessage, questionId } from './preview.ts'
import QuestionList from './QuestionList.tsx'
import ReadingBar from './ReadingBar.tsx'
import SaveSection from './SaveSection.tsx'
import type { ImportDraft } from './useImportDraft.ts'
import UnknownBodyParts from './UnknownBodyParts.tsx'
import { RESULT_VIEW } from './view.ts'
import WeeklyTotals from './WeeklyTotals.tsx'

/**
 * 메모를 입력하고 결과를 보는 화면. 결과를 방문 기록에 따로 남겨, 뒤로 가기를 누르면 메모로 돌아온다.
 * 방문 기록에는 어느 화면인지만 남기고 메모는 남기지 않는다.
 */
export default function ImportPage({ draft }: { draft: ImportDraft }) {
  const location = useLocation()
  const navigate = useNavigate()
  const showsResult = (location.state as { view?: string } | null)?.view === RESULT_VIEW.view

  function showResult() {
    void navigate('/memo', { state: RESULT_VIEW })
  }

  function edit(line?: LineRef) {
    // 답을 보내다 난 오류를 입력 화면으로 가져가지 않는다. 고른 답은 남아 있어 다시 해석할 때 함께 보낸다.
    draft.resetError()
    if (line !== undefined) {
      draft.editLine(line)
    }
    void navigate('/memo')
  }

  function startOver() {
    draft.clear()
    void navigate('/memo')
  }

  return showsResult && draft.result !== null ? (
    <Result draft={draft} result={draft.result} onEdit={edit} onStartOver={startOver} />
  ) : (
    <MemoForm draft={draft} onSubmit={() => draft.interpret(showResult)} onShowResult={showResult} />
  )
}

type ResultProps = {
  draft: ImportDraft
  result: PreviewResponse
  onEdit: (line?: LineRef) => void
  onStartOver: () => void
}

function Result({ draft, result, onEdit, onStartOver }: ResultProps) {
  const { status } = useSession()
  const lines = result.documents.flatMap((document) => document.lines)
  const failed = draft.error !== null
  // 답을 보내다 실패했으면 그 질문에서 알린다. 다른 요청이 실패했을 때만 위쪽에 알린다.
  const failedElsewhere = failed && result.questions.every((question) => isApplied(question, draft.answers))
  const openCount = result.questions.filter((question) => question.selected === null).length
  const sections = [
    result.questions.length > 0 && { id: 'questions', label: openCount > 0 ? `질문 ${openCount}` : '질문' },
    { id: 'weeks', label: '합계' },
    result.sessions.length > 0 && { id: 'save', label: '저장' },
    { id: 'lines', label: '원문' },
  ].filter((section) => section !== false)

  /** 원문에서 그 줄에 걸린 질문으로 옮긴다. 아직 펼치지 않은 질문이면 질문 묶음으로 간다. */
  function showQuestion(questionKey: string) {
    const target = document.getElementById(questionId(questionKey)) ?? document.getElementById('questions')
    target?.scrollIntoView()
    target?.focus({ preventScroll: true })
  }

  function nameOf(documentId: string): string {
    const index = draft.memos.findIndex((memo) => memo.documentId === documentId)
    return draft.memos[index]?.fileName ?? `메모 ${index + 1}`
  }

  return (
    <>
      <ResultHeading />
      <ReadingBar lines={lines} />
      <div className="sticky top-16 z-10 -mx-5 mt-5 flex border-b border-line bg-page px-2.5 md:-mx-10 md:px-7.5">
        <nav aria-label="결과 안에서 이동" className="flex flex-1 lg:hidden">
          {sections.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              className="min-h-12 px-2 font-medium whitespace-nowrap min-[360px]:px-2.5"
              onClick={() => document.getElementById(id)?.scrollIntoView()}
            >
              {label}
            </button>
          ))}
        </nav>
        <button
          type="button"
          className={cn(textButtonClass, 'flex min-h-12 items-center gap-1.5 px-2 whitespace-nowrap')}
          onClick={() => onEdit()}
        >
          <PencilLine aria-hidden size={17} />
          메모 고치기
        </button>
      </div>
      <p role="status" className="sr-only">
        {draft.pending ? '결과를 다시 계산하고 있습니다.' : ''}
      </p>
      {failedElsewhere && (
        <Notice tone="error" className="mt-4">
          <p>{previewErrorMessage(draft.error)} 아래에는 마지막으로 성공한 결과가 보입니다.</p>
          <button type="button" className={textButtonClass} onClick={draft.resend}>
            다시 시도
          </button>
        </Notice>
      )}
      <div className="mt-6 lg:mt-2 lg:grid lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-12">
        <div className="space-y-14 lg:sticky lg:top-28 lg:col-start-2 lg:row-start-1 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto lg:[scrollbar-width:thin] lg:px-1 lg:py-4">
          <QuestionList
            questions={result.questions}
            sourceOf={sourceLines(result.documents)}
            answers={draft.answers}
            pending={draft.pending}
            failed={failed}
            canSaveRules={status === 'signedIn'}
            onAnswer={draft.answer}
            onRetry={draft.resend}
          />
          <WeeklyTotals
            weeks={result.weeks}
            unassignedLineCount={result.unassignedLineCount}
            hasLinesToFix={lines.some((line) => line.verdict === 'REVIEW' || line.verdict === 'UNPARSED')}
          />
          <UnknownBodyParts sessions={result.sessions} canSaveRules={status === 'signedIn'} />
          <SaveSection draft={draft} result={result} onStartOver={onStartOver} />
        </div>
        <div className="mt-14 lg:col-start-1 lg:row-start-1 lg:mt-4">
          <LineList
            documents={result.documents}
            sessions={result.sessions}
            nameOf={nameOf}
            onEditLine={onEdit}
            onShowQuestion={showQuestion}
          />
        </div>
      </div>
    </>
  )
}

function ResultHeading() {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])
  return (
    <h1 ref={heading} tabIndex={-1} className={cn(titleClass, 'outline-none')}>
      메모를 이렇게 읽었습니다
    </h1>
  )
}
