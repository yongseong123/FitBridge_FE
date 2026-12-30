import { ChartColumn, History, House, NotebookPen, Settings } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { RESULT_VIEW } from './features/import/view.ts'
import SignInLink from './features/account/SignInLink.tsx'
import { useSession } from './features/account/useSession.ts'
import { cn } from './components/cn.ts'
import { containerClass } from './components/layout.ts'
import Plate from './components/Plate.tsx'

const MENU = [
  { to: '/', label: '홈', icon: House },
  { to: '/memo', label: '메모', icon: NotebookPen },
  { to: '/reports', label: '통계', icon: ChartColumn },
  { to: '/history', label: '이력', icon: History },
  { to: '/settings', label: '설정', icon: Settings },
]

type Props = {
  hasMemo: boolean
  /** 해석한 결과가 있으면 메모 메뉴가 보던 결과로 돌아간다. */
  hasResult: boolean
  children: ReactNode
}

/** 넓은 화면에서는 위쪽, 휴대폰에서는 아래쪽에 메뉴를 둔다. 메뉴는 로그인한 뒤에만 쓸모가 있다. */
export default function AppShell({ hasMemo, hasResult, children }: Props) {
  const { status } = useSession()
  const signedIn = status === 'signedIn'
  const stateFor = (to: string) => (to === '/memo' && hasResult ? RESULT_VIEW : undefined)
  return (
    <div className={cn('min-h-dvh', signedIn && 'pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0')}>
      <header className="sticky top-0 z-20 bg-page">
        <div className={cn(containerClass, 'flex h-16 items-center gap-2 md:gap-10')}>
          <Link to="/" className="flex min-h-11 items-center gap-2 font-display font-bold tracking-tight whitespace-nowrap">
            <Plate tone="heavy" className="w-6" />
            FitBridge
          </Link>
          {signedIn && (
            <nav aria-label="주 메뉴" className="ml-auto hidden gap-1 md:flex">
              {MENU.map(({ to, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  state={stateFor(to)}
                  className={({ isActive }) =>
                    cn(
                      'flex min-h-11 items-center rounded-2xl px-4 font-medium text-muted transition-colors hover:text-ink',
                      isActive && 'bg-raise font-bold text-ink',
                    )
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>
          )}
          {(status === 'signedOut' || status === 'unavailable') && (
            <SignInLink keepTab={hasMemo} className="ml-auto min-h-11 px-3 text-sm whitespace-nowrap sm:px-4" />
          )}
        </div>
      </header>
      <main>{children}</main>
      {signedIn && (
        <nav
          aria-label="주 메뉴"
          className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-page pb-[env(safe-area-inset-bottom)] md:hidden"
        >
          {MENU.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              state={stateFor(to)}
              className={({ isActive }) =>
                cn(
                  'flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted',
                  isActive && 'font-bold text-link',
                )
              }
            >
              <Icon aria-hidden size={22} />
              {label}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  )
}
