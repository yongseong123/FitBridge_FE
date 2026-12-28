// Claude가 작업을 끝내려 할 때 린트, 타입 검사, 테스트를 돌린다.
// 실패하면 오류를 Claude에게 돌려보내 한 번 더 고치게 하고, 그래도 실패하면 사용자에게 알리고 끝낸다.
import { execFileSync, spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { text } from 'node:stream/consumers'

const root = resolve(import.meta.dirname, '../..')
const checks = ['npm run --silent lint', 'npx --no-install tsc -b', 'npm test --silent']

const input = JSON.parse((await text(process.stdin)) || '{}')

const changed = execFileSync(
  'git',
  ['status', '--porcelain', '--untracked-files=all', '--', '.', ':!*.md'],
  { cwd: root, encoding: 'utf8' },
)
if (!changed.trim()) process.exit(0)

const run = (command) =>
  new Promise((done) => {
    const child = spawn(command, { cwd: root, shell: true, env: { ...process.env, NO_COLOR: '1' } })
    let output = ''
    child.stdout.on('data', (chunk) => (output += chunk))
    child.stderr.on('data', (chunk) => (output += chunk))
    child.on('close', (code) => done({ command, code, output }))
  })

const failed = (await Promise.all(checks.map(run))).filter(({ code }) => code !== 0)
if (failed.length === 0) process.exit(0)

if (input.stop_hook_active) {
  const names = failed.map(({ command }) => command).join(', ')
  console.log(JSON.stringify({ systemMessage: `자동 검사가 아직 실패합니다: ${names}` }))
  process.exit(0)
}

for (const { command, output } of failed) {
  console.error(`[실패] ${command}\n${output.trim().slice(-3000)}\n`)
}
process.exit(2)
