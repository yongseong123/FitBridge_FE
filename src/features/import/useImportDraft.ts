import { useEffect, useRef, useState } from 'react'
import { usePreviewImport } from '../../api/generated/endpoints/index.ts'
import type { Document, LineRef, PreviewResponse } from '../../api/generated/model/index.ts'
import type { Session } from '../../api/session.ts'
import { today } from '../../components/date.ts'
import type { Answers } from './preview.ts'

export const MAX_MEMOS = 10

export type Memo = {
  documentId: string
  /** 파일 이름. 직접 붙여넣은 메모면 null */
  fileName: string | null
  content: string
}

/** 마지막으로 해석을 요청한 내용. 답과 저장은 이 메모에만 적용한다. */
type Sent = { referenceDate: string; documents: Document[] }

type Result = {
  preview: PreviewResponse
  /** 이 결과를 받을 때 보낸 메모. 메모를 고쳐 다시 보냈다가 실패하면 sent와 다르다. */
  documents: Document[]
  /** 이 결과를 받을 때의 로그인. 지금과 다르면 저장된 기록과 다시 비교해야 한다. */
  signIns: number
}

const FIRST_MEMO: Memo = { documentId: 'memo-1', fileName: null, content: '' }

/**
 * 붙여넣은 메모와 해석 결과. 다른 화면에 다녀와도 남도록 앱의 맨 위에서 한 번만 쓴다.
 * 메모는 이 변수에만 있고 브라우저 저장소나 주소에 남기지 않는다.
 */
