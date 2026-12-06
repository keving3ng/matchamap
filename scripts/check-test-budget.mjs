#!/usr/bin/env node
/**
 * Cheap guard against test-suite bloat (see "Testing rules" in CLAUDE.md).
 *
 * Fails when:
 *  - the number of test files, test cases or test-file lines exceeds
 *    scripts/test-budget.json (~10% headroom; raise it deliberately with --update
 *    and give the reason in the commit);
 *  - a test file lives outside the suites CI runs (frontend/src, backend/src);
 *  - a leftover backup/copy of a test file exists (*.test.ts.bak, *.orig, ...);
 *  - a test file imports no project code (it can only be testing itself).
 *
 * Usage: node scripts/check-test-budget.mjs [--update]
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(fileURLToPath(import.meta.url), '..', '..')
const budgetPath = join(root, 'scripts', 'test-budget.json')
const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', '.wrangler'])
const TEST_RE = /\.(test|spec)\.[cm]?[jt]sx?($|\.)/
const RUNNABLE_RE = /\.(test|spec)\.[cm]?[jt]sx?$/
const SUITE_ROOTS = ['frontend/src/', 'backend/src/']
const CASE_RE = /^\s*(?:it|test)(?:\.each\([\s\S]*?\))?(?:\.(?:only|skip|todo|concurrent))?\s*\(/gm
const PROJECT_IMPORT_RE = /from\s+['"](?:\.{1,2}\/|@\/|@matchamap\/)|import\(\s*['"](?:\.{1,2}\/|@\/)/

const walk = (dir, out = []) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue
    const full = join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out)
    else if (TEST_RE.test(entry.name)) out.push(full)
  }
  return out
}

const errors = []
let cases = 0
let lines = 0
const files = walk(root)

for (const file of files) {
  const rel = relative(root, file)
  if (!RUNNABLE_RE.test(rel)) {
    errors.push(`${rel}: stray copy of a test file — delete it (git keeps history)`)
    continue
  }
  if (!SUITE_ROOTS.some((r) => rel.startsWith(r))) {
    errors.push(`${rel}: test outside the suites CI runs (${SUITE_ROOTS.join(', ')})`)
  }
  const src = readFileSync(file, 'utf8')
  if (!PROJECT_IMPORT_RE.test(src)) {
    errors.push(`${rel}: imports no project code, so it cannot protect any behaviour`)
  }
  cases += (src.match(CASE_RE) ?? []).length
  lines += src.split('\n').length
}

const actual = { files: files.length, cases, lines }

if (process.argv.includes('--update')) {
  // ~10% headroom: small additions pass, a large jump forces a deliberate review.
  const budget = {
    files: actual.files + 3,
    cases: Math.ceil(actual.cases * 1.1),
    lines: Math.ceil(actual.lines * 1.1),
  }
  writeFileSync(budgetPath, JSON.stringify(budget, null, 2) + '\n')
  console.log('test budget updated:', budget, 'actual:', actual)
  process.exit(0)
}

const budget = JSON.parse(readFileSync(budgetPath, 'utf8'))
for (const key of ['files', 'cases', 'lines']) {
  if (actual[key] > budget[key]) {
    errors.push(
      `test ${key}: ${actual[key]} > budget ${budget[key]}. Remove redundant tests, or if the growth ` +
        `is justified run \`node scripts/check-test-budget.mjs --update\` and say why in the commit.`,
    )
  }
}

if (errors.length) {
  console.error('Test budget check failed:\n  - ' + errors.join('\n  - '))
  process.exit(1)
}
console.log(`test budget ok: ${JSON.stringify(actual)} <= ${JSON.stringify(budget)}`)
