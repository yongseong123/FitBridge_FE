import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Vitest 전역 함수를 켜지 않으면 Testing Library가 화면을 자동으로 정리하지 않는다.
afterEach(cleanup)
