/**
 * Production-only dependency audit (server → admin → miniapp).
 * Usage: node scripts/audit-production.mjs  |  npm run audit:production
 *
 * Runs: npm audit --omit=dev --audit-level=high
 * - critical / high → non-zero exit (blocks)
 * - moderate / low → logged only (does not block alone)
 * Does not run audit fix, upgrade packages, or print env/secrets.
 */

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const IS_WIN = process.platform === 'win32'

/** Projects audited in order */
const PROJECTS = ['server', 'admin', 'miniapp']

/** Prefer npmjs audit API; some mirrors (e.g. npmmirror) return NOT_IMPLEMENTED. */
const AUDIT_REGISTRY = 'https://registry.npmjs.org/'

function log(msg) {
  process.stdout.write(`${msg}\n`)
}

function fail(message, code = 1) {
  log(`\n[audit:production] FAILED: ${message}`)
  log('[audit:production] result=FAILED')
  process.exit(code)
}

function assertDir(rel) {
  const abs = path.join(ROOT, rel)
  if (!fs.existsSync(abs) || !fs.statSync(abs).isDirectory()) {
    fail(`missing directory: ${rel}`)
  }
  return abs
}

/**
 * @param {string} cwd
 * @param {string[]} args
 * @returns {{ status: number, stdout: string, stderr: string }}
 */
function runNpm(cwd, args) {
  const result = spawnSync('npm', args, {
    cwd,
    env: process.env,
    encoding: 'utf8',
    shell: IS_WIN,
    windowsHide: true,
    maxBuffer: 20 * 1024 * 1024,
  })
  if (result.error) {
    fail(`could not start npm: ${result.error.message}`)
  }
  return {
    status: result.status ?? 1,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
  }
}

/**
 * @param {unknown} via
 * @returns {string[]}
 */
function formatVia(via) {
  if (!Array.isArray(via)) return []
  const lines = []
  for (const item of via) {
    if (typeof item === 'string') {
      lines.push(`via ${item}`)
      continue
    }
    if (item && typeof item === 'object') {
      const name = item.name || 'advisory'
      const sev = item.severity || ''
      const title = item.title || ''
      const url = item.url || ''
      const range = item.range || ''
      lines.push(
        [
          `advisory ${name}`,
          sev && `(${sev})`,
          title && `: ${title}`,
          range && ` range=${range}`,
          url && ` ${url}`,
        ]
          .filter(Boolean)
          .join(''),
      )
    }
  }
  return lines
}

/**
 * @param {Record<string, any>} vulnerabilities
 * @param {'critical'|'high'} severity
 */
function reportBlocking(vulnerabilities, severity) {
  const entries = Object.entries(vulnerabilities || {}).filter(
    ([, v]) => v && v.severity === severity,
  )
  if (entries.length === 0) return

  log(`\n  --- ${severity.toUpperCase()} (blocking) ---`)
  for (const [name, v] of entries) {
    const direct = v.isDirect ? 'direct' : 'transitive'
    const range = v.range || ''
    const fixAvailable = v.fixAvailable
    log(`  package: ${name}`)
    log(`    severity: ${severity}`)
    log(`    dependency: ${direct}`)
    if (range) log(`    range: ${range}`)
    if (Array.isArray(v.effects) && v.effects.length) {
      log(`    effects: ${v.effects.join(', ')}`)
    }
    if (fixAvailable === true) {
      log('    fixAvailable: yes (not applied by this script)')
    } else if (fixAvailable && typeof fixAvailable === 'object') {
      const fn = fixAvailable.name || name
      const ver = fixAvailable.version || ''
      const breaking = fixAvailable.isSemVerMajor ? ' (major/breaking)' : ''
      log(`    fixAvailable: ${fn}@${ver}${breaking} (not applied by this script)`)
    } else {
      log('    fixAvailable: no/unknown')
    }
    for (const line of formatVia(v.via)) {
      log(`    ${line}`)
    }
    if (Array.isArray(v.nodes) && v.nodes.length) {
      log(`    nodes: ${v.nodes.slice(0, 8).join(', ')}${v.nodes.length > 8 ? ', …' : ''}`)
    }
  }
}

