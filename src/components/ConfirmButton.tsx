import { useEffect, useRef, useState } from 'react'
import { buttonClass } from './button.ts'

type Props = {
  label: string
  /** 무엇이 바뀌는지 알리고 한 번 더 묻는 글 */
  question: string
  confirmLabel: string
  pending: boolean
  onConfirm: () => void
}

/** 되돌리기 어려운 동작 앞에서 그 자리에 한 번 더 묻는다. */
export default function ConfirmButton({ label, question, confirmLabel, pending, onConfirm }: Props) {
  const [asking, setAsking] = useState(false)
  const group = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (asking) {
      group.current?.focus()
    }
  }, [asking])

  if (!asking) {
    return (
      <button type="button" className={buttonClass('secondary', 'mt-4')} onClick={() => setAsking(true)}>
        {label}
      </button>
    )
  }
  return (
    <div
      ref={group}
      role="group"
      aria-label={question}
      tabIndex={-1}
      className="mt-4 rounded-3xl bg-tint p-5 outline-none"
    >
      <p>{question}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={buttonClass('danger')} disabled={pending} onClick={onConfirm}>
          {pending ? '처리하는 중' : confirmLabel}
        </button>
        <button type="button" className={buttonClass('secondary')} disabled={pending} onClick={() => setAsking(false)}>
          그만두기
        </button>
      </div>
    </div>
  )
}
