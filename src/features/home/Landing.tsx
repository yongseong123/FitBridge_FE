import { ArrowRight } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { buttonClass } from '../../components/button.ts'
import { cn } from '../../components/cn.ts'
import { containerClass } from '../../components/layout.ts'
import PlateMonth from '../../components/PlateMonth.tsx'
import PlateRow from '../../components/PlateRow.tsx'

/** 소개에만 쓰는 만든 기록 */
const SAMPLE_WEEK = [
  { date: '2026-12-21', value: 4600 },
  { date: '2026-12-23', value: 3800 },
  { date: '2026-12-26', value: 8900 },
]

const SAMPLE_MONTH = [
  ['01', 5200], ['03', 3900], ['05', 7800], ['08', 4400], ['10', 4100], ['12', 8300], ['16', 2600],
  ['21', 4600], ['23', 3800], ['26', 8900], ['28', 5400], ['30', 4300],
].map(([day, value]) => ({ date: `2026-12-${day}`, value: Number(value) }))

const PROMISES = [
  { title: '메모 원문은 저장하지 않습니다', body: '해석하려고 서버로 보내지만 원문은 남기지 않습니다. 메모에서는 읽어 낸 기록만 저장합니다.' },
  { title: '빠진 줄을 숨기지 않습니다', body: '읽지 못했거나 합계에서 뺀 줄은 이유와 함께 그대로 보여줍니다.' },
  { title: '저장한 뒤에도 되돌립니다', body: '가져온 기록을 한 번에 취소할 수 있고, 언제든 CSV로 내려받을 수 있습니다.' },
]

const bandTitleClass = 'text-[clamp(2rem,5.2vw,4.25rem)] leading-[1.14] font-extrabold tracking-[-0.035em] text-balance'

