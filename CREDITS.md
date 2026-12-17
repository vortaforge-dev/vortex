# Credits

## AI involvement

Parts of this pack and its documentation were written or changed with AI assistance. This table records known areas. Some files carry an `AI-assisted` header marker; commit trailers are supplementary and are not a complete inventory of historical assistance.

| Change | Files | AI |
|---|---|---|
| Macro toggles (`macro_cmd`, `macro_function`) | `api/toggle/macro_*`, guard lines before `$$(cmd)` / `$function $(id)`, blocked-macro hooks via `core/internal/callback/run`, `core/config/*` | Claude (Anthropic) |
| Shared callback runner | `core/internal/callback/*`, `api/callback/*`, `tags/function/callback/*` | Claude (Anthropic) |
| Example datapack | `examples/vortex-example/*` | Claude (Anthropic) |
| Storage debug output | `systems/dbg/*`, converted `tellraw` lines | Claude (Anthropic) |
| Input rules | `api/input/validate/rule*`, `api/input/validate/_rule_*` | Claude (Anthropic) |
| Audit remediation: credits and compatibility clarifications | `CREDITS.md`, `README.md`, `COMPATIBILITY.md`, `vortex-dp-1.21.8/pack.mcmeta` | Arena.ai Agent Mode |

Static checks only (JSON validity, function and tag references). Not run in a game.
