// Regression tests for check-namespace.mjs. Uses temporary datapack roots only.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const checker = fileURLToPath(new URL('./check-namespace.mjs', import.meta.url))
const tempRoot = mkdtempSync(join(tmpdir(), 'vortex-namespace-test-'))
const run = (root) => spawnSync(process.execPath, [checker, root], {
	encoding: 'utf8',
	timeout: 10_000,
})

try {
	const missing = run(join(tempRoot, 'missing'))
	assert.equal(missing.status, 2, 'a missing pack root must fail closed')
	assert.match(missing.stderr, /Namespace check incomplete/)

	const emptyRoot = join(tempRoot, 'empty')
	mkdirSync(join(emptyRoot, 'data'), { recursive: true })
	const empty = run(emptyRoot)
	assert.equal(empty.status, 2, 'an empty data directory must fail closed')
	assert.match(empty.stderr, /no files found/)

	const validRoot = join(tempRoot, 'valid')
	const validFunction = join(validRoot, 'data/vortex/function/test.mcfunction')
	mkdirSync(join(validRoot, 'data/vortex/function'), { recursive: true })
	writeFileSync(validFunction, 'scoreboard objectives add vortex.test dummy\n')
	const valid = run(validRoot)
	assert.equal(valid.status, 0, valid.stderr)

	const invalidRoot = join(tempRoot, 'invalid')
	const invalidFunction = join(invalidRoot, 'data/vortex/function/test.mcfunction')
	mkdirSync(join(invalidRoot, 'data/vortex/function'), { recursive: true })
	writeFileSync(invalidFunction, 'scoreboard objectives add unprefixed dummy\n')
	const invalid = run(invalidRoot)
	assert.equal(invalid.status, 1, 'a namespace violation must fail')
	assert.match(invalid.stderr, /unprefixed/)

	console.log('Namespace checker regression tests passed')
} finally {
	rmSync(tempRoot, { recursive: true, force: true })
}
