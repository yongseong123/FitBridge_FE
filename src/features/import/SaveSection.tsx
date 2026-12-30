import { Link } from 'react-router'
import type { PreviewResponse } from '../../api/generated/model/index.ts'
import { textButtonClass } from '../../components/button.ts'
import { sectionTitleClass } from '../../components/layout.ts'
import Notice from '../../components/Notice.tsx'
import SignInLink from '../account/SignInLink.tsx'
import { useSession } from '../account/useSession.ts'
import SaveForm from './SaveForm.tsx'
import type { ImportDraft } from './useImportDraft.ts'

type Props = {
  draft: ImportDraft
  result: PreviewResponse
  onStartOver: () => void
}

export default function SaveSection({ draft, result, onStartOver }: Props) {
  const { status } = useSession()
  if (result.sessions.length === 0) {
    return null
  }
  // 지난 기록을 가져왔으면 이번 주 통계는 비어 있으므로, 가져온 마지막 날짜의 통계를 연다.
  const lastDate = result.sessions.map((session) => session.date).toSorted().at(-1)
  return (
    <section id="save" aria-labelledby="save-title">
      <h2 id="save-title" className={sectionTitleClass}>
        기록 저장
      </h2>
      {draft.savedCount !== null && (
        <Notice tone="done" className="mt-3">
          <p className="font-bold">기록 {draft.savedCount}개를 저장했습니다.</p>
          <p className="mt-1 flex flex-wrap gap-x-5">
            <Link to={`/reports?period=week&date=${lastDate}`} className={`${textButtonClass} content-center`}>
              통계 보기
            </Link>
            <button type="button" className={textButtonClass} onClick={onStartOver}>
              다른 메모 붙여넣기
            </button>
          </p>
        </Notice>
      )}
      {status === 'signedIn' ? (
        draft.compared ? (
          <SaveForm draft={draft} result={result} />
        ) : (
          <p className="mt-2 text-muted">
            {draft.error === null ? '저장된 기록과 비교하고 있습니다.' : '저장된 기록과 비교하지 못했습니다.'}
          </p>
        )
      ) : (
        <>
          <p className="mt-2 text-muted">로그인하면 기록을 저장하고 주간·월간 통계를 볼 수 있습니다.</p>
          <SignInLink keepTab className="mt-4 min-h-14 w-full" />
        </>
      )}
    </section>
  )
}
