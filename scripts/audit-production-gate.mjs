/**
 * Independent production-audit gate with a narrow temporary allowlist.
 * Usage: node scripts/audit-production-gate.mjs | npm run audit:production:gate
 *
 * Does NOT replace npm run audit:production (that script stays strict).
 * High-severity GHSA set on the allowlisted package must equal the allowlist set exactly.
 * Fail closed on command/JSON/project errors — never treat as zero vulnerabilities.
 * Does not run audit fix, upgrade packages, or print env/secrets.
 */

import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const IS_WIN = process.platform === 'win32'
const AUDIT_REGISTRY = 'https://registry.npmjs.org/'
const ALLOWLIST_PATH = path.join(__dirname, 'audit-production-allowlist.json')

function log(msg) {
  process.stdout.write(`${msg}\n`)
}

function fail(message, code = 1) {
  log(`\n[audit:production:gate] FAILED: ${message}`)
  log('[audit:production:gate] result=FAILED')
  process.exit(code)
}

function assertDir(rel) {
  const abs = path.join(ROOT, rel)
  if (!fs.existsSync(abs) || !fs.statSync(abs).isDirectory()) {
    fail(`missing directory: ${rel} (fail closed)`)
  }
  return abs
}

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
    fail(`could not start npm: ${result.error.message} (fail closed)`)
  }
  if (result.signal) {
    fail(`npm killed by signal ${result.signal} (fail closed)`)
  }
  return {
    status: result.status === null ? 1 : result.status,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
  }
}

/** @param {string} id */
function normalizeGhsa(id) {
  return String(id || '')
    .trim()
    .toLowerCase()
}

/**
 * @param {unknown} via
 * @returns {{ id: string, severity: string, title: string, url: string }[]}
 */
function extractAdvisories(via) {
  if (!Array.isArray(via)) return []
  const out = []
  for (const item of via) {
    if (!item || typeof item !== 'object') continue
    const url = String(item.url || '')
    const m = url.match(/GHSA-[a-z0-9-]+/i)
    const ghsa = m ? normalizeGhsa(m[0]) : ''
    if (!ghsa) continue
    out.push({
      id: ghsa,
      severity: String(item.severity || '').toLowerCase(),
      title: String(item.title || ''),
      url,
    })
  }
  return out
}

/** @param {Iterable<string>} ids */
function sortedUnique(ids) {
  return [...new Set([...ids].map(normalizeGhsa).filter(Boolean))].sort()
}

/**
 * @param {string[]} actual
 * @param {string[]} expected
 */
function setsEqual(actual, expected) {
  if (actual.length !== expected.length) return false
  for (let i = 0; i < actual.length; i += 1) {
    if (actual[i] !== expected[i]) return false
  }
  return true
}

function loadAllowlist() {
  let raw
  try {
    raw = fs.readFileSync(ALLOWLIST_PATH, 'utf8')
  } catch (err) {
    fail(`cannot read allowlist: ${err instanceof Error ? err.message : String(err)}`)
  }

  let data
  try {
    data = JSON.parse(raw)
  } catch {
    fail('allowlist JSON parse failed (fail closed)')
  }

  if (!data || data.temporary !== true) {
    fail('allowlist.temporary must be true')
  }
  for (const field of ['owner', 'acceptedAt', 'reviewBy', 'trackingIssue']) {
    if (!data[field] || typeof data[field] !== 'string') {
      fail(`allowlist missing required metadata field: ${field}`)
    }
  }
  if (!Array.isArray(data.allowlist) || data.allowlist.length !== 1) {
    fail('allowlist must contain exactly one temporary package entry')
  }

  const entry = data.allowlist[0]
  if (!entry || entry.project !== 'miniapp' || entry.scope !== 'miniapp') {
    fail('allowlist entry project/scope must be miniapp')
  }
  if (entry.package !== 'vite') {
    fail('allowlist entry package must be vite')
  }
  if (entry.installedVersion !== '5.2.8') {
    fail('allowlist entry installedVersion must be 5.2.8')
  }
  if (!Array.isArray(entry.advisories) || entry.advisories.length < 1) {
    fail('allowlist entry must explicitly list advisories[]')
  }

  const expectedIds = sortedUnique(entry.advisories.map((a) => a && a.id))
  if (expectedIds.length !== entry.advisories.length) {
    fail('allowlist advisories[] contains empty or duplicate GHSA ids')
  }
  for (const a of entry.advisories) {
    if (!a.id || !/^ghsa-[a-z0-9-]+$/i.test(a.id)) {
      fail(`invalid advisory id in allowlist: ${a && a.id}`)
    }
    if (!a.url || !String(a.url).includes(a.id)) {
      fail(`advisory ${a.id} url must include the GHSA id`)
    }
  }

  // Reject legacy companion modeling
  if (entry.inseparableCompanionHighAdvisories) {
    fail('inseparableCompanionHighAdvisories is not allowed; list all GHSAs in advisories[]')
  }

  return { data, entry, expectedIds }
}

