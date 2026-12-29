import { useId, useRef } from 'react'
import type { ParsedLine, QuestionItem } from '../../api/generated/model/index.ts'
import { cn } from '../../components/cn.ts'

type Props = {
  questions: QuestionItem[]
  lines: ParsedLine[]
  answers: Record<string, string>
  onAnswer: (questionKey: string, choice: string | null) => void
}

const VISIBLE_LINES = 3

export default function QuestionList({ questions, lines, answers, onAnswer }: Props) {
  if (questions.length === 0) {
    return null
  }
  const textByNumber = new Map(lines.map((line) => [line.number, line.text]))
  const open = questions.filter((question) => answers[question.questionKey] === undefined).length
  return (
    <section aria-labelledby="questions" className="mb-10">
      <h2 id="questions" className="text-xl font-bold">
        {open === 0 ? '모두 확인했습니다' : `${open}가지만 확인해 주세요`}
      </h2>
      <p className="mt-1 text-sm text-muted">답하지 않은 줄은 합계에 넣지 않습니다. 답은 언제든 바꿀 수 있습니다.</p>
      <ul className="mt-4 space-y-4">
        {questions.map((question) => (
          <li key={question.questionKey}>
            <Question
              question={question}
              lines={question.lines.map(({ number }) => ({ number, text: textByNumber.get(number) ?? '' }))}
              selected={answers[question.questionKey] ?? null}
              onAnswer={(choice) => onAnswer(question.questionKey, choice)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}

type QuestionProps = {
  question: QuestionItem
  lines: { number: number; text: string }[]
  selected: string | null
  onAnswer: (choice: string | null) => void
}

function Question({ question, lines, selected, onAnswer }: QuestionProps) {
  const group = useRef<HTMLDivElement>(null)
  const id = useId()

  /** 누른 버튼이 사라지므로 키보드와 화면 낭독기가 이 질문에 머물게 한다. */
  function choose(choice: string | null) {
    onAnswer(choice)
    group.current?.focus()
  }

  return (
    <div
      ref={group}
      role="group"
      aria-labelledby={id}
      tabIndex={-1}
      className={cn(
        'rounded-md border-l-8 bg-paper p-4 outline-none',
        selected === null ? 'border-plate-yellow' : 'border-plate-blue',
      )}
    >
      <h3 id={id} className="text-lg font-bold">
        {question.message}
      </h3>
      {selected === null ? (
        <>
          <div className="mt-2 text-sm">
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
                className="min-h-12 rounded-md border border-line px-4 py-2 text-left font-medium active:bg-line/40"
                onClick={() => choose(choice.value)}
              >
                {choice.label}
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="mt-1 flex items-center justify-between gap-4">
          <p>
            {question.choices.find((choice) => choice.value === selected)?.label}
            <span className="text-sm text-muted"> ({lines.length}줄)</span>
          </p>
          <button type="button" className="min-h-11 shrink-0 text-sm underline" onClick={() => choose(null)}>
            답 바꾸기
          </button>
        </div>
      )}
    </div>
  )
}

function SourceLines({ lines }: { lines: { number: number; text: string }[] }) {
  return (
    <ul className="mt-1">
      {lines.map((line) => (
        <li key={line.number} className="flex gap-3 py-0.5">
          <span className="w-7 shrink-0 text-right text-muted tabular-nums">{line.number}</span>
          <span className="min-w-0 whitespace-pre-wrap">{line.text}</span>
        </li>
      ))}
    </ul>
  )
}
