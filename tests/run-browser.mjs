import { spawn } from 'node:child_process'
const fixture = spawn(process.execPath, ['tests/serve-browser.mjs'], { env: { ...process.env, AI_BROWSER_PORT: '0' }, stdio: ['ignore','pipe','inherit'] })
try {
  const port = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Test server did not start.')), 15000)
    fixture.once('error', error => { clearTimeout(timer); reject(error) })
    fixture.once('exit', code => { clearTimeout(timer); reject(new Error(`Test server exited: ${code}`)) })
    fixture.stdout.on('data', chunk => {
      const match = /port (\d+)/.exec(String(chunk))
      if (match) { clearTimeout(timer); resolve(match[1]) }
    })
  })
  const test = spawn(process.execPath, ['tests/browser-ai.mjs'], { env: { ...process.env, AI_BROWSER_URL: `http://127.0.0.1:${port}` }, stdio: 'inherit' })
  process.exitCode = await new Promise((resolve, reject) => { test.once('exit', code => resolve(code ?? 1)); test.once('error', reject) })
} finally { fixture.kill() }
