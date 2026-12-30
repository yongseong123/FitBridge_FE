import { useId, useRef, useState } from 'react'
import type { LineRef, QuestionItem } from '../../api/generated/model/index.ts'
import { buttonClass, textButtonClass } from '../../components/button.ts'
import { cn } from '../../components/cn.ts'
import { sectionTitleClass } from '../../components/layout.ts'
import type { SourceLine } from './blocks.ts'
import { chosenAnswer, isApplied, questionId, type Answers } from './preview.ts'
import RuleButton from './RuleButton.tsx'

type Props = {
  questions: QuestionItem[]
  sourceOf: (line: LineRef) => SourceLine
  answers: Answers
  pending: boolean
  failed: boolean
  canSaveRules: boolean
  onAnswer: (questionKey: string, choice: string | null) => void
  onRetry: () => void
}

/** 한 번에 펼쳐 두는, 아직 답하지 않은 질문의 수 */
const VISIBLE_OPEN = 5
const VISIBLE_LINES = 3

export default function QuestionList({ questions, answers, ...props }: Props) {
  const [showAll, setShowAll] = useState(false)
  if (questions.length === 0) {
    return null
  }
  const openIndexes = questions.flatMap((question, index) => (question.selected === null ? [index] : []))
  const visible = showAll ? questions.length : (openIndexes[VISIBLE_OPEN] ?? questions.length)
  return (
    <section id="questions" aria-labelledby="questions-title" tabIndex={-1} className="outline-none">
      <h2 id="questions-title" className={sectionTitleClass}>
        {openIndexes.length === 0 ? '모두 확인했습니다' : `확인할 것이 ${openIndexes.length}개 있습니다`}
      </h2>
      <p className="mt-1 text-sm text-muted">{openIndexes.length > 0 && '답하지 않은 줄은 합계에 넣지 않습니다. '}답은 언제든 바꿀 수 있습니다.</p>
      <ul className="mt-4 space-y-3">
        {questions.slice(0, visible).map((question) => (
          <li key={question.questionKey}>
            <Question question={question} answers={answers} {...props} />
          </li>
        ))}
      </ul>
      {visible < questions.length && (
        <button type="button" className={buttonClass('secondary', 'mt-3 w-full')} onClick={() => setShowAll(true)}>
          나머지 질문 {questions.length - visible}개 더 보기
        </button>
      )}
    </section>
  )
}

type QuestionProps = Omit<Props, 'questions'> & { question: QuestionItem }

function Question({ question, sourceOf, answers, pending, failed, canSaveRules, onAnswer, onRetry }: QuestionProps) {
  const group = useRef<HTMLDivElement>(null)
  const id = useId()
  const [changing, setChanging] = useState(false)
  const chosen = chosenAnswer(question, answers)
  const applied = isApplied(question, answers)
  const open = changing || (chosen === null && applied)
  const lines = question.lines.map(sourceOf)

  /** 누른 버튼이 사라지므로 키보드와 화면 낭독기가 이 질문에 머물게 한다. */
  function choose(choice: string | null) {
    setChanging(false)
    if (choice !== chosen || !applied) {
      onAnswer(question.questionKey, choice)
    }
    group.current?.focus()
  }

  return (
    <div
      ref={group}
      id={questionId(question.questionKey)}
      role="group"
      aria-labelledby={id}
      tabIndex={-1}
      className={cn('rounded-3xl bg-tint p-5 outline-none', !applied && failed && 'ring-2 ring-danger')}
    >
      <h3 id={id} className="text-lg leading-snug font-bold">
        {question.message}
      </h3>
      {open ? (
        <>
          <div className="mt-1 text-sm">
            <p className="text-muted">이 답은 {lines.length}줄에 적용됩니다.</p>
            <SourceLines lines={lines.slice(0, VISIBLE_LINES)} />
            {lines.length > VISIBLE_LINES && (
              <details>
                <summary className="min-h-11 cursor-pointer content-center">
                  나머지 {lines.length - VISIBLE_LINES}줄 보기
                </summary>
                <SourceLines lines={lines.slice(VISIBLE_LINES)} />
              </details>
            )}
          </div>
          <div className="mt-3 grid gap-2">
            {question.choices.map((choice) => (
              <button
                key={choice.value}
                type="button"
                aria-pressed={choice.value === chosen}
                className={cn(
                  'min-h-13 rounded-2xl border border-field px-4 py-2 text-left font-semibold transition-colors hover:border-ink hover:bg-raise active:bg-raise',
                  choice.value === chosen && 'border-action bg-action text-on-action hover:border-action hover:bg-action-press',
                )}
                onClick={() => choose(choice.value)}
              >
                {choice.label}
              </button>
            ))}
          </div>
          {changing && (
            <div className="mt-1 flex gap-5 text-sm">
              <button type="button" className={textButtonClass} onClick={() => setChanging(false)}>
                그대로 두기
              </button>
              {answers[question.questionKey] !== undefined && (
                <button type="button" className={textButtonClass} onClick={() => choose(null)}>
                  답 지우기
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="mt-1 flex items-center justify-between gap-4">
            <p>
              {chosen === null ? '답을 지웠습니다' : question.choices.find((choice) => choice.value === chosen)?.label}
              <span className="text-sm text-muted"> ({lines.length}줄)</span>
            </p>
            <button type="button" className={cn(textButtonClass, 'text-sm')} onClick={() => setChanging(true)}>
              답 바꾸기
            </button>
          </div>
          {!applied && !failed && pending && <p className="text-sm text-muted">반영하는 중입니다.</p>}
          {!applied && failed && (
            <p role="alert" className="text-sm">
              <span className="font-bold text-danger">아직 반영하지 못했습니다.</span> 합계에 이 답이 들어 있지
              않습니다.{' '}
              <button type="button" className={textButtonClass} onClick={onRetry}>
                다시 시도
              </button>
            </p>
          )}
          {applied && question.selectedByRule && <p className="text-sm text-muted">저장한 규칙으로 골랐습니다.</p>}
          {applied && canSaveRules && !question.selectedByRule && chosen !== null && question.rule !== null && (
            <RuleButton scope={question.rule} choice={chosen} />
          )}
        </>
      )}
    </div>
  )
}

function SourceLines({ lines }: { lines: SourceLine[] }) {
  return (
    <ul className="paper mt-3 rounded-md px-4 py-3">
      {lines.map((line, index) => (
        <li key={`${line.documentId}:${line.number}`} className="py-0.5">
          {line.heading !== null && line.heading !== lines[index - 1]?.heading && (
            <p className="pt-1 font-bold text-pen-blue">{line.heading}</p>
          )}
          <p className="flex gap-2 text-base font-bold">
            <span className="w-6 shrink-0 text-right text-sm leading-6 font-normal text-muted tabular-nums">{line.number}</span>
            <span className="min-w-0 pl-1.5 whitespace-pre-wrap">
              <span className="marker-full">{line.text}</span>
            </span>
          </p>
        </li>
      ))}
    </ul>
  )
}
