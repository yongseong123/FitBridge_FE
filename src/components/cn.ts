import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** 조건부 클래스를 합치고, 겹치는 Tailwind 클래스는 뒤에 적은 것만 남긴다. */
export function cn(...classes: ClassValue[]) {
  return twMerge(clsx(classes))
}
