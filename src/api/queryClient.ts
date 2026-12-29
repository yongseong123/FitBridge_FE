import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './client.ts'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 4xx는 다시 보내도 결과가 같다. 서버가 막 켜지는 중일 수 있는 나머지 오류만 다시 시도한다.
      retry: (failureCount, error) =>
        failureCount < 3 && !(error instanceof ApiError && error.status < 500),
    },
  },
})