/** 처음 온 사람에게 메모가 통계로 바뀌는 과정을 보여주는 메인페이지 */
export default function Landing() {
  return (
    <>
      <Hero />
      <ReadingDemo />
      <section
        aria-labelledby="month-title"
        className={cn(
          containerClass,
          'grid gap-12 py-20 md:py-32 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-20',
        )}
      >
        <div>
          <h2 id="month-title" className={bandTitleClass}>
            많이 든 날일수록 원판이 커집니다
          </h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-muted">
            한 주와 한 달의 볼륨, 세트, 횟수를 원판의 크기로 보여줍니다. 쉬어 간 주와 몰아서 한 주가 한눈에 보입니다.
          </p>
        </div>
        <PlateMonth label="예시: 12월 날짜별 볼륨" start="2026-12-01" end="2026-12-31" days={SAMPLE_MONTH} unit="kg" />
      </section>
      <section aria-label="약속" className={cn(containerClass, 'pb-20 md:pb-32')}>
        <dl>
          {PROMISES.map(({ title, body }) => (
            <div key={title} className="grid gap-2 border-t border-line py-8 md:grid-cols-2 md:gap-10 md:py-10">
              <dt className="text-2xl font-bold tracking-tight md:text-3xl">{title}</dt>
              <dd className="max-w-lg leading-relaxed text-muted md:text-lg">{body}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="bg-action text-on-action">
        <div
          className={cn(
            containerClass,
            'flex flex-col items-start gap-8 py-16 md:flex-row md:items-center md:justify-between md:py-24',
          )}
        >
          <h2 className={bandTitleClass}>지난주 메모부터 넣어 보세요</h2>
          <Link
            to="/memo"
            className={buttonClass(
              'light',
              'min-h-15 shrink-0 bg-page px-8 text-lg text-ink hover:bg-tint active:bg-tint',
            )}
          >
            메모 붙여넣기
          </Link>
        </div>
      </section>
    </>
  )
}

function Hero() {
  return (
    <section className="overflow-x-clip">
      <div className={cn(containerClass, 'relative pt-8 pb-12 md:pt-14 md:pb-16')}>
        <div className="lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-12">
          <div className="relative z-10">
            <h1 className="text-[clamp(2.6rem,6.6vw,5.75rem)] leading-[1.08] font-extrabold tracking-[-0.045em]">
              적던 대로 적고,
              <br />
              붙여넣기만 하세요
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted md:text-xl md:leading-relaxed">
              메모장에 쌓인 운동 기록을 그대로 읽어 한 주의 운동량으로 보여줍니다. 뜻이 애매한 표기만 물어봅니다.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Link to="/memo" className={buttonClass('primary', 'min-h-15 px-8 text-lg')}>
                메모 붙여넣기
                <ArrowRight aria-hidden size={20} />
              </Link>
              <span className="text-muted">로그인 없이 결과까지 볼 수 있습니다</span>
            </div>
          </div>
          <SampleMemo />
        </div>
        <PlateRow
          label="예시: 한 주의 날짜별 볼륨"
          days={SAMPLE_WEEK}
          unit="kg"
          rolling
          className="relative -mt-16 sm:-mt-24 lg:-mt-28"
        />
      </div>
    </section>
  )
}

/** 형광펜이 차례로 그어지는 메모. 아래쪽은 앞에 선 원판에 가려진다. */
function SampleMemo() {
  const lines: { text: string; mark: string }[] = [
    { text: '스쿼트 100kg 5회 5세트', mark: 'marker-line' },
    { text: '레그프레스 160kg 10회 4세트', mark: 'marker-line' },
    { text: '풀업 7/6/5', mark: 'marker-full' },
  ]
  return (
    <div className="paper mt-12 rotate-2 rounded-md px-6 pt-7 pb-28 shadow-[0_30px_60px_-20px_rgb(0_0_0/0.6)] sm:mx-auto sm:max-w-md lg:mx-0 lg:mt-3 lg:max-w-none lg:rotate-3 lg:px-9 lg:pb-52">
      <p className="font-bold text-pen-blue">2026-12-26 하체</p>
      {lines.map(({ text, mark }, index) => (
        <p key={text} className="mt-3 text-xl font-bold tracking-tight lg:text-[1.6rem]">
          <span className={cn(mark, 'animate-draw')} style={{ animationDelay: `${500 + index * 420}ms` }}>
            {text}
          </span>
        </p>
      ))}
      <p className="mt-1 font-pen text-2xl text-pen-blue lg:text-3xl">이건 세트별 횟수인가요?</p>
    </div>
  )
}

/** 백엔드가 실제로 이렇게 읽는다. 해석 규칙이 바뀌면 함께 고친다. */
const DEMO_ANSWERS = [
  { label: '세트별 횟수', reading: '7회, 6회, 5회', mark: 'marker-line' },
  { label: '세트별 중량', reading: '횟수가 없어 이 줄을 고쳐야 합니다', mark: 'marker-wavy' },
  { label: '기록하지 않음', reading: '이 줄은 뺐습니다', mark: 'text-muted' },
]

/** 메모를 읽는 방식을 실제 화면과 같은 표시로 보여준다. 질문은 직접 눌러 볼 수 있다. */
function ReadingDemo() {
  const [answer, setAnswer] = useState<(typeof DEMO_ANSWERS)[number] | null>(null)
  return (
    <section aria-labelledby="reading-title" className="paper relative">
      <div className={cn(containerClass, 'py-20 md:py-32')}>
        <h2 id="reading-title" className={bandTitleClass}>
          형광펜을 긋듯 한 줄씩 읽습니다
        </h2>
        <div className="mt-12 space-y-8 md:mt-16 md:space-y-10">
          <DemoLine note="벤치프레스로 읽었습니다">
            <span className="marker-line">벤치 65kg 8회 5세트</span>
          </DemoLine>
          <div>
            <DemoLine note={answer?.reading ?? '무엇을 적은 숫자인가요?'}>
              <span className={answer?.mark ?? 'marker-full'}>풀업 7/6/5</span>
            </DemoLine>
            <div role="group" aria-label="풀업 7/6/5의 뜻 골라 보기" className="mt-5 flex flex-wrap gap-2">
              {DEMO_ANSWERS.map((option) => (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={answer === option}
                  className={cn(
                    'min-h-12 rounded-full border-2 border-ink px-5 font-bold transition-colors hover:bg-tint',
                    answer === option && 'bg-ink text-page hover:bg-ink',
                  )}
                  onClick={() => setAnswer(option)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <DemoLine note="계획이라 기록에서 뺐습니다">
            <span className="text-muted">다음주 72.5kg 도전</span>
          </DemoLine>
          <DemoLine note="못 읽었습니다. 이 줄만 고치면 됩니다" tone="pink">
            <span className="marker-wavy">무슨 말인지 모르는 줄 99</span>
          </DemoLine>
        </div>
      </div>
    </section>
  )
}

function DemoLine({ note, tone = 'blue', children }: { note: string; tone?: 'blue' | 'pink'; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
      <p className="text-[clamp(1.6rem,4.4vw,3.4rem)] leading-tight font-extrabold tracking-[-0.035em]">{children}</p>
      <p
        aria-live="polite"
        className={cn(
          'font-pen text-[clamp(1.6rem,2.8vw,2.4rem)] leading-tight',
          tone === 'pink' ? 'text-pen-pink' : 'text-pen-blue',
        )}
      >
        {note}
      </p>
    </div>
  )
}
