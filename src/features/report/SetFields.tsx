import { Trash2, Undo2 } from 'lucide-react'
import { type ReactNode, useId, useState } from 'react'
import type { EditedSetOutcome, EditedWeightUnit } from '../../api/generated/model/index.ts'
import { inputClass, textButtonClass } from '../../components/button.ts'
import { cn } from '../../components/cn.ts'
import { describeSet } from '../../components/sets.ts'
import { problemOf, type SetDraft } from './workoutDraft.ts'

type Props = {
  /** 화면 낭독기가 어느 종목의 세트인지 알 수 있게 읽는 이름. 예: 벤치 2세트 */
  name: string
  title: string
  set: SetDraft
  onChange: (change: Partial<SetDraft>) => void
  onRemove: () => void
}

const OUTCOMES: { value: EditedSetOutcome; label: string }[] = [
  { value: 'SUCCESS', label: '성공' },
  { value: 'FAILURE', label: '실패' },
  { value: 'UNKNOWN', label: '결과 모름' },
]

const fieldClass = cn(inputClass, 'mt-1 px-3 text-ink')

/** 세트 하나의 값을 고치는 칸. 자주 고치는 중량과 횟수만 먼저 보여준다. */
export default function SetFields({ name, title, set, onChange, onRemove }: Props) {
  const problemId = useId()
  const [open, setOpen] = useState(
    set.minutes !== '' || set.seconds !== '' || set.distance !== '' || set.outcome !== 'SUCCESS' || set.warmup,
  )
  if (set.removed) {
    return (
      <div role="group" aria-label={name} className="flex items-center justify-between gap-3 py-2 text-muted">
        <span>
          {title} <del>{set.saved !== null && describeSet(set.saved)}</del>
        </span>
        <button type="button" className={cn(textButtonClass, 'flex items-center gap-1.5')} onClick={() => onChange({ removed: false })}>
          <Undo2 aria-hidden size={16} />
          되돌리기
        </button>
      </div>
    )
  }
  const problem = problemOf(set)
  const text = (key: 'weight' | 'reps' | 'minutes' | 'seconds' | 'distance', label: string) => (
    <Field label={label}>
      <input
        type="text"
        inputMode={key === 'weight' ? 'decimal' : 'numeric'}
        autoComplete="off"
        className={fieldClass}
        aria-invalid={problem !== null}
        aria-describedby={problem === null ? undefined : problemId}
        value={set[key]}
        onChange={(event) => onChange({ [key]: event.target.value })}
      />
    </Field>
  )
  return (
    <div role="group" aria-label={name} className="py-3">
      <div className="flex items-center justify-between">
        <span className="font-medium">{title}</span>
        <div className="flex gap-2">
          <button type="button" aria-expanded={open} className={cn(textButtonClass, 'text-sm')} onClick={() => setOpen(!open)}>
            {open ? '접기' : '자세히'}
          </button>
          <button
            type="button"
            aria-label="세트 지우기"
            className="-mr-3 flex size-11 items-center justify-center rounded-2xl text-muted hover:bg-raise hover:text-ink"
            onClick={onRemove}
          >
            <Trash2 aria-hidden size={18} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {text('weight', '중량')}
        <Field label="단위">
          <select
            className={fieldClass}
            value={set.unit}
            onChange={(event) => onChange({ unit: event.target.value as EditedWeightUnit })}
          >
            <option value="KG">kg</option>
            <option value="LB">lb</option>
          </select>
        </Field>
        {text('reps', '횟수')}
      </div>
      {open && (
        <div className="mt-3 grid grid-cols-3 gap-2">
          {text('minutes', '시간(분)')}
          {text('seconds', '시간(초)')}
          {text('distance', '거리(m)')}
          <Field label="결과">
            <select
              className={fieldClass}
              value={set.outcome}
              onChange={(event) => onChange({ outcome: event.target.value as EditedSetOutcome })}
            >
              {OUTCOMES.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
          <label className="col-span-2 flex min-h-12 cursor-pointer items-center gap-3 self-end pl-2">
            <input
              type="checkbox"
              className="size-5 shrink-0 accent-action"
              checked={set.warmup}
              onChange={(event) => onChange({ warmup: event.target.checked })}
            />
            워밍업
          </label>
        </div>
      )}
      {problem !== null && (
        <p id={problemId} role="alert" className="mt-2 text-sm text-danger">
          {problem}
        </p>
      )}
    </div>
  )
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="min-w-0 text-sm text-muted">
      {label}
      {children}
    </label>
  )
}
