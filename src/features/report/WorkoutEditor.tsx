import { useQueryClient } from '@tanstack/react-query'
import { Plus } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { ApiError } from '../../api/client.ts'
import { useDeleteWorkout, usePreviewWorkoutEdit, useUpdateWorkout } from '../../api/generated/endpoints/index.ts'
import type { EditPreview, SavedSessionItem } from '../../api/generated/model/index.ts'
import { buttonClass, textButtonClass } from '../../components/button.ts'
import { cn } from '../../components/cn.ts'
import ConfirmButton from '../../components/ConfirmButton.tsx'
import { formatFullDate } from '../../components/date.ts'
import Notice from '../../components/Notice.tsx'
import SetFields from './SetFields.tsx'
import {
  addedSet,
  changesOf,
  type DraftChange,
  type ExerciseDraft,
  keptSets,
  problemOf,
  removeSet,
  type SetDraft,
  toDraft,
  toEditedExercises,
} from './workoutDraft.ts'

type Props = {
  session: SavedSessionItem
  onClose: () => void
  onDone: (result: 'edited' | 'deleted') => void
}

/** 저장한 기록 하나를 고치거나 지운다. 바뀐 내용을 확인한 뒤 한 번에 저장한다. */
export default function WorkoutEditor({ session: latest, onClose, onDone }: Props) {
  // 고치는 동안 다른 곳에서 바뀐 기록을 덮어쓰지 않도록, 처음 본 내용과 버전을 끝까지 쓴다.
  const [session] = useState(latest)
  const [exercises, setExercises] = useState(() => toDraft(session))
  const [confirming, setConfirming] = useState(false)
  /** 응답을 받지 못해 같은 내용을 다시 보낼 때는 같은 번호를 써서 두 번 처리되지 않게 한다. */
  const lastRequest = useRef<{ content: string; requestId: string } | null>(null)
  const queryClient = useQueryClient()
  const finish = (result: 'edited' | 'deleted') => async () => {
    await queryClient.invalidateQueries()
    onDone(result)
  }
  const preview = usePreviewWorkoutEdit()
  const update = useUpdateWorkout({ mutation: { onSuccess: finish('edited') } })
  const remove = useDeleteWorkout({ mutation: { onSuccess: finish('deleted') } })

  const changes = changesOf(exercises)
  const edited = toEditedExercises(exercises)
  const invalid = exercises.flatMap(keptSets).some((set) => problemOf(set) !== null)
  const error = preview.error ?? update.error ?? remove.error
  const outdated = error instanceof ApiError && (error.code === 'WORKOUT_CHANGED' || error.code === 'NOT_FOUND')

  function change(position: number, sets: (sets: SetDraft[]) => SetDraft[]) {
    setExercises(exercises.map((exercise) => (exercise.position === position ? { ...exercise, sets: sets(exercise.sets) } : exercise)))
  }

  function requestId(content: unknown): string {
    const text = JSON.stringify(content)
    if (lastRequest.current?.content !== text) {
      lastRequest.current = { content: text, requestId: crypto.randomUUID() }
    }
    return lastRequest.current.requestId
  }

  function resetErrors() {
    preview.reset()
    update.reset()
    remove.reset()
  }

  function check() {
    resetErrors()
    if (edited.length === 0) {
      setConfirming(true)
      return
    }
    preview.mutate(
      { id: session.sessionId, data: { expectedVersion: session.version, exercises: edited } },
      { onSuccess: () => setConfirming(true) },
    )
  }

  function save() {
    resetErrors()
    if (edited.length === 0) {
      deleteAll()
      return
    }
    const data = { expectedVersion: session.version, exercises: edited }
    update.mutate({ id: session.sessionId, data, params: { requestId: requestId(data) } })
  }

  function deleteAll() {
    resetErrors()
    const params = { expectedVersion: session.version }
    remove.mutate({ id: session.sessionId, params: { ...params, requestId: requestId(params) } })
  }

  async function reload() {
    await queryClient.invalidateQueries()
    onClose()
  }

  const notice = error !== null && (
    <Notice tone="error" className="mt-4">
      <p>{errorMessage(error, preview.isError)}</p>
      {outdated && (
        <button type="button" className={textButtonClass} onClick={() => void reload()}>
          지금 기록 불러오기
        </button>
      )}
    </Notice>
  )

  if (confirming) {
    return (
      <Panel label={`${formatFullDate(session.date)} 바뀐 내용`}>
        {edited.length === 0 ? (
          <p>남은 종목이 없어 이 기록을 통째로 지웁니다.</p>
        ) : (
          <>
            <h4 className="font-bold">이렇게 바뀝니다</h4>
            <ChangeList changes={changes} />
            {preview.data !== undefined && <TotalsChange {...preview.data} />}
          </>
        )}
        <p className="mt-4 text-sm text-muted">저장한 뒤에도 이력에서 되돌릴 수 있습니다.</p>
        {notice}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            className={buttonClass(edited.length === 0 ? 'danger' : 'primary')}
            disabled={update.isPending || remove.isPending || outdated}
            onClick={save}
          >
            {update.isPending || remove.isPending ? '저장하는 중' : edited.length === 0 ? '기록 지우기' : '저장하기'}
          </button>
          <button
            type="button"
            className={buttonClass('secondary')}
            disabled={update.isPending || remove.isPending}
            onClick={() => {
              setConfirming(false)
              update.reset()
              remove.reset()
            }}
          >
            계속 고치기
          </button>
        </div>
      </Panel>
    )
  }

  return (
    <Panel label={`${formatFullDate(session.date)} 기록 고치기`}>
      <div className="space-y-8">
        {exercises.map((exercise) => (
          <Exercise
            key={exercise.position}
            exercise={exercise}
            onChange={(sets) => change(exercise.position, sets)}
          />
        ))}
      </div>
      {notice}
      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="button"
          className={buttonClass('primary')}
          disabled={changes.length === 0 || invalid || preview.isPending || remove.isPending || outdated}
          onClick={check}
        >
          {preview.isPending
            ? '확인하는 중'
            : changes.length === 0
              ? '아직 고친 것이 없습니다'
              : invalid
                ? '잘못 적은 세트가 있습니다'
                : '바뀐 내용 확인'}
        </button>
        <button type="button" className={buttonClass('secondary')} onClick={onClose}>
          고치지 않고 닫기
        </button>
      </div>
      <ConfirmButton
        label="이 기록 지우기"
        question={`${formatFullDate(session.date)} 기록을 통째로 지웁니다. 이력에서 되돌릴 수 있습니다. 계속할까요?`}
        confirmLabel="기록 지우기"
        pending={remove.isPending}
        onConfirm={deleteAll}
      />
    </Panel>
  )
}

