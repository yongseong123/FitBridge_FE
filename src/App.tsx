import { Link, Route, Routes } from 'react-router'
import ImportPage from './features/import/ImportPage.tsx'

function App() {
  return (
    <main className="mx-auto max-w-screen-sm px-4 pt-5 pb-16">
      <Routes>
        <Route index element={<ImportPage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </main>
  )
}

function NotFound() {
  return (
    <>
      <h1 className="text-2xl font-bold">없는 화면입니다</h1>
      <Link className="mt-4 inline-block underline" to="/">
        첫 화면으로 가기
      </Link>
    </>
  )
}

export default App
