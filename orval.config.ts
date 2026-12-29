import { defineConfig } from 'orval'

// 실행 중인 백엔드의 API 문서로 타입과 호출 코드를 만든다. 만들어진 파일은 직접 고치지 않는다.
export default defineConfig({
  fitbridge: {
    input: 'http://localhost:8080/v3/api-docs',
    output: {
      mode: 'tags-split',
      target: 'src/api/generated/endpoints',
      schemas: 'src/api/generated/model',
      client: 'react-query',
      httpClient: 'fetch',
      clean: true,
      override: {
        mutator: { path: 'src/api/client.ts', name: 'apiFetch' },
        fetch: { includeHttpResponseReturnType: false },
      },
    },
  },
})
