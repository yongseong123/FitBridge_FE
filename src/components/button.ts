import { cn } from './cn.ts'

const BASE =
  'inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 font-semibold transition-colors duration-150 disabled:opacity-45 aria-disabled:opacity-60'

const LOOKS = {
  primary: 'bg-action text-on-action hover:bg-action-press active:bg-action-press',
  secondary: 'border border-field hover:border-ink hover:bg-raise active:bg-raise',
  danger: 'border border-danger text-danger hover:bg-raise active:bg-raise',
  light: 'bg-ink text-page hover:bg-white active:bg-white',
}

/** 버튼과 버튼처럼 보이는 링크의 모양 */
export function buttonClass(look: keyof typeof LOOKS, className?: string): string {
  return cn(BASE, LOOKS[look], className)
}

/** 글 사이에 두는 작은 동작 */
export const textButtonClass = 'min-h-11 shrink-0 font-semibold text-link underline-offset-4 hover:underline'

/** 글이나 날짜를 적는 칸 */
export const inputClass =
  'mt-1.5 block min-h-12 w-full min-w-0 rounded-2xl border border-field bg-page px-4 text-base font-normal placeholder:text-muted'
