// Static regression checks for callback cleanup, load initialization and macro guards.
// This does not replace an in-game test; it protects the source-level contract.
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const packRoots = ['vortex-dp', 'vortex-dp-1.21.8'].map((path) => join(repoRoot, path))

function read(root, relative) {
  return readFileSync(join(root, relative), 'utf8')
}

function functionFiles(root) {
  const base = join(root, 'data/vortex/function')
  const pending = [base]
  const files = []
  while (pending.length) {
    const dir = pending.pop()
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isSymbolicLink()) continue
      const path = join(dir, entry.name)
      if (entry.isDirectory()) pending.push(path)
      else if (entry.isFile() && entry.name.endsWith('.mcfunction')) files.push(path)
    }
  }
  return files
}

for (const root of packRoots) {
  const runner = read(root, 'data/vortex/function/core/internal/callback/run.mcfunction')
  const missingIdError = runner.indexOf('execute unless data storage vortex:callback in.id run function vortex:systems/dbg/err')
  const missingIdCleanup = runner.indexOf('execute unless data storage vortex:callback in.id run data remove storage vortex:callback in')
  const missingIdReturn = runner.indexOf('execute unless data storage vortex:callback in.id run return 0')
  assert.ok(missingIdError >= 0 && missingIdError < missingIdCleanup && missingIdCleanup < missingIdReturn,
    `${root}: missing-id path must log, clear in, then return`)
  assert.match(runner, /^#   4\. stack\[-1\]/m, `${root}: callback FLOW numbering must be sequential`)

  const setup = read(root, 'data/vortex/function/setup.mcfunction')
  for (const path of ['stack', 'top', 'in']) {
    assert.ok(setup.includes(`data remove storage vortex:callback ${path}`),
      `${root}: setup must clear callback ${path} after an interrupted handler`)
  }
  assert.ok(setup.indexOf('data remove storage vortex:callback stack') < setup.indexOf('function vortex:core/internal/load/main'),
    `${root}: callback recovery must run before load initialization`)

  const loadTag = JSON.parse(read(root, 'data/minecraft/tags/function/load.json'))
  assert.ok(loadTag.values.includes('vortex:setup'), `${root}: load tag must call vortex:setup`)
  const mainLoad = read(root, 'data/vortex/function/core/internal/load/main.mcfunction')
  const allLoad = read(root, 'data/vortex/function/core/internal/load/all.mcfunction')
  const scoreboards = read(root, 'data/vortex/function/core/internal/load/loader/scoreboards.mcfunction')
  assert.ok(mainLoad.includes('function vortex:core/internal/load/all'), `${root}: full loader must be reachable`)
  assert.ok(allLoad.includes('function vortex:core/internal/load/loader/scoreboards'), `${root}: scoreboard loader must run`)
  assert.ok(scoreboards.includes('scoreboard objectives add vortex.tmp dummy'), `${root}: vortex.tmp must be created on load`)

  for (const file of functionFiles(root)) {
    const text = readFileSync(file, 'utf8')
    const lines = text.split(/\r?\n/)
    const executableMacro = lines.some((line) => {
      const trimmed = line.trimStart()
      return trimmed.startsWith('$function ') || trimmed.startsWith('$$')
    })
    if (!executableMacro) continue

    if (text.includes('modules{macro_cmd:0b}')) {
      assert.match(text, /run return run function vortex:core\/internal\/callback\/blocked\/cmd/,
        `${file}: macro_cmd guard must propagate callback status out of the caller`)
    }
    if (text.includes('modules{macro_function:0b}')) {
      assert.match(text, /run return run function vortex:core\/internal\/callback\/blocked\/function/,
        `${file}: macro_function guard must propagate callback status out of the caller`)
    }
    for (const line of lines.filter((line) => line.includes('callback/blocked/'))) {
      assert.match(line, /run return run function/, `${file}: plain run function would not stop the protected caller`)
    }
  }
}

console.log('callback contract checks passed for both Vortex pack roots')
