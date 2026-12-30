/** 메모 파일을 글로 읽는다. 윈도우 메모장이 저장하는 UTF-16과 예전 한글 형식(EUC-KR)도 읽는다. */
export async function readMemoFile(file: File): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder('utf-16le').decode(bytes)
  }
  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder('utf-16be').decode(bytes)
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('euc-kr').decode(bytes)
  }
}

export function isMemoFile(file: File): boolean {
  return /\.(txt|md|markdown)$/i.test(file.name)
}
