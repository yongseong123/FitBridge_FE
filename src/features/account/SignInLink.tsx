import { buttonClass } from '../../components/button.ts'

type Props = {
  /** 이 탭에 메모가 있으면 새 탭에서 로그인해 메모를 남긴다. */
  keepTab: boolean
  className?: string
}

/** 로그인 주소는 백엔드의 Spring Security가 처리해서 API 문서와 생성된 코드에 없다. */
export default function SignInLink({ keepTab, className }: Props) {
  return (
    <a
      href="/api/v1/auth/login/google"
      target={keepTab ? '_blank' : undefined}
      className={buttonClass('light', className)}
    >
      <GoogleLogo />
      Google로 로그인
      {keepTab && <span className="sr-only">(새 탭)</span>}
    </a>
  )
}

function GoogleLogo() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" width="18" height="18">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M47 24.6c0-1.6-.2-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.7 7.2l7.7 6C44.4 38 47 31.8 47 24.6z" />
      <path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-8-6.2a24 24 0 0 0 0 21.6l8-6.2z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.4-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" />
    </svg>
  )
}