/**
 * @param {string} project
 * @param {string} cwd
 */
function auditProject(project, cwd) {
  const { status, stdout, stderr } = runNpm(cwd, [
    'audit',
    '--omit=dev',
    '--json',
    '--registry',
    AUDIT_REGISTRY,
  ])

  if (!stdout || !String(stdout).trim()) {
    fail(
      `${project}: empty npm audit stdout (exit=${status}; fail closed). stderr hint omitted if secrets risk.`,
    )
  }

  let report
  try {
    report = JSON.parse(stdout)
  } catch {
    const hint = (stderr || '').split('\n').slice(0, 3).join(' ').trim()
    fail(
      `${project}: npm audit JSON parse failed (exit=${status}; fail closed)${hint ? `: ${hint}` : ''}`,
    )
  }

  if (report && report.error && !report.metadata) {
    const code = report.error.code || 'AUDIT_ERROR'
    const summary = report.error.summary || report.message || code
    fail(`${project}: npm audit error: ${code} — ${summary} (fail closed)`)
  }

  if (!report.metadata || !report.metadata.vulnerabilities) {
    fail(`${project}: npm audit missing metadata.vulnerabilities (fail closed)`)
  }

  const counts = report.metadata.vulnerabilities

  /** @type {{ name: string, severity: string, range?: string, advisories: ReturnType<typeof extractAdvisories> }[]} */
  const findings = []
  const vulns = report.vulnerabilities
  if (!vulns || typeof vulns !== 'object') {
    // Zero vulns is only valid when counts are all zero
    const total =
      (counts.critical || 0) +
      (counts.high || 0) +
      (counts.moderate || 0) +
      (counts.low || 0) +
      (counts.info || 0)
    if (total !== 0) {
      fail(
        `${project}: vulnerabilities object missing but counts total=${total} (fail closed)`,
      )
    }
  } else {
    for (const [name, v] of Object.entries(vulns)) {
      if (!v || (v.severity !== 'high' && v.severity !== 'critical')) continue
      findings.push({
        name,
        severity: v.severity,
        range: v.range,
        advisories: extractAdvisories(v.via),
      })
    }
  }

  return { project, counts, findings, status }
}

function readInstalledViteVersion(miniappDir) {
  const pkgPath = path.join(miniappDir, 'package.json')
  const installedPath = path.join(miniappDir, 'node_modules', 'vite', 'package.json')

  let declared
  try {
    declared = JSON.parse(fs.readFileSync(pkgPath, 'utf8')).devDependencies?.vite
  } catch (err) {
    fail(`cannot read miniapp/package.json: ${err instanceof Error ? err.message : String(err)}`)
  }
  if (declared !== '5.2.8') {
    fail(`miniapp package.json vite must be exactly 5.2.8, got ${JSON.stringify(declared)}`)
  }

  let installed
  try {
    installed = JSON.parse(fs.readFileSync(installedPath, 'utf8')).version
  } catch (err) {
    fail(
      `cannot read installed vite version (node_modules missing?): ${err instanceof Error ? err.message : String(err)} (fail closed)`,
    )
  }
  if (installed !== '5.2.8') {
    fail(`installed vite version must be 5.2.8, got ${JSON.stringify(installed)}`)
  }
  return installed
}

