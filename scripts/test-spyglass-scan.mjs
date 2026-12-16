// Unit tests for the fail-closed project-source scanner used by Spyglass.
import assert from 'node:assert/strict'
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { scanProjectSources } from './scan-project-sources.mjs'

const base = mkdtempSync(join(tmpdir(), 'vortex-scan-test-'))
try {
  const root = join(base, 'pack')
  mkdirSync(join(root, 'data', 'vortex', 'function'), { recursive: true })
  mkdirSync(join(root, 'data', 'vortex', 'tags', 'function'), { recursive: true })
  mkdirSync(join(root, '.hidden'), { recursive: true })
  mkdirSync(join(root, 'node_modules', 'ignored'), { recursive: true })
  mkdirSync(join(root, '__pycache__'), { recursive: true })
  writeFileSync(join(root, 'pack.mcmeta'), '{}\n')
  writeFileSync(join(root, 'data', 'vortex', 'function', 'run.mcfunction'), 'say ok\n')
  writeFileSync(join(root, 'data', 'vortex', 'tags', 'function', 'load.json'), '{}\n')
  writeFileSync(join(root, 'README.md'), 'not a resource file\n')
  writeFileSync(join(root, '.ignored.json'), '{}\n')
  writeFileSync(join(root, '.hidden', 'ignored.json'), '{}\n')
  writeFileSync(join(root, 'node_modules', 'ignored', 'vendor.json'), '{}\n')
  writeFileSync(join(root, '__pycache__', 'ignored.json'), '{}\n')

  const discovered = []
  const count = scanProjectSources(root, (path) => discovered.push(path))
  assert.equal(count, 3, 'scanner must count every supported datapack source file')
  assert.equal(discovered.length, 3)
  assert.ok(discovered.some((path) => path.endsWith('run.mcfunction')))
  assert.ok(discovered.some((path) => path.endsWith('load.json')))
  assert.ok(discovered.some((path) => path.endsWith('pack.mcmeta')))

  const notDirectory = join(base, 'not-a-directory')
  writeFileSync(notDirectory, 'file')
  assert.throws(
    () => scanProjectSources(notDirectory, () => {}),
    /Cannot scan required project directory/,
    'a failed directory read must throw rather than silently return a partial scan',
  )

  const linkedRoot = join(base, 'linked-pack')
  mkdirSync(linkedRoot)
  writeFileSync(join(base, 'linked-source.json'), '{}\n')
  symlinkSync(join(base, 'linked-source.json'), join(linkedRoot, 'resource.json'))
  assert.throws(
    () => scanProjectSources(linkedRoot, () => {}),
    /Refusing to skip symbolic link/,
    'a source symlink must fail closed rather than disappear from the analysis',
  )

  console.log('Spyglass source scan tests passed: full count, read failures and symlinks fail closed')
} finally {
  rmSync(base, { recursive: true, force: true })
}