/**
 * @param {string} project
 * @param {string} cwd
 * @returns {{ project: string, ok: boolean, counts: object, status: number }}
 */
function auditProject(project, cwd) {
  log(`\n[audit:production] project=${project}`)
  log(`[audit:production] cwd=${path.relative(ROOT, cwd) || '.'}`)
  log(
    `[audit:production] cmd=npm audit --omit=dev --audit-level=high --registry ${AUDIT_REGISTRY}`,
  )

  // JSON for structured counts/chains; same omit/audit-level rules as the required command.
  const { status, stdout, stderr } = runNpm(cwd, [
    'audit',
    '--omit=dev',
    '--audit-level=high',
    '--json',
    '--registry',
    AUDIT_REGISTRY,
  ])

  let report
  try {
    report = JSON.parse(stdout)
  } catch {
    const hint = (stderr || stdout || '').split('\n').slice(0, 5).join(' ').trim()
    fail(
      `${project}: npm audit did not return JSON (${hint || `exit ${status}`}). Check registry/network; do not print env.`,
    )
  }

  if (report && report.error && !report.metadata) {
    const code = report.error.code || 'AUDIT_ERROR'
    const summary = report.error.summary || report.message || code
    fail(`${project}: npm audit error: ${code} — ${summary}`)
  }

  const counts = (report.metadata && report.metadata.vulnerabilities) || {
    info: 0,
    low: 0,
    moderate: 0,
    high: 0,
    critical: 0,
    total: 0,
  }

  log(
    `[audit:production] counts critical=${counts.critical} high=${counts.high} moderate=${counts.moderate} low=${counts.low} total=${counts.total}`,
  )

  const blocking = (counts.critical || 0) + (counts.high || 0)
  const soft = (counts.moderate || 0) + (counts.low || 0)

  if (soft > 0 && blocking === 0) {
    log(
      `[audit:production] note: ${soft} moderate/low production finding(s) recorded (non-blocking with --audit-level=high)`,
    )
  }

  if (blocking > 0) {
    reportBlocking(report.vulnerabilities, 'critical')
    reportBlocking(report.vulnerabilities, 'high')
    log(
      `[audit:production] ${project}: BLOCKED — ${blocking} critical/high production vulnerabilit${blocking === 1 ? 'y' : 'ies'}`,
    )
  } else {
    log(`[audit:production] ${project}: OK (no critical/high production vulnerabilities)`)
  }

  // Prefer severity counts over raw npm status (status can be non-zero for other reasons).
  const ok = blocking === 0
  if (!ok && status === 0) {
    log(`[audit:production] warn: npm exit was 0 but critical/high counts are non-zero`)
  }

  return { project, ok, counts, status }
}

function main() {
  log('[audit:production] start')
  log(`[audit:production] root=${ROOT}`)
  log(`[audit:production] platform=${process.platform}`)
  log('[audit:production] rules: omit=dev; fail on critical|high; moderate|low log-only; no audit fix')

  const results = []
  for (const name of PROJECTS) {
    results.push(auditProject(name, assertDir(name)))
  }

  log('\n[audit:production] summary:')
  let failed = 0
  for (const r of results) {
    const c = r.counts
    const mark = r.ok ? 'OK' : 'FAIL'
    log(
      `  - ${r.project}: ${mark} (c=${c.critical} h=${c.high} m=${c.moderate} l=${c.low})`,
    )
    if (!r.ok) failed += 1
  }

  if (failed > 0) {
    fail(`${failed} project(s) have critical/high production vulnerabilities`, 1)
  }

  log('[audit:production] result=PASSED')
  process.exit(0)
}

try {
  main()
} catch (err) {
  const message = err instanceof Error ? err.message : String(err)
  fail(message)
}
