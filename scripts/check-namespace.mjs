// Namespace discipline check for the Vortex datapack.
// Usage: node scripts/check-namespace.mjs [packRoot]   (default: vortex-dp)
//
// Every scoreboard objective, entity tag, team, bossbar and command storage
// this pack creates must live under the pack's own prefix — objectives and
// entity tags as `vortex.*`, storage/bossbar ids as `vortex:*` — otherwise
// two frameworks can create the same objective and silently corrupt each
// other's state. Lines with macro arguments ($(name)) are skipped: the name
// there is chosen by the caller, not by this pack. Comment lines are skipped
// too (they contain examples for other packs).
// Exit code 1 when a violation is found, 2 when the requested tree cannot be
// checked completely (missing/empty/unreadable data directory).
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'

const root = resolve(process.argv[2] ?? 'vortex-dp')
const dataDir = join(root, 'data')

const violations = []
const readErrors = []
const report = (file, line, kind, name) => violations.push(`${file}:${line}: ${kind} "${name}" is not vortex-prefixed`)

function* walk(dir) {
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		if (entry.isSymbolicLink()) continue
		const path = join(dir, entry.name)
		if (entry.isDirectory()) yield* walk(path)
		else if (entry.isFile()) yield path
	}
}

try {
	if (!statSync(dataDir).isDirectory()) throw new Error('not a directory')
} catch (error) {
	console.error(`Namespace check incomplete: cannot access data directory ${dataDir}: ${error.message}`)
	process.exit(2)
}

let files
try {
	files = [...walk(dataDir)]
} catch (error) {
	console.error(`Namespace check incomplete: cannot enumerate ${dataDir}: ${error.message}`)
	process.exit(2)
}
if (files.length === 0) {
	console.error(`Namespace check incomplete: no files found under ${dataDir}`)
	process.exit(2)
}

const OBJECTIVE_PREFIX = 'vortex.'
const NAMESPACE_PREFIX = 'vortex:'

for (const file of files) {
	const rel = file.replace(root + '/', '')
	let text
	try {
		text = readFileSync(file, 'utf8')
	} catch (error) {
		readErrors.push(`${file}: ${error.message}`)
		continue
	}
	if (file.endsWith('.mcfunction')) {
		text.split('\n').forEach((raw, i) => {
			const line = raw.trim()
			if (!line || line.startsWith('#') || line.includes('$(')) return
			const body = line.startsWith('$') ? line.slice(1) : line
			let m
			if ((m = body.match(/scoreboard objectives add (\S+)/))) {
				if (!m[1].startsWith(OBJECTIVE_PREFIX)) report(rel, i + 1, 'scoreboard objective', m[1])
			}
			if ((m = body.match(/\btag @\S+(?:\[[^\]]*\])? (?:add|remove) (\S+)/))) {
				if (!m[1].startsWith(OBJECTIVE_PREFIX)) report(rel, i + 1, 'entity tag', m[1])
			}
			if ((m = body.match(/\bteam add (\S+)/))) {
				if (!m[1].startsWith(OBJECTIVE_PREFIX)) report(rel, i + 1, 'team', m[1])
			}
			if ((m = body.match(/\bbossbar add (\S+)/))) {
				if (!m[1].startsWith(NAMESPACE_PREFIX)) report(rel, i + 1, 'bossbar', m[1])
			}
			for (const sm of body.matchAll(/\bstorage (\S+?:\S+)/g)) {
				if (!sm[1].startsWith(NAMESPACE_PREFIX)) report(rel, i + 1, 'storage', sm[1])
			}
		})
	} else if (file.endsWith('.json')) {
		// Objective names embedded in advancements/predicates.
		for (const m of text.matchAll(/"objective"\s*:\s*"([^"]+)"/g)) {
			if (!m[1].startsWith(OBJECTIVE_PREFIX)) {
				const line = text.slice(0, m.index).split('\n').length
				report(rel, line, 'scoreboard objective (json)', m[1])
			}
		}
	}
}

if (readErrors.length) {
	console.error(`Namespace check incomplete: ${readErrors.length} file(s) could not be read`)
	for (const error of readErrors) console.error(`  ${error}`)
}
if (violations.length) {
	console.error(`Namespace check failed: ${violations.length} violation(s) under ${root}`)
	for (const v of violations) console.error(`  ${v}`)
}
if (readErrors.length) process.exit(2)
if (violations.length) process.exit(1)
console.log(`Namespace check passed: all names under ${root} are vortex-prefixed`)