function main() {
  log('[audit:production:gate] start')
  log(`[audit:production:gate] root=${ROOT}`)
  log(`[audit:production:gate] allowlist=${path.relative(ROOT, ALLOWLIST_PATH)}`)
  log(
    '[audit:production:gate] note: strict audit:production is unchanged; this gate requires exact GHSA set equality',
  )

  const { data: allowDoc, entry, expectedIds } = loadAllowlist()
  log(`[audit:production:gate] status=${allowDoc.status}`)
  log(`[audit:production:gate] temporary=${allowDoc.temporary}`)
  log(`[audit:production:gate] owner=${allowDoc.owner}`)
  log(`[audit:production:gate] acceptedAt=${allowDoc.acceptedAt}`)
  log(`[audit:production:gate] reviewBy=${allowDoc.reviewBy}`)
  log(`[audit:production:gate] trackingIssue=${allowDoc.trackingIssue}`)
  log(
    `[audit:production:gate] allowlistGHSAs=${expectedIds.join(',')}`,
  )

  const projects = allowDoc.rules?.projects
  if (!Array.isArray(projects) || projects.length === 0) {
    fail('allowlist.rules.projects missing (fail closed)')
  }
  for (const required of ['server', 'admin', 'miniapp']) {
    if (!projects.includes(required)) {
      fail(`allowlist.rules.projects missing required project: ${required}`)
    }
  }

  const miniappDir = assertDir('miniapp')
  const installedVite = readInstalledViteVersion(miniappDir)
  log(`[audit:production:gate] installed vite=${installedVite}`)

  const results = []
  for (const name of projects) {
    log(`\n[audit:production:gate] auditing ${name} (--omit=dev --json)`)
    const r = auditProject(name, assertDir(name))
    log(
      `[audit:production:gate] ${name} counts c=${r.counts.critical} h=${r.counts.high} m=${r.counts.moderate} l=${r.counts.low}`,
    )
    results.push(r)
  }

  if (results.length !== projects.length) {
    fail('audit project count mismatch (fail closed)')
  }

  let criticalTotal = 0
  let highPackageTotal = 0
  /** @type {{ project: string, name: string, severity: string, advisories: any[] }[]} */
  const blockingFindings = []

  for (const r of results) {
    criticalTotal += Number(r.counts.critical) || 0
    highPackageTotal += Number(r.counts.high) || 0
    for (const f of r.findings) {
      blockingFindings.push({ project: r.project, ...f })
    }
  }

  log(
    `\n[audit:production:gate] aggregate critical=${criticalTotal} highPackages=${highPackageTotal} (package count, not advisory count)`,
  )

  if (criticalTotal !== 0) {
    fail(`critical must be 0, got ${criticalTotal}`)
  }

  const expectedPkgCount = allowDoc.rules?.vulnerablePackageCountMustEqual ?? 1
  if (highPackageTotal !== expectedPkgCount) {
    fail(
      `vulnerable package count (aggregate high) must equal ${expectedPkgCount}, got ${highPackageTotal}`,
    )
  }

  if (blockingFindings.length !== 1) {
    fail(
      `expected exactly 1 high/critical package finding, got ${blockingFindings.length}: ${blockingFindings
        .map((f) => `${f.project}:${f.name}`)
        .join(', ')}`,
    )
  }

  const only = blockingFindings[0]
  if (only.project !== 'miniapp' || only.name !== 'vite') {
    fail(`only allowed residual is miniapp/vite; got ${only.project}/${only.name}`)
  }
  if (only.severity !== 'high') {
    fail(`allowlisted package must be high severity, got ${only.severity}`)
  }

  const actualHighIds = sortedUnique(
    only.advisories.filter((a) => a.severity === 'high').map((a) => a.id),
  )

  log(`[audit:production:gate] actualHighGHSAs=${actualHighIds.join(',') || '(none)'}`)
  log(`[audit:production:gate] expectedHighGHSAs=${expectedIds.join(',')}`)

  if (!setsEqual(actualHighIds, expectedIds)) {
    const missing = expectedIds.filter((id) => !actualHighIds.includes(id))
    const unexpected = actualHighIds.filter((id) => !expectedIds.includes(id))
    fail(
      `high GHSA set mismatch (must be exact equality). missing=[${missing.join(', ')}] unexpected=[${unexpected.join(', ')}] actual=[${actualHighIds.join(', ')}] expected=[${expectedIds.join(', ')}]`,
    )
  }

  log('\n[audit:production:gate] allowlist entry accepted:')
  log(`  project/scope: miniapp`)
  log(`  package: vite@${installedVite}`)
  log(`  vulnerablePackageCount: 1`)
  log(`  advisories (exact set): ${actualHighIds.join(', ')}`)
  log(`  blockingReason: ${entry.blockingReason}`)
  log('  compensatingControls:')
  for (const c of entry.compensatingControls || []) log(`    - ${c}`)
  log('  exitCriteria:')
  for (const c of entry.exitCriteria || []) log(`    - ${c}`)

  log(`\n[audit:production:gate] taskStatus=${allowDoc.status}`)
  log('[audit:production:gate] result=PASSED')
  process.exit(0)
}

try {
  main()
} catch (err) {
  const message = err instanceof Error ? err.message : String(err)
  fail(message)
}
