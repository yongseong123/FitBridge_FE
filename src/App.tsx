import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, Outlet, Route, Routes, useLocation, useNavigate, useNavigationType } from 'react-router'
import { refreshSession } from './api/session.ts'
import AppShell from './AppShell.tsx'
import { buttonClass } from './components/button.ts'
import { cn } from './components/cn.ts'
import { containerClass, titleClass } from './components/layout.ts'
import Notice from './components/Notice.tsx'
import RequireLogin from './features/account/RequireLogin.tsx'
import { useLoginTabs } from './features/account/useLoginTabs.ts'
import { useSession } from './features/account/useSession.ts'
import HistoryPage from './features/history/HistoryPage.tsx'
import HomePage from './features/home/HomePage.tsx'
import ImportPage from './features/import/ImportPage.tsx'
import { useImportDraft } from './features/import/useImportDraft.ts'
import ReportsPage from './features/report/ReportsPage.tsx'
import SettingsPage from './features/settings/SettingsPage.tsx'

function App() {
  const session = useSession()
  const draft = useImportDraft(session)
  const hasMemo = draft.documents.length > 0
  const memoWaiting = useLoginTabs(session.status, hasMemo)
  const loginFailed = useLoginFailed()
  const queryClient = useQueryClient()
  const signedOut = session.status === 'signedOut'

  useEffect(() => {
    void refreshSession()
  }, [])

  useEffect(() => {
    // 로그인이 끝나면 앞사람의 기록을 남기지 않는다.
    if (signedOut) {
      queryClient.removeQueries()
    }
  }, [signedOut, queryClient])

  useScrollToTop()

  return (
    <AppShell hasMemo={hasMemo} hasResult={draft.result !== null}>
      {loginFailed && signedOut && (
        <div className={containerClass}>
          <Notice tone="error">Google 로그인을 마치지 못했습니다. 다시 로그인해 주세요.</Notice>
        </div>
      )}
      {memoWaiting && !hasMemo && (
        <div className={containerClass}>
          <Notice tone="done">
            로그인했습니다. 이 탭을 닫고 메모를 붙여넣은 탭으로 돌아가면 이어서 저장할 수 있습니다.
          </Notice>
        </div>
      )}
      <Routes>
        <Route index element={<HomePage />} />
        <Route element={<Page />}>
          <Route path="memo" element={<ImportPage draft={draft} />} />
          <Route
            path="reports"
            element={
              <RequireLogin hasMemo={hasMemo}>
                <ReportsPage onRecordsChanged={draft.compareAgain} />
              </RequireLogin>
            }
          />
          <Route
            path="history"
            element={
              <RequireLogin hasMemo={hasMemo}>
                <HistoryPage onRecordsChanged={draft.compareAgain} />
              </RequireLogin>
            }
          />
          <Route
            path="settings"
            element={
              <RequireLogin hasMemo={hasMemo}>
                <SettingsPage onLeave={draft.clear} />
              </RequireLogin>
            }
          />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </AppShell>
  )
}

/** 로그인에 실패하면 백엔드가 /?login=failed로 돌려보낸다. 새로고침하면 또 보이지 않게 주소에서는 지운다. */
function useLoginFailed(): boolean {
  const { search } = useLocation()
  const navigate = useNavigate()
  const [failed] = useState(() => new URLSearchParams(search).get('login') === 'failed')
  useEffect(() => {
    if (failed) {
      void navigate('/', { replace: true })
    }
  }, [failed, navigate])
  return failed
}

/** 다른 화면으로 가면 맨 위부터 보여준다. 뒤로 가기는 브라우저가 보던 자리로 돌려놓는다. */
function useScrollToTop() {
  const { key } = useLocation()
  const type = useNavigationType()
  useEffect(() => {
    if (type === 'PUSH') {
      window.scrollTo(0, 0)
    }
  }, [key, type])
}

/** 소개를 뺀 나머지 화면의 여백 */
function Page() {
  return (
    <div className={cn(containerClass, 'pt-8 pb-20 md:pt-12')}>
      <Outlet />
    </div>
  )
}

function NotFound() {
  return (
    <>
      <h1 className={titleClass}>없는 화면입니다</h1>
      <Link className={buttonClass('secondary', 'mt-6')} to="/">
        첫 화면으로 가기
      </Link>
    </>
  )
}

export default App