/** 화면이 바뀐 것을 화면 낭독기와 키보드가 알 수 있게 열릴 때 초점을 옮긴다. */
function Panel({ label, children }: { label: string; children: ReactNode }) {
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // 내용이 짧아지면 앞부분이 위에 붙은 메뉴에 가리므로 맨 앞이 보이게 옮긴다.
    panel.current?.focus({ preventScroll: true })
    panel.current?.scrollIntoView({ block: 'start' })
  }, [label])
  return (
    <div ref={panel} role="group" aria-label={label} tabIndex={-1} className="mt-3 scroll-mt-28 outline-none md:mt-0">
      {children}
    </div>
  )
}

function Exercise({
  exercise,
  onChange,
}: {
  exercise: ExerciseDraft
  onChange: (sets: (sets: SetDraft[]) => SetDraft[]) => void
}) {
  const removed = keptSets(exercise).length === 0
  return (
    <section aria-label={exercise.label}>
      <div className="flex items-center justify-between gap-3 border-b border-line">
        <h4 className={cn('min-h-11 content-center font-bold', removed && 'text-muted line-through')}>{exercise.label}</h4>
        <button
          type="button"
          className={cn(textButtonClass, 'text-sm')}
          onClick={() =>
            onChange((sets) =>
              removed
                ? sets.map((set) => ({ ...set, removed: false }))
                : sets.filter((set) => set.saved !== null).map((set) => ({ ...set, removed: true })),
            )
          }
        >
          {removed ? '종목 되돌리기' : '종목 지우기'}
        </button>
      </div>
      {removed ? (
        <p className="mt-2 text-sm text-muted">저장하면 이 종목이 기록에서 없어집니다.</p>
      ) : (
        <>
          <div className="divide-y divide-line">
            {exercise.sets.map((set, index) => {
              const title = set.saved === null ? '새 세트' : `${index + 1}세트`
              return (
                <SetFields
                  key={set.key}
                  name={`${exercise.label} ${title}`}
                  title={title}
                  set={set}
                  onChange={(change) =>
                    onChange((sets) => sets.map((item) => (item.key === set.key ? { ...item, ...change } : item)))
                  }
                  onRemove={() => onChange((sets) => removeSet(sets, set.key))}
                />
              )
            })}
          </div>
          <button
            type="button"
            className={cn(textButtonClass, 'flex items-center gap-1.5')}
            onClick={() => onChange((sets) => [...sets, addedSet(sets)])}
          >
            <Plus aria-hidden size={18} />
            세트 추가
          </button>
        </>
      )}
    </section>
  )
}

