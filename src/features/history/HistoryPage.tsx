import { useQueryClient } from '@tanstack/react-query'
import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ApiError } from '../../api/client.ts'
import { useGetImport, useGetImports, useUndoImport } from '../../api/generated/endpoints/index.ts'
import type { ImportItem, ImportResponse } from '../../api/generated/model/index.ts'
import { buttonClass } from '../../components/button.ts'
import ConfirmButton from '../../components/ConfirmButton.tsx'
import { formatFullDate } from '../../components/date.ts'
import { titleClass } from '../../components/layout.ts'
import Notice from '../../components/Notice.tsx'
import QueryState from '../../components/QueryState.tsx'

const TIME = new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeStyle: 'short' })

/** 저장한 가져오기를 최근 것부터 보여주고, 한 번에 되돌린다. */
export default function HistoryPage({ onRecordsChanged }: { onRecordsChanged: () => void }) {
  const imports = useGetImports()
  return (
    <div className="max-w-3xl">
      <h1 className={titleClass}>가져오기 이력</h1>
      <p className="mt-3 text-lg text-muted">잘못 저장했으면 그때 가져온 기록을 한 번에 취소할 수 있습니다.</p>
      <QueryState isPending={imports.isPending} isError={imports.isError} onRetry={() => void imports.refetch()} />
      {imports.isSuccess &&
        (imports.data.imports.length === 0 ? (
          <>
            <p className="mt-6">아직 저장한 기록이 없습니다.</p>
            <Link to="/memo" className={buttonClass('primary', 'mt-3')}>
              메모 붙여넣기
            </Link>
          </>
        ) : (
          <ul className="mt-10 border-t border-line">
            {imports.data.imports.map((item) => (
              <li key={item.importId} className="border-b border-line">
                <Import item={item} onRecordsChanged={onRecordsChanged} />
              </li>
            ))}
          </ul>
        ))}
    </div>
  )
}

function Import({ item, onRecordsChanged }: { item: ImportItem; onRecordsChanged: () => void }) {
  const [open, setOpen] = useState(false)
  return (
    <details className="group" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="flex min-h-20 cursor-pointer list-none items-center gap-4 py-4 [&::-webkit-details-marker]:hidden">
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold">{TIME.format(new Date(item.createdAt))}</h2>
          <p className="text-muted">기록 {item.changeCount}개</p>
        </div>
        {item.status === 'UNDONE' && <span className="rounded-full bg-tint px-3 py-1 text-sm font-medium text-muted">취소함</span>}
        <ChevronDown aria-hidden size={18} className="shrink-0 text-muted group-open:rotate-180" />
      </summary>
      {open && <ImportDetail importId={item.importId} onRecordsChanged={onRecordsChanged} />}
    </details>
  )
}

function ImportDetail({ importId, onRecordsChanged }: { importId: number; onRecordsChanged: () => void }) {
  const queryClient = useQueryClient()
  const detail = useGetImport(importId)
  const undo = useUndoImport({
    mutation: {
      onSuccess: onRecordsChanged,
      // 실패했으면 다른 곳에서 기록이 바뀐 것일 수 있어 다시 불러온다.
      onSettled: () => queryClient.invalidateQueries(),
    },
  })
  if (!detail.isSuccess) {
    return (
      <div className="pb-5">
        <QueryState isPending={detail.isPending} isError={detail.isError} onRetry={() => void detail.refetch()} />
      </div>
    )
  }
  return (
    <div className="pb-7">
      <Changes detail={detail.data} />
      {detail.data.undoable ? (
        <ConfirmButton
          label="이 가져오기 취소하기"
          question="추가한 기록은 지우고, 고친 기록은 가져오기 전으로 되돌립니다. 계속할까요?"
          confirmLabel="가져오기 취소하기"
          pending={undo.isPending}
          onConfirm={() => undo.mutate({ id: importId })}
        />
      ) : (
        detail.data.status === 'COMPLETED' && (
          <p className="mt-3 text-sm text-muted">
            이후에 고친 기록이 있어 취소할 수 없습니다. 나중에 한 가져오기부터 취소해 주세요.
          </p>
        )
      )}
      {undo.isError && (
        <Notice tone="error" className="mt-3">
          {undo.error instanceof ApiError && undo.error.code === 'IMPORT_CHANGED_LATER'
            ? '이후에 고친 기록이 있어 취소하지 않았습니다. 나중에 한 가져오기부터 취소해 주세요.'
            : '취소하지 못했습니다. 잠시 후 다시 시도해 주세요.'}
        </Notice>
      )}
    </div>
  )
}

function Changes({ detail }: { detail: ImportResponse }) {
  const undone = detail.status === 'UNDONE'
  return (
    <ul className="space-y-1.5">
      {detail.changes.map((change, index) => (
        // 취소한 기록은 번호가 없어질 수 있다.
        <li key={`${index}:${change.date}`} className="flex flex-wrap gap-x-3">
          <span>{formatFullDate(change.date)}</span>
          <span className="text-muted">
            {change.changeType === 'CREATED' ? '추가' : '고침'}
            {undone ? ' 취소' : change.changedLater ? ', 이후에 다시 바뀜' : ''}
          </span>
        </li>
      ))}
    </ul>
  )
}
