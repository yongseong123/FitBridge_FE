import { textButtonClass } from './button.ts'
import Notice from './Notice.tsx'

type Props = {
  isPending: boolean
  isError: boolean
  onRetry: () => void
}

/** 조회하는 동안과 실패했을 때의 안내. 성공했으면 아무것도 그리지 않는다. */
export default function QueryState({ isPending, isError, onRetry }: Props) {
  if (isError) {
    return (
      <Notice tone="error" className="mt-6">
        <p>불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>
        <button type="button" className={textButtonClass} onClick={onRetry}>
          다시 시도
        </button>
      </Notice>
    )
  }
  return isPending ? (
    <p role="status" className="mt-6 text-muted">
      불러오는 중입니다.
    </p>
  ) : null
}
