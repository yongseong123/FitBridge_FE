import { FilePlus2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { buttonClass, textButtonClass } from '../../components/button.ts'
import { cn } from '../../components/cn.ts'
import { titleClass } from '../../components/layout.ts'
import Notice from '../../components/Notice.tsx'
import { isMemoFile, readMemoFile } from './files.ts'
import NotationGuide from './NotationGuide.tsx'
import { previewErrorMessage } from './preview.ts'
import { MAX_MEMOS, type ImportDraft } from './useImportDraft.ts'

type Props = {
  draft: ImportDraft
  onSubmit: () => void
  onShowResult: () => void
}

const PLACEHOLDER = `2026-12-21 가슴
벤치프레스 60kg 10회 3세트
풀업 7/6/5`

export default function MemoForm({ draft, onSubmit, onShowResult }: Props) {
  const { memos, active, documents, pending, lineToEdit } = draft
  const input = useRef<HTMLTextAreaElement>(null)
  const [fileMessage, setFileMessage] = useState<string | null>(null)

  useEffect(() => {
    if (lineToEdit !== null && input.current !== null) {
      selectLine(input.current, lineToEdit.number)
    }
  }, [lineToEdit])

  async function addFiles(files: File[]) {
    const memoFiles = files.filter(isMemoFile)
    const room = MAX_MEMOS - memos.filter((memo) => memo.content.trim() !== '').length
    const accepted = memoFiles.slice(0, Math.max(room, 0))
    const messages = [
      memoFiles.length < files.length && 'TXT와 MD 파일만 넣을 수 있습니다.',
      accepted.length < memoFiles.length &&
        `메모는 한 번에 ${MAX_MEMOS}개까지라 파일 ${memoFiles.length - accepted.length}개를 넣지 않았습니다.`,
    ].filter((message) => message !== false)
    setFileMessage(messages.length > 0 ? messages.join(' ') : null)
    if (accepted.length > 0) {
      let contents: string[]
      try {
        contents = await Promise.all(accepted.map(readMemoFile))
      } catch {
        setFileMessage('파일을 읽지 못했습니다. 파일이 그대로 있는지 확인하고 다시 넣어 주세요.')
        return
      }
      draft.addMemos(accepted.map((file, index) => ({ fileName: file.name, content: contents[index] })))
    }
  }

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-14">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (!pending) {
            onSubmit()
          }
        }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          // 글을 끌어다 놓는 것은 입력창이 처리하게 둔다.
          if (event.dataTransfer.files.length > 0) {
            event.preventDefault()
            void addFiles([...event.dataTransfer.files])
          }
        }}
      >
        <h1 className={titleClass}>
          <label htmlFor="memo">운동 메모를 붙여넣으세요</label>
        </h1>
        <p className="mt-3 text-lg text-muted">적던 방식 그대로 괜찮습니다. 뜻이 애매한 표기만 다시 물어봅니다.</p>
        <div className="paper mt-6 rounded-md shadow-[0_24px_48px_-24px_rgb(0_0_0/0.7)]">
          {(memos.length > 1 || active.fileName !== null) && (
            <ul aria-label="메모 목록" className="flex flex-wrap gap-2 px-4 pt-4 md:px-6">
              {memos.map((memo, index) => {
                const name = memo.fileName ?? (index === 0 ? '붙여넣은 메모' : `메모 ${index + 1}`)
                const current = memo.documentId === active.documentId
                return (
                  <li
                    key={memo.documentId}
                    className={cn('flex max-w-full items-center rounded-full border border-line', current && 'border-ink bg-tint')}
                  >
                    <button
                      type="button"
                      aria-current={current}
                      className={cn('min-h-11 truncate rounded-l-full pl-4 text-sm text-muted', current && 'font-bold text-ink')}
                      onClick={() => draft.setActiveId(memo.documentId)}
                    >
                      {name}
                    </button>
                    <button
                      type="button"
                      aria-label={`${name} 빼기`}
                      className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:text-ink"
                      onClick={() => draft.removeMemo(memo.documentId)}
                    >
                      <X aria-hidden size={16} />
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          <textarea
            ref={input}
            id="memo"
            className="block h-[42dvh] min-h-60 w-full rounded-md bg-transparent px-5 py-5 text-lg leading-9 font-medium placeholder:font-normal placeholder:text-muted md:px-7 md:text-xl md:leading-10 lg:h-[50dvh]"
            value={active.content}
            onChange={(event) => draft.setContent(event.target.value)}
            placeholder={PLACEHOLDER}
            aria-describedby="memo-notice"
            readOnly={pending}
            autoComplete="off"
            spellCheck={false}
          />
          <label
            className={cn(
              textButtonClass,
              'mx-3 mb-2 inline-flex cursor-pointer items-center gap-2 rounded px-2 has-focus-visible:outline-3 has-focus-visible:outline-link md:mx-5',
            )}
          >
            <FilePlus2 aria-hidden size={18} />
            TXT·MD 파일 넣기
            <input
              type="file"
              multiple
              accept=".txt,.md,.markdown,text/plain,text/markdown"
              className="sr-only"
              onChange={(event) => {
                void addFiles([...(event.target.files ?? [])])
                // 같은 파일을 다시 골라도 알 수 있게 비운다.
                event.target.value = ''
              }}
            />
          </label>
        </div>
        {fileMessage !== null && (
          <Notice tone="error" className="mt-3">
            {fileMessage}
          </Notice>
        )}
        {draft.answersToAskAgain > 0 && (
          <Notice tone="info" className="mt-3 text-sm">
            메모를 고쳐서, 특정 줄에만 적용한 답 {draft.answersToAskAgain}개는 다시 물어봅니다.
          </Notice>
        )}
        {draft.error !== null && (
          <Notice tone="error" className="mt-3">
            {previewErrorMessage(draft.error)} 붙여넣은 메모는 그대로 있습니다.
          </Notice>
        )}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <button
            type="submit"
            className={buttonClass('primary', 'min-h-15 flex-1 text-lg')}
            disabled={documents.length === 0}
            aria-disabled={pending}
          >
            {pending ? '해석하는 중' : '메모 해석하기'}
          </button>
          {draft.result !== null && (
            <button type="button" className={buttonClass('secondary', 'min-h-15')} onClick={onShowResult}>
              해석한 결과 보기
            </button>
          )}
        </div>
        <p id="memo-notice" className="mt-3 text-sm text-muted">
          버튼을 누르면 적은 내용 전체를 서버로 보내 해석합니다. 메모 원문은 서버에 저장하지 않습니다.
        </p>
      </form>
      <NotationGuide />
    </div>
  )
}

/** 결과 화면에서 고르겠다고 한 줄을 선택하고, 긴 메모에서도 보이게 스크롤한다. */
function selectLine(input: HTMLTextAreaElement, number: number) {
  // 백엔드가 줄을 나누는 기준(정규식 \R)과 같다.
  const breaks = [...input.value.matchAll(/\r\n|[\n\v\f\r\u0085\u2028\u2029]/g)]
  const previous = breaks[number - 2]
  const start = previous === undefined ? 0 : previous.index + previous[0].length
  const end = breaks[number - 1]?.index ?? input.value.length
  input.focus()
  input.setSelectionRange(start, end)
  const ratio = start / Math.max(input.value.length, 1)
  input.scrollTop = ratio * input.scrollHeight - input.clientHeight / 2
}
