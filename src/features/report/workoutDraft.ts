import type {
  EditedExercise,
  EditedSet,
  EditedSetOutcome,
  EditedWeightUnit,
  SavedSessionItem,
  SavedSetItem,
} from '../../api/generated/model/index.ts'
import { describeSet, describeSets, exerciseLabel } from '../../components/sets.ts'

/** 고치는 중인 세트. 지우는 도중의 값도 있으므로 숫자를 글 그대로 둔다. */
export type SetDraft = {
  key: string
  /** 저장된 세트. 새로 더한 세트면 null */
  saved: SavedSetItem | null
  removed: boolean
  weight: string
  unit: EditedWeightUnit
  reps: string
  minutes: string
  seconds: string
  distance: string
  outcome: EditedSetOutcome
  warmup: boolean
}

export type ExerciseDraft = {
  /** 저장된 기록에서 몇 번째 종목인지. 1부터 센다. */
  position: number
  label: string
  sets: SetDraft[]
}

export function toDraft(session: SavedSessionItem): ExerciseDraft[] {
  return session.exercises.map((exercise, index) => ({
    position: index + 1,
    label: exerciseLabel(exercise.name, exercise.standardName),
    sets: exercise.sets.map((set, setIndex) => ({
      key: `saved-${setIndex + 1}`,
      saved: set,
      removed: false,
      weight: set.weight === null ? '' : String(set.weight.value),
      unit: set.weight?.unit ?? 'KG',
      reps: toText(set.reps),
      minutes: set.durationSeconds === null || set.durationSeconds < 60 ? '' : String(Math.floor(set.durationSeconds / 60)),
      seconds: set.durationSeconds === null || set.durationSeconds % 60 === 0 ? '' : String(set.durationSeconds % 60),
      distance: toText(set.distanceMeters),
      outcome: set.outcome,
      warmup: set.warmup,
    })),
  }))
}

function toText(value: number | null): string {
  return value === null ? '' : String(value)
}

/** 마지막 세트와 같은 값으로 시작하는 새 세트 */
export function addedSet(sets: SetDraft[]): SetDraft {
  const last = sets.findLast((set) => !set.removed) ?? sets[sets.length - 1]
  return { ...last, key: `added-${crypto.randomUUID()}`, saved: null, removed: false }
}

/** 저장된 세트는 되돌릴 수 있게 지웠다고만 표시하고, 새로 더한 세트는 바로 뺀다. */
export function removeSet(sets: SetDraft[], key: string): SetDraft[] {
  return sets.flatMap((set) => (set.key !== key ? [set] : set.saved === null ? [] : [{ ...set, removed: true }]))
}

/** 세트에 저장할 수 없는 값이 있으면 그 이유. 범위는 백엔드와 같다. */
export function problemOf(set: SetDraft): string | null {
  const texts = [set.weight, set.reps, set.minutes, set.seconds, set.distance].map((text) => text.trim())
  const [weight, reps, minutes, seconds, distance] = texts
  if (weight !== '' && (!/^\d+(\.\d{1,3})?$/.test(weight) || Number(weight) > 1000)) {
    return '중량은 0부터 1,000까지, 소수 셋째 자리까지 적을 수 있습니다.'
  }
  if ([reps, minutes, seconds, distance].some((text) => text !== '' && !/^\d+$/.test(text))) {
    return '횟수, 시간, 거리는 0이나 양의 정수로 적어 주세요.'
  }
  const { reps: count, durationSeconds, distanceMeters } = toEditedSet(set)
  if (count === null && durationSeconds === null && distanceMeters === null) {
    return '횟수, 시간, 거리 가운데 하나는 적어 주세요.'
  }
  if (count !== null && (count > 1000 || (count === 0 && set.outcome !== 'FAILURE'))) {
    return count === 0 ? '0회는 실패한 세트에만 적을 수 있습니다.' : '횟수는 1,000까지 적을 수 있습니다.'
  }
  if (durationSeconds !== null && (durationSeconds < 1 || durationSeconds > 86_400)) {
    return '시간은 1초부터 24시간까지 적을 수 있습니다.'
  }
  if (distanceMeters !== null && (distanceMeters < 1 || distanceMeters > 1_000_000)) {
    return '거리는 1m부터 1,000km까지 적을 수 있습니다.'
  }
  return null
}

function toNumber(text: string): number | null {
  return text.trim() === '' ? null : Number(text)
}

export function toEditedSet(set: SetDraft): EditedSet {
  const weight = toNumber(set.weight)
  const minutes = toNumber(set.minutes)
  const seconds = toNumber(set.seconds)
  return {
    outcome: set.outcome,
    reps: toNumber(set.reps),
    durationSeconds: minutes === null && seconds === null ? null : (minutes ?? 0) * 60 + (seconds ?? 0),
    distanceMeters: toNumber(set.distance),
    weight: weight === null ? null : { value: weight, unit: set.unit },
    warmup: set.warmup,
  }
}

export function keptSets(exercise: ExerciseDraft): SetDraft[] {
  return exercise.sets.filter((set) => !set.removed)
}

/** 세트가 남은 종목만 보낸다. 빠진 종목은 백엔드가 지운다. */
export function toEditedExercises(exercises: ExerciseDraft[]): EditedExercise[] {
  return exercises
    .map((exercise) => ({ position: exercise.position, sets: keptSets(exercise).map(toEditedSet) }))
    .filter(({ sets }) => sets.length > 0)
}

export type DraftChange = {
  key: string
  exercise: string
  /** 몇 번째 세트인지, 더했는지 */
  place: string
  before: string | null
  after: string | null
}

/** 저장된 기록에서 달라진 것을 세트마다 적는다. 세트 번호는 저장된 순서다. */
export function changesOf(exercises: ExerciseDraft[]): DraftChange[] {
  return exercises.flatMap((exercise) => {
    if (keptSets(exercise).length === 0) {
      const saved = exercise.sets.flatMap((set) => set.saved ?? [])
      return [{ key: `${exercise.position}`, exercise: exercise.label, place: '종목 지움', before: describeSets(saved), after: null }]
    }
    return exercise.sets.flatMap((set, index) => {
      const before = set.saved === null ? null : describeSet(set.saved)
      const after = set.removed ? null : describeSet(toEditedSet(set))
      const place = set.saved === null ? '세트 추가' : `${index + 1}세트${set.removed ? ' 지움' : ''}`
      return before === after ? [] : [{ key: `${exercise.position}:${set.key}`, exercise: exercise.label, place, before, after }]
    })
  })
}
