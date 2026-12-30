import { useState } from 'react'
import type { ExerciseWeights } from '../../api/generated/model/index.ts'
import { daysBetween, formatDate } from '../../components/date.ts'
import LineChart from './LineChart.tsx'

/** 자주 한 종목마다 그날 성공한 가장 무거운 중량을 잇는다. 종목끼리 견주는 그래프가 아니라서 눈금이 서로 다르다. */
export default function TopWeights({ exercises }: { exercises: ExerciseWeights[] }) {
  return (
    <ul className="grid gap-x-16 gap-y-10 sm:grid-cols-2">
      {exercises.map((exercise) => (
        <li key={exercise.name} className="min-w-0">
          <TopWeightChart exercise={exercise} />
        </li>
      ))}
    </ul>
  )
}

function TopWeightChart({ exercise: { name, days } }: { exercise: ExerciseWeights }) {
  const [selected, setSelected] = useState<number | null>(null)
  const active = selected ?? days.length - 1
  const day = days[active]
  const first = days[0].date
  const last = days[days.length - 1].date
  const span = daysBetween(first, last).length - 1
  const stops = days.map(({ date }) => (daysBetween(first, date).length - 1) / span)
  const weights = days.map(({ weightKg }) => weightKg)
  const text = `${formatDate(day.date)} ${day.weight.value.toLocaleString('ko-KR')}${day.weight.unit.toLowerCase()}`
  return (
    <>
      <h4 className="font-bold">{name}</h4>
      <p aria-hidden className="text-muted tabular-nums">
        {text}
      </p>
      <LineChart
        label={`${name} 최고 중량`}
        lines={[{ key: name, tone: 'main', points: days.map(({ weightKg }, index) => ({ x: stops[index], value: weightKg })) }]}
        scale={weightScale(Math.min(...weights), Math.max(...weights))}
        formatTick={(value) => `${value.toLocaleString('ko-KR')}kg`}
        stops={stops}
        active={active}
        activeText={text}
        onSelect={setSelected}
        dots
        ends={[formatDate(first), formatDate(last)]}
        className="mt-3 h-40"
      />
    </>
  )
}

/** 변화가 보이도록 0이 아니라 가장 가벼운 중량 아래에서 시작한다. */
function weightScale(min: number, max: number): number[] {
  const step = [5, 10, 20, 50, 100, 200, 500].find((size) => (max - min) / size <= 2) ?? 1000
  const bottom = Math.floor(min / step) * step
  const count = Math.max(Math.ceil((max - bottom) / step), 1)
  return Array.from({ length: count + 1 }, (_, index) => bottom + index * step)
}
