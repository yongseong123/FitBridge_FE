type Props = {
  memo: string
  onChange: (memo: string) => void
  onSubmit: () => void
  pending: boolean
  error: string | null
}

const EXAMPLE = `예)
2026-12-21 가슴
벤치프레스 60kg 10회 3세트
풀업 7/6/5`

export default function MemoForm({ memo, onChange, onSubmit, pending, error }: Props) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (!pending) {
          onSubmit()
        }
      }}
    >
      <h1 className="text-2xl font-bold">
        <label htmlFor="memo">운동 메모를 붙여넣으세요</label>
      </h1>
      <p className="mt-2 text-muted">적던 방식 그대로 괜찮습니다. 뜻이 애매한 표기만 다시 물어봅니다.</p>
      <textarea
        id="memo"
        className="mt-5 block h-[45vh] min-h-60 w-full rounded-md border border-line bg-paper p-4 text-base leading-7 placeholder:text-muted"
        value={memo}
        onChange={(event) => onChange(event.target.value)}
        placeholder={EXAMPLE}
        aria-describedby="memo-notice"
        autoComplete="off"
        spellCheck={false}
      />
      <p id="memo-notice" className="mt-3 text-sm text-muted">
        버튼을 누르면 위에 적은 내용 전체를 서버로 보내 해석합니다. 서버에 저장하지 않습니다.
      </p>
      {error !== null && (
        <p role="alert" className="mt-4 border-l-8 border-plate-red bg-paper p-4">
          {error} 붙여넣은 메모는 그대로 있습니다.
        </p>
      )}
      <button
        type="submit"
        className="mt-4 min-h-12 w-full rounded-md bg-action px-5 text-lg font-bold text-white disabled:opacity-50"
        disabled={memo.trim() === ''}
        aria-disabled={pending}
      >
        {pending ? '해석하는 중' : '메모 해석하기'}
      </button>
    </form>
  )
}
