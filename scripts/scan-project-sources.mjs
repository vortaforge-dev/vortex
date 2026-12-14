// Recursively discover the resource files that the Spyglass project must analyze.
// Any unreadable directory or symlink is fatal: a partial source tree is not a pass.
import { readdirSync } from 'node:fs'
import { join } from 'node:path'

const SOURCE_FILE = /\.(?:mcfunction|json|mcmeta)$/i
const SKIP_DIRS = new Set(['node_modules', '__pycache__'])

export function scanProjectSources(root, onFile) {
  let count = 0

  function scan(dir) {
    let entries
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error)
      throw new Error(`Cannot scan required project directory ${dir}: ${detail}`, { cause: error })
    }

    for (const entry of entries) {
      const path = join(dir, entry.name)
      if (entry.isSymbolicLink()) {
        throw new Error(`Refusing to skip symbolic link in project tree: ${path}`)
      }
      if (entry.isDirectory()) {
        if (entry.name.startsWith('.') || SKIP_DIRS.has(entry.name)) continue
        scan(path)
      } else if (entry.isFile() && !entry.name.startsWith('.') && SOURCE_FILE.test(entry.name)) {
        onFile(path)
        count++
      }
    }
  }

  scan(root)
  return count
}
