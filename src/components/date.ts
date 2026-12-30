/** 날짜는 모두 2026-12-21 형태의 글로 다룬다. 시간대에 따라 하루가 밀리지 않도록 계산은 UTC로 한다. */

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

function toUtc(date: string): Date {
  return new Date(`${date}T00:00:00Z`)
}

/** 사용자의 기기 시간대로 오늘 날짜를 만든다. */
export function today(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function isDate(text: string | null): text is string {
  return text !== null && /^\d{4}-\d{2}-\d{2}$/.test(text) && !Number.isNaN(toUtc(text).getTime())
}

export function addDays(date: string, days: number): string {
  const result = toUtc(date)
  result.setUTCDate(result.getUTCDate() + days)
  return result.toISOString().slice(0, 10)
}

/** 그 달 1일에서 months만큼 옮긴 달의 1일 */
export function addMonths(date: string, months: number): string {
  const result = toUtc(`${date.slice(0, 7)}-01`)
  result.setUTCMonth(result.getUTCMonth() + months)
  return result.toISOString().slice(0, 10)
}

/** 그 주의 월요일 */
export function monday(date: string): string {
  return addDays(date, -((toUtc(date).getUTCDay() + 6) % 7))
}

export function daysBetween(start: string, end: string): string[] {
  const days: string[] = []
  for (let date = start; date <= end; date = addDays(date, 1)) {
    days.push(date)
  }
  return days
}

export function weekday(date: string): string {
  return WEEKDAYS[toUtc(date).getUTCDay()]
}

/** 올해면 12월 21일, 다른 해면 2025년 12월 21일 */
export function formatDate(date: string, base = today()): string {
  const [year, month, day] = date.split('-').map(Number)
  const text = `${month}월 ${day}일`
  return date.slice(0, 4) === base.slice(0, 4) ? text : `${year}년 ${text}`
}

export function formatFullDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return `${year}년 ${month}월 ${day}일 (${weekday(date)})`
}

/** 2026년 12월 */
export function formatMonth(date: string): string {
  return `${date.slice(0, 4)}년 ${Number(date.slice(5, 7))}월`
}

export function formatPeriod(start: string, end: string): string {
  return `${formatDate(start)} ~ ${formatDate(end, start)}`
}
