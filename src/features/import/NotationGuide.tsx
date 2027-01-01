import { sectionTitleClass } from '../../components/layout.ts'

const EXAMPLES = [
  { memo: '벤치프레스 60kg 10회 3세트', mark: 'marker-line', reading: '60kg 10회를 세 세트로 읽습니다.' },
  { memo: '70kg 1회 실패', mark: 'marker-line', reading: '실패로 남기고 볼륨에서 뺍니다.' },
  { memo: '풀업 7/6/5', mark: 'marker-full', reading: '숫자의 뜻을 한 번 물어봅니다.' },
  { memo: '러닝 5km 30분', mark: 'marker-line', reading: '거리와 시간을 그대로 적습니다.' },
  { memo: '스쿼트 80kg 5회 RPE 8', mark: 'marker-line', reading: 'RPE 8은 저장하지 않는다고 알려드립니다.' },
  { memo: '다음주 72.5kg 도전', mark: 'text-muted', reading: '계획이라 기록에서 뺍니다.' },
]

/** 처음 온 사람이 무엇이 일어날지 알 수 있도록, 표기마다 어떻게 되는지 보여준다. */
export default function NotationGuide() {
  return (
    <aside aria-labelledby="notations" className="mt-14 lg:mt-2">
      <h2 id="notations" className={sectionTitleClass}>
        이렇게 읽습니다
      </h2>
      <dl className="paper mt-5 space-y-5 rounded-md px-6 py-6">
        {EXAMPLES.map(({ memo, mark, reading }) => (
          <div key={memo}>
            <dt className="text-lg font-bold tracking-tight">
              <span className={mark}>{memo}</span>
            </dt>
            <dd className="mt-0.5 font-pen text-[1.45rem] leading-tight text-pen-blue">{reading}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 leading-relaxed text-muted">
        날짜는 2026-12-21이나 12월 21일처럼 한 줄에 적어 주세요. 읽지 못한 줄도 지우지 않고 이유와 함께 보여줍니다.
      </p>
    </aside>
  )
}
