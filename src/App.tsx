import { Dumbbell } from 'lucide-react'
import { Link, Route, Routes } from 'react-router'

function App() {
  return (
    <main className="mx-auto max-w-screen-sm p-4">
      <Routes>
        <Route index element={<Home />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </main>
  )
}

function Home() {
  return (
    <h1 className="flex items-center gap-2 text-2xl font-bold">
      <Dumbbell aria-hidden />
      FitBridge
    </h1>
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
