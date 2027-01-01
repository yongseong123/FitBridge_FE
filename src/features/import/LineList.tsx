import type { LineRef, ParsedDocument, ParsedLine, ParsedLineVerdict, Session } from '../../api/generated/model/index.ts'
import { textButtonClass } from '../../components/button.ts'
import { cn } from '../../components/cn.ts'
import { formatFullDate } from '../../components/date.ts'
import { sectionTitleClass } from '../../components/layout.ts'
import { describeSets, exerciseLabel } from '../../components/sets.ts'
import { lineKey, readingsByLine, splitBlocks, type Reading } from './blocks.ts'
import { lineId, VERDICT_LABEL } from './preview.ts'

type Props = {
  documents: ParsedDocument[]
  sessions: Session[]
  /** 메모가 여러 개일 때 구분할 이름 */
  nameOf: (documentId: string) => string
  onEditLine: (line: LineRef) => void
  onShowQuestion: (questionKey: string) => void
}

/** 원문의 모든 줄을 순서대로 보여주고, 어떻게 읽었는지 나란히 적는다. */
export default function LineList({ documents, sessions, nameOf, onEditLine, onShowQuestion }: Props) {
  const readings = readingsByLine(sessions)
  return (
    <section id="lines" aria-labelledby="lines-title">
      <h2 id="lines-title" className={sectionTitleClass}>
        원문과 읽은 결과
      </h2>
      {documents.map((document) => (
        <div key={document.documentId} className="paper mt-4 rounded-md px-3 py-6 md:px-6 md:py-8">
          {documents.length > 1 && <h3 className="mb-4 border-b-2 border-ink pb-3 text-lg font-bold">{nameOf(document.documentId)}</h3>}
          <ol>
            {splitBlocks(document, sessions).map((block) =>
              block.lines.map((line) => (
                <Row
                  key={line.number}
                  id={lineId({ documentId: document.documentId, number: line.number })}
                  line={line}
                  readings={readings.get(lineKey(document.documentId, line.number)) ?? []}
                  // 연도를 적지 않은 날짜를 몇 년으로 읽었는지 알 수 있게 한다.
                  date={line === block.heading ? (block.sessions[0]?.date ?? null) : null}
                  onEdit={() => onEditLine({ documentId: document.documentId, number: line.number })}
                  onShowQuestion={onShowQuestion}
                />
              )),
            )}
          </ol>
        </div>
      ))}
    </section>
  )
}

type RowProps = {
  id: string
  line: ParsedLine
  readings: Reading[]
  date: string | null
  onEdit: () => void
  onShowQuestion: (questionKey: string) => void
}

const MARK: Record<ParsedLineVerdict, string> = {
  READY: 'marker-line',
  REVIEW: 'marker-full',
  UNPARSED: 'marker-wavy',
  EXCLUDED: 'font-medium text-muted',
}

function Row({ id, line, readings, date, onEdit, onShowQuestion }: RowProps) {
  const { kind, leftOut, number, questionKey, reason, text, verdict } = line
  // 날짜로 읽은 줄은 묶음의 제목처럼 보여준다. 읽지 못한 날짜 줄은 다른 줄처럼 표시한다.
  const heading = kind === 'DATE' && verdict === 'READY'
  return (
    <li id={id} className={cn('flex gap-3 py-1.5 md:gap-4', heading && 'pt-9 first:pt-1.5')}>
      <span className="w-6 shrink-0 text-right text-sm leading-8 text-muted tabular-nums">{number}</span>
      <div className="min-w-0 flex-1 xl:grid xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] xl:gap-6">
        <p className="text-lg leading-8 font-bold tracking-tight whitespace-pre-wrap md:text-[1.375rem] md:leading-8">
          <span className={heading ? 'text-pen-blue' : MARK[verdict]}>{text}</span>
        </p>
        <div className="leading-6">
          {reason !== null ? (
            <p className="text-[0.95rem] text-muted xl:pt-1">
              <span className="font-bold text-ink">{VERDICT_LABEL[verdict]}</span> {reason.message}
            </p>
          ) : (
            readings.map((reading, index) => <ReadingText key={`${index}:${reading.name}`} reading={reading} />)
          )}
          {leftOut.length > 0 && (
            <p className="text-sm text-muted">저장하지 않는 말: {leftOut.join(', ')}</p>
          )}
          {date !== null && <p className="text-[0.95rem] text-muted xl:pt-1">{formatFullDate(date)}</p>}
          {verdict === 'UNPARSED' && (
            <button type="button" className={textButtonClass} onClick={onEdit}>
              이 줄 고치기
            </button>
          )}
          {verdict === 'EXCLUDED' && text.trim() !== '' && (
            <button type="button" className={cn(textButtonClass, 'text-sm')} onClick={onEdit}>
              기록이면 고치기
            </button>
          )}
          {verdict === 'REVIEW' && questionKey !== null && (
            <button type="button" className={textButtonClass} onClick={() => onShowQuestion(questionKey)}>
              질문에 답하기
            </button>
          )}
        </div>
      </div>
    </li>
  )
}

function ReadingText({ reading: { name, standardName, sets } }: { reading: Reading }) {
  return (
    <>
      <p className="font-pen text-[1.6rem] leading-8 text-pen-blue">
        {exerciseLabel(name, standardName)} {describeSets(sets)}
      </p>
      {sets.some((set) => set.resolvedBy === 'DEFAULT') && (
        <p className="text-sm text-muted">단위가 없어 kg으로 계산했습니다.</p>
      )}
      {sets.some((set) => set.resolvedBy === 'USER_RULE') && (
        <p className="text-sm text-muted">저장한 규칙으로 읽었습니다.</p>
      )}
    </>
  )
}
