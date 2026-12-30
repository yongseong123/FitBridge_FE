import { useMutation } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useState } from 'react'
import { apiFetchFile } from '../../api/client.ts'
import { getExportWorkoutsUrl } from '../../api/generated/endpoints/index.ts'
import { buttonClass, inputClass } from '../../components/button.ts'
import { addDays, isDate } from '../../components/date.ts'
import { sectionTitleClass } from '../../components/layout.ts'
import Notice from '../../components/Notice.tsx'

/** 백엔드가 한 번에 내보내는 최대 일수 */
const MAX_DAYS = 366

/** 기간을 골라 저장한 기록을 CSV로 받는다. 생성된 함수는 JSON만 읽어서 주소만 가져다 쓴다. */
export default function CsvExport(period: { from: string; to: string }) {
  const [from, setFrom] = useState(period.from)
  const [to, setTo] = useState(period.to)
  const file = useMutation({
    mutationFn: () => apiFetchFile(getExportWorkoutsUrl({ from, to })),
    onSuccess: (blob) => download(blob, `fitbridge_${from}_${to}.csv`),
  })
  const problem =
    !isDate(from) || !isDate(to)
      ? '시작일과 종료일을 모두 골라 주세요.'
      : from > to
        ? '종료일이 시작일보다 빠릅니다.'
        : to >= addDays(from, MAX_DAYS)
          ? `한 번에 ${MAX_DAYS}일까지 받을 수 있습니다.`
          : null

  return (
    <section aria-labelledby="export-title" className="mt-16">
      <h2 id="export-title" className={sectionTitleClass}>
        CSV로 내보내기
      </h2>
      <p className="mt-2 text-muted">저장한 기록을 엑셀이나 구글 시트에서 열 수 있는 파일로 받습니다.</p>
      <form
        className="mt-4 grid grid-cols-2 items-end gap-3 sm:flex"
        onSubmit={(event) => {
          event.preventDefault()
          file.mutate()
        }}
      >
        <DateField label="시작일" value={from} onChange={setFrom} />
        <DateField label="종료일" value={to} onChange={setTo} />
        <button
          type="submit"
          className={buttonClass('secondary', 'col-span-2')}
          disabled={problem !== null || file.isPending}
        >
          <Download aria-hidden size={18} />
          {file.isPending ? '받는 중' : 'CSV 내려받기'}
        </button>
      </form>
      {problem !== null && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {problem}
        </p>
      )}
      {file.isError && (
        <Notice tone="error" className="mt-3">
          파일을 받지 못했습니다. 잠시 후 다시 시도해 주세요.
        </Notice>
      )}
    </section>
  )
}

function DateField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="min-w-0 text-sm font-medium">
      {label}
      <input
        type="date"
        className={inputClass}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  // 바로 지우면 내려받기를 시작하지 못하는 브라우저가 있다.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