export function useImportDraft(session: Session) {
  const [memos, setMemos] = useState<Memo[]>([FIRST_MEMO])
  const [activeId, setActiveId] = useState(FIRST_MEMO.documentId)
  const nextNumber = useRef(2)
  const [sent, setSent] = useState<Sent | null>(null)
  const [answers, setAnswers] = useState<Answers>({})
  const [result, setResult] = useState<Result | null>(null)
  /** 고칠 줄. 입력 화면이 열리면 이 줄을 선택한다. */
  const [lineToEdit, setLineToEdit] = useState<LineRef | null>(null)
  /** 저장한 기록 수. 그때의 로그인이 끝나면 다음 사람에게 보여주지 않는다. */
  const [saved, setSaved] = useState<{ count: number; signIns: number } | null>(null)
  const request = usePreviewImport()

  const active = memos.find((memo) => memo.documentId === activeId) ?? memos[0]
  const documents = memos
    .filter((memo) => memo.content.trim() !== '')
    .map(({ documentId, content }) => ({ documentId, content }))
  const unchanged = sent !== null && isSame(documents, sent.documents)
  const preview = result !== null && isSame(documents, result.documents) ? result.preview : null

  /** 저장이 끝난 뒤처럼 나중에 불려도, 그사이 고른 답을 되돌리지 않게 한다. */
  const latest = useRef({ sent, answers })
  useEffect(() => {
    latest.current = { sent, answers }
  })

  function send(next: Sent, nextAnswers: Answers, onSuccess?: () => void) {
    setSent(next)
    setAnswers(nextAnswers)
    post(next, nextAnswers, onSuccess)
  }

  function post(next: Sent, nextAnswers: Answers, onSuccess?: () => void) {
    request.mutate(
      {
        data: {
          ...next,
          answers: Object.entries(nextAnswers).map(([questionKey, choice]) => ({ questionKey, choice })),
        },
      },
      {
        // 요청이 겹치면 마지막 요청의 결과만 여기로 온다.
        onSuccess: (response) => {
          setResult({ preview: response, documents: next.documents, signIns: session.signIns })
          onSuccess?.()
        },
      },
    )
  }

  function interpret(onSuccess: () => void) {
    setSaved(null)
    setLineToEdit(null)
    // 메모를 고치면 줄이 밀려 앞의 답이 다른 줄에 적용될 수 있다. 형태로 묻는 질문의 답만 남긴다.
    send({ referenceDate: today(), documents }, unchanged ? answers : reusableAnswers(), onSuccess)
  }

  /** 줄 번호와 상관없이 형태가 같은 표기에 적용하는 답. 규칙으로 저장할 수 있는 질문이 여기에 해당한다. */
  function reusableAnswers(): Answers {
    const reusable = new Set(
      result?.preview.questions.filter((question) => question.rule !== null).map((question) => question.questionKey),
    )
    return Object.fromEntries(Object.entries(answers).filter(([questionKey]) => reusable.has(questionKey)))
  }

  function answer(questionKey: string, choice: string | null) {
    if (sent === null) {
      return
    }
    const { [questionKey]: _previous, ...others } = answers
    setSaved(null)
    send(sent, choice === null ? others : { ...others, [questionKey]: choice })
  }

  /** 같은 메모와 답을 다시 보낸다. 실패했거나 저장된 기록이 바뀌었을 때 쓴다. */
  function resend() {
    if (latest.current.sent !== null) {
      send(latest.current.sent, latest.current.answers)
    }
  }

  /** 저장하거나 저장을 취소해서 저장된 기록이 바뀌었을 때, 결과를 다시 비교한다. */
  function compareAgain() {
    setSaved(null)
    if (result !== null) {
      resend()
    }
  }

  // 결과를 본 뒤에 로그인했으면 저장된 기록과 비교한 결과를 다시 받는다.
  const stale = session.status === 'signedIn' && result !== null && result.signIns !== session.signIns
  const { isPending, isError } = request
  useEffect(() => {
    if (stale && sent !== null && !isPending && !isError) {
      post(sent, answers)
    }
  })

  function setContent(content: string) {
    // 메모를 고치면 줄 번호가 달라질 수 있다.
    setLineToEdit(null)
    setMemos((current) =>
      current.map((memo) => (memo.documentId === active.documentId ? { ...memo, content } : memo)),
    )
  }

  function addMemos(files: { fileName: string; content: string }[]) {
    const added = files.map((file) => ({ ...file, documentId: `memo-${nextNumber.current++}` }))
    // 아직 아무것도 적지 않은 입력창은 파일로 바꾼다.
    setMemos((current) => [...current.filter((memo) => memo.content.trim() !== ''), ...added])
    setActiveId(added[0].documentId)
  }

  function removeMemo(documentId: string) {
    const left = memos.filter((memo) => memo.documentId !== documentId)
    const next = left.length > 0 ? left : [{ ...FIRST_MEMO, documentId: `memo-${nextNumber.current++}` }]
    setMemos(next)
    if (documentId === active.documentId) {
      setActiveId(next[0].documentId)
    }
  }

  function editLine(line: LineRef) {
    setActiveId(line.documentId)
    setLineToEdit(line)
  }

  function clear() {
    setMemos([{ ...FIRST_MEMO, documentId: `memo-${nextNumber.current++}` }])
    setSent(null)
    setAnswers({})
    setResult(null)
    setLineToEdit(null)
    setSaved(null)
    request.reset()
  }

  return {
    memos,
    active,
    documents,
    sent,
    answers,
    /** 지금 메모의 결과. 메모를 고쳤으면 다시 해석하기 전까지 없다. */
    result: preview,
    /** 저장된 기록과 비교한 결과가 지금 로그인의 것인지 */
    compared: session.status === 'signedIn' && result !== null && !stale,
    /** 메모를 고쳐서 다시 물어볼 답의 수 */
    answersToAskAgain:
      result === null || unchanged ? 0 : Object.keys(answers).length - Object.keys(reusableAnswers()).length,
    pending: request.isPending,
    error: request.isError ? request.error : null,
    resetError: request.reset,
    lineToEdit,
    savedCount:
      saved !== null && session.status === 'signedIn' && saved.signIns === session.signIns ? saved.count : null,
    setSavedCount: (count: number) => setSaved({ count, signIns: session.signIns }),
    setContent,
    setActiveId,
    addMemos,
    removeMemo,
    editLine,
    interpret,
    answer,
    resend,
    compareAgain,
    clear,
  }
}

function isSame(a: Document[], b: Document[]): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

export type ImportDraft = ReturnType<typeof useImportDraft>
