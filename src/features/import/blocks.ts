import type {
  LineRef,
  ParsedDocument,
  ParsedLine,
  PreviewResponse,
  Session,
  SetItem,
} from '../../api/generated/model/index.ts'

/** 줄 하나에서 읽은 종목과 세트 */
export type Reading = { name: string; standardName: string | null; sets: SetItem[] }

/** 날짜 줄과 그 아래 줄. 첫 날짜보다 앞에 있는 줄은 heading이 없는 묶음이 된다. */
export type Block = {
  heading: ParsedLine | null
  lines: ParsedLine[]
  /** 이 묶음의 줄에서 읽은 기록 */
  sessions: Session[]
}

export function lineKey(documentId: string, number: number): string {
  return `${documentId}:${number}`
}

export function readingsByLine(sessions: Session[]): Map<string, Reading[]> {
  const readings = new Map<string, Reading[]>()
  for (const { exercises } of sessions) {
    for (const { documentId, name, standardName, sets } of exercises) {
      for (const number of new Set(sets.map((set) => set.lineNumber))) {
        const key = lineKey(documentId, number)
        const lineSets = sets.filter((set) => set.lineNumber === number)
        readings.set(key, [...(readings.get(key) ?? []), { name, standardName, sets: lineSets }])
      }
    }
  }
  return readings
}

/** 백엔드가 날짜라고 알려준 줄을 기준으로 원문을 나눈다. 날짜를 여기서 읽지 않는다. */
export function splitBlocks(document: ParsedDocument, sessions: Session[]): Block[] {
  const sessionByLine = new Map<string, Session>()
  for (const session of sessions) {
    for (const exercise of session.exercises) {
      exercise.sets.forEach((set) => sessionByLine.set(lineKey(exercise.documentId, set.lineNumber), session))
    }
  }
  const blocks: Block[] = []
  for (const line of document.lines) {
    if (line.kind === 'DATE' || blocks.length === 0) {
      blocks.push({ heading: line.kind === 'DATE' ? line : null, lines: [], sessions: [] })
    }
    const block = blocks[blocks.length - 1]
    block.lines.push(line)
    const session = sessionByLine.get(lineKey(document.documentId, line.number))
    if (session !== undefined && !block.sessions.includes(session)) {
      block.sessions.push(session)
    }
  }
  return blocks
}

/** 확인할 줄이 남은 묶음에 있어 아직 저장할 수 없는 기록. 최종 확인은 저장할 때 서버가 한다. */
export function sessionsToReview(result: PreviewResponse): Set<string> {
  const blocks = result.documents.flatMap((document) => splitBlocks(document, result.sessions))
  return new Set(
    blocks
      .filter((block) => block.lines.some((line) => line.verdict === 'REVIEW'))
      .flatMap((block) => block.sessions.map((session) => session.sessionKey)),
  )
}

/**
 * 이 기록들을 저장할 때 빠지는 줄. 기록을 하나도 읽지 못한 날짜도 통째로 빠지므로 함께 센다.
 * 다른 날짜의 줄은 지금 저장하는 것과 상관없으므로 세지 않는다.
 */
export function linesLeftOut(result: PreviewResponse, sessionKeys: string[]): LineRef[] {
  return result.documents.flatMap((document) =>
    splitBlocks(document, result.sessions)
      .filter(({ sessions }) => sessions.length === 0 || sessions.some(({ sessionKey }) => sessionKeys.includes(sessionKey)))
      .flatMap((block) => block.lines)
      .filter((line) => line.verdict === 'UNPARSED' || line.verdict === 'REVIEW')
      .map((line) => ({ documentId: document.documentId, number: line.number })),
  )
}

export type SourceLine = LineRef & { text: string; heading: string | null }

/** 질문이 적용될 줄에 원문과 그 위의 날짜 줄을 붙인다. */
export function sourceLines(documents: ParsedDocument[]): (line: LineRef) => SourceLine {
  const found = new Map<string, SourceLine>()
  for (const document of documents) {
    let heading: string | null = null
    for (const line of document.lines) {
      if (line.kind === 'DATE') {
        heading = line.text
      }
      found.set(lineKey(document.documentId, line.number), {
        documentId: document.documentId,
        number: line.number,
        text: line.text,
        heading: line.kind === 'DATE' ? null : heading,
      })
    }
  }
  return (line) => found.get(lineKey(line.documentId, line.number)) ?? { ...line, text: '', heading: null }
}