function ChangeList({ changes }: { changes: DraftChange[] }) {
  return (
    <ul className="mt-3 space-y-2">
      {changes.map(({ key, exercise, place, before, after }) => (
        <li key={key}>
          <span className="font-medium">{exercise}</span> {place}: {before !== null && <del className="text-muted">{before}</del>}
          {before !== null && after !== null && ' → '}
          {after !== null && <ins className="no-underline">{after}</ins>}
        </li>
      ))}
    </ul>
  )
}

function TotalsChange({ before, after }: EditPreview) {
  const rows = [
    { label: '볼륨', from: before.volumeKg, to: after.volumeKg, unit: 'kg' },
    { label: '성공한 세트', from: before.successfulSets, to: after.successfulSets, unit: '세트' },
  ]
  return (
    <dl className="mt-4 rounded-2xl bg-tint px-4 py-3">
      {rows.map(({ label, from, to, unit }) => (
        <div key={label} className="flex flex-wrap gap-x-3">
          <dt className="text-muted">{label}</dt>
          <dd className="tabular-nums">
            {from === to
              ? `${to.toLocaleString('ko-KR')}${unit} 그대로`
              : `${from.toLocaleString('ko-KR')}${unit} → ${to.toLocaleString('ko-KR')}${unit}`}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function errorMessage(error: unknown, checking: boolean): string {
  switch (error instanceof ApiError ? error.code : null) {
    case 'WORKOUT_CHANGED':
    case 'NOT_FOUND':
      return '그사이 다른 곳에서 이 기록이 바뀌어 저장하지 않았습니다. 지금 기록을 불러온 뒤 다시 고쳐 주세요.'
    case 'VALIDATION_FAILED':
      return '저장할 수 없는 값이 있습니다. 적은 값을 확인해 주세요.'
    case 'TOO_MANY_SETS':
      return '한 기록에 넣을 수 있는 세트 수를 넘었습니다.'
    case 'UNAUTHENTICATED':
      return '로그인이 풀려 저장하지 않았습니다. 다시 로그인해 주세요.'
    default:
      return checking
        ? '바뀐 내용을 확인하지 못했습니다. 잠시 후 다시 눌러 주세요.'
        : '저장했는지 확인하지 못했습니다. 다시 눌러도 두 번 저장되지 않습니다.'
  }
}
