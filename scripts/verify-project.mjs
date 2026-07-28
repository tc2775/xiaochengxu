/**
 * Cross-platform project verify (Server → Admin → Miniapp).
 * Usage: node scripts/verify-project.mjs  |  npm run verify
 * Does not start servers, migrate DB, or print secrets.
 */

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const IS_WIN = process.platform === 'win32'

const stages = []

function log(msg) {
  process.stdout.write(`${msg}\n`)
}

function fail(message, code = 1) {
  log(`\n[verify] FAILED: ${message}`)
  log('[verify] result=FAILED')
  process.exit(code)
}

function hintPrismaLock(combinedOutput) {
  const text = String(combinedOutput || '')
  if (
    /EPERM/i.test(text) ||
    /operation not permitted/i.test(text) ||
    /query_engine-windows\.dll\.node/i.test(text)
  ) {
    log(
      '[verify] hint: Prisma Client files may be locked. Stop this project\'s NestJS (e.g. node dist/src/main.js on port 3000) and Admin Vite, then retry. Do not kill unrelated Node processes.',
    )
  }
}

/**
 * @param {string} stage
 * @param {string} cwd
 * @param {string} command
 * @param {string[]} args
 * @param {NodeJS.ProcessEnv} [extraEnv]
 */
function run(stage, cwd, command, args, extraEnv) {
  log(`\n[verify] stage=${stage}`)
  log(`[verify] cwd=${path.relative(ROOT, cwd) || '.'}`)
  log(`[verify] cmd=${command} ${args.join(' ')}`)

  const result = spawnSync(command, args, {
    cwd,
    env: { ...process.env, ...extraEnv },
    stdio: 'inherit',
    shell: IS_WIN,
    windowsHide: true,
  })

  if (result.error) {
    fail(`could not start "${command}": ${result.error.message}`)
  }

  const code = result.status ?? 1
  if (code !== 0) {
    hintPrismaLock('')
    // spawnSync with stdio inherit may not capture output; still show lock hint on generate stage
    if (stage.includes('prisma generate') || stage.includes('generate')) {
      hintPrismaLock('EPERM query_engine-windows.dll.node')
    }
    fail(`${stage} exited with code ${code}`, code)
  }

  stages.push(stage)
  log(`[verify] ok: ${stage}`)
}

function assertDir(rel) {
  const abs = path.join(ROOT, rel)
  if (!fs.existsSync(abs) || !fs.statSync(abs).isDirectory()) {
    fail(`missing directory: ${rel}`)
  }
  return abs
}

function main() {
  log('[verify] start')
  log(`[verify] root=${ROOT}`)
  log(`[verify] platform=${process.platform}`)

  const serverDir = assertDir('server')
  const adminDir = assertDir('admin')
  const miniappDir = assertDir('miniapp')

  // 1) Server
  run('server:prisma validate', serverDir, 'npx', ['prisma', 'validate'])
  run('server:prisma generate', serverDir, 'npx', ['prisma', 'generate'])
  run('server:build', serverDir, 'npm', ['run', 'build'])

  // 2) Admin
  run('admin:build', adminDir, 'npm', ['run', 'build'])

  // 3) Miniapp — production build needs HTTPS API base (from .env.production or placeholder)
  // Do not log the value.
  const miniEnv = {}
  if (!process.env.VITE_API_BASE_URL) {
    const envProd = path.join(miniappDir, '.env.production')
    if (!fs.existsSync(envProd)) {
      miniEnv.VITE_API_BASE_URL = 'https://YOUR_API_HOST/api'
    }
  }
  run('miniapp:type-check', miniappDir, 'npm', ['run', 'type-check'], miniEnv)
  run('miniapp:build:mp-weixin', miniappDir, 'npm', ['run', 'build:mp-weixin'], miniEnv)

  log('\n[verify] stages completed:')
  for (const s of stages) {
    log(`  - ${s}`)
  }
  log('[verify] result=PASSED')
  process.exit(0)
}

try {
  main()
} catch (err) {
  const message = err instanceof Error ? err.message : String(err)
  // Never dump err objects that might contain env
  fail(message)
}
