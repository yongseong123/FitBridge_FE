import { type ReactNode, useId } from 'react'
import { cn } from '../../components/cn.ts'

type Props = {
  title: string
  /** 그래프만 보고 알 수 없는 기준 */
  note?: ReactNode
  className?: string
  children: ReactNode
}

/** 그래프 하나와 그 제목 */
export default function ChartSection({ title, note, className, children }: Props) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={cn('min-w-0', className)}>
      <h3 id={id} className="text-xl font-bold tracking-tight">
        {title}
      </h3>
      {note && <p className="mt-1 text-sm text-muted">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}
