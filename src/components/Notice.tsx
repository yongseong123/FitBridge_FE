import { CircleAlert, CircleCheck, Info } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from './cn.ts'

type Props = {
  tone: 'error' | 'done' | 'info'
  children: ReactNode
  className?: string
}

const ICON = { error: CircleAlert, done: CircleCheck, info: Info }
const ICON_COLOR = { error: 'text-danger', done: 'text-mint', info: 'text-muted' }

/** 동작의 결과를 알리는 글. 오류는 화면 낭독기가 바로 읽는다. */
export default function Notice({ tone, children, className }: Props) {
  const Icon = ICON[tone]
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cn('flex gap-3 rounded-2xl bg-tint px-4 py-3.5', className)}>
      <Icon aria-hidden size={20} className={cn('mt-0.5 shrink-0', ICON_COLOR[tone])} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
