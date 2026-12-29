import { Dumbbell } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { usePreviewImport } from '../../api/generated/endpoints/index.ts'
import type { PreviewResponse } from '../../api/generated/model/index.ts'
import WeeklyTotals from '../report/WeeklyTotals.tsx'
import LineList from './LineList.tsx'
import MemoForm from './MemoForm.tsx'
import QuestionList from './QuestionList.tsx'
import ReadingBar from './ReadingBar.tsx'
import { errorMessage, today } from './preview.ts'

type Answers = Record<string, string>

/** 메모 붙여넣기부터 원문 대조, 표기 확인, 주간 합계까지 한 화면에서 처리한다. */
export default function ImportPage() {
  const [memo, setMemo] = useState('')
  /** 마지막으로 해석을 요청한 메모. 답은 이 메모에만 적용한다. */
  const [sentMemo, setSentMemo] = useState('')
  const [answers, setAnswers] = useState<Answers>({})
  const [result, setResult] = useState<PreviewResponse | null>(null)
  const [editing, setEditing] = useState(true)
  const preview = usePreviewImport()

  function send(content: string, nextAnswers: Answers, onSuccess?: () => void) {
    setSentMemo(content)
    setAnswers(nextAnswers)
    preview.mutate(
      {
        data: {
          referenceDate: today(),
          documents: [{ documentId: 'memo-1', content }],
          answers: Object.entries(nextAnswers).map(([questionKey, choice]) => ({ questionKey, choice })),
        },
      },
      {
        // 요청이 겹치면 마지막 요청의 결과만 여기로 온다.
        onSuccess: (response) => {
          setResult(response)
          onSuccess?.()
        },
      },
    )
  }

  function interpret() {
    // 메모를 고치면 줄이 밀려 앞의 답이 다른 줄에 적용될 수 있으므로 처음부터 다시 묻는다.
    send(memo, memo === sentMemo ? answers : {}, () => setEditing(false))
  }

  function edit() {
    // 답을 보내다 난 오류를 입력 화면으로 가져가지 않는다. 고른 답은 남아 있어 다시 해석할 때 함께 보낸다.
    preview.reset()
    setEditing(true)
  }

  function answer(questionKey: string, choice: string | null) {
    const { [questionKey]: _previous, ...others } = answers
    send(sentMemo, choice === null ? others : { ...others, [questionKey]: choice })
  }

  const error = preview.isError ? errorMessage(preview.error) : null
  if (editing || result === null) {
    return (
      <>
        <Brand />
        <MemoForm memo={memo} onChange={setMemo} onSubmit={interpret} pending={preview.isPending} error={error} />
      </>
    )
  }

  const lines = result.documents.flatMap((document) => document.lines)
  return (
    <>
      <Brand />
      <ResultHeading />
      <ReadingBar lines={lines} />
      <button
        type="button"
        className="mt-4 min-h-11 rounded-md border border-line bg-paper px-4 font-medium"
        onClick={edit}
      >
        메모 고치기
      </button>
      <p role="status" className="mt-3 min-h-6 text-sm text-muted">
        {preview.isPending ? '답을 반영하는 중입니다.' : ''}
      </p>
      {error !== null && (
        <div role="alert" className="mb-4 border-l-8 border-plate-red bg-paper p-4">
          <p>{error} 아래에는 마지막으로 성공한 결과가 보입니다.</p>
          <button type="button" className="mt-2 min-h-11 font-medium underline" onClick={() => send(sentMemo, answers)}>
            다시 시도
          </button>
        </div>
      )}
      <QuestionList questions={result.questions} lines={lines} answers={answers} onAnswer={answer} />
      <WeeklyTotals weeks={result.weeks} unassignedLineCount={result.unassignedLineCount} />
      <LineList lines={lines} sessions={result.sessions} />
    </>
  )
}

function Brand() {
  return (
    <p className="mb-6 flex items-center gap-2 font-bold">
      <Dumbbell aria-hidden size={20} />
      FitBridge
    </p>
  )
}

/** 입력 화면에서 넘어왔을 때 화면 낭독기와 키보드가 결과부터 읽도록 제목으로 옮긴다. */
function ResultHeading() {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus()
    window.scrollTo(0, 0)
  }, [])
  return (
    <h1 ref={heading} tabIndex={-1} className="text-2xl font-bold outline-none">
      메모를 이렇게 읽었습니다
    </h1>
  )
}
