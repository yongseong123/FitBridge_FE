import { setupServer } from 'msw/node'

/** 테스트에서 백엔드 대신 응답하는 서버. 응답은 테스트마다 server.use로 정한다. */
export const server = setupServer()
