import type { Session } from '../../api/generated/model/index.ts'
import type { BodyPart } from '../../components/bodyParts.ts'
import BodyPartPicker from '../../components/BodyPartPicker.tsx'
import { sectionTitleClass } from '../../components/layout.ts'

/** 이름만으로 부위를 모르는 종목. 세트는 그대로 저장되고 부위별 통계에서만 따로 모인다. */
export default function UnknownBodyParts({ sessions, canSaveRules }: { sessions: Session[]; canSaveRules: boolean }) {
  const exercises = new Map<string, BodyPart | null>()
  for (const { name, standardName, bodyPart, titlePart } of sessions.flatMap((session) => session.exercises)) {
    const label = standardName ?? name
    if (bodyPart === null && (exercises.get(label) ?? null) === null) {
      exercises.set(label, titlePart)
    }
  }
  if (exercises.size === 0) {
    return null
  }
  return (
    <section aria-labelledby="parts-title">
      <h2 id="parts-title" className={sectionTitleClass}>
        부위를 모르는 종목 {exercises.size}개
      </h2>
      <p className="mt-2 text-muted">
        세트는 빠짐없이 기록하고, 부위별 통계에서만 따로 모읍니다.
        {canSaveRules ? ' 부위를 한 번 고르면 다음부터 그 부위에 넣습니다.' : ' 로그인하면 부위를 정할 수 있습니다.'}
      </p>
      <ul className="mt-4 space-y-4">
        {[...exercises].map(([name, suggestion]) => (
          <li key={name}>
            {canSaveRules ? <BodyPartPicker exercise={name} suggestion={suggestion} /> : <span className="font-bold">{name}</span>}
          </li>
        ))}
      </ul>
    </section>
  )
}
