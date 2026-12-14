# vortex:core/internal/callback/blocked/function [MACRO]
# Called by a guard line when macro_function is switched off: instead of dropping the call silently,
# the site is reported as a callback with module "macro_function".
# AI-assisted: written with Claude (Anthropic); see CREDITS.md.
#
# $(site) is a constant written by the guard line (a function path), never player input.
# The original macro value is NOT forwarded: it could carry player text, and putting that
# into a macro string is exactly what the toggle exists to stop.
#
# Handler example (listed in #vortex:callback/macro_function or #vortex:callback/dispatch):
#   execute if data storage vortex:callback top{id:"vortex:macro_function_blocked"} run function mypack:on_blocked
#   (the blocked function path is in vortex:callback stack[-1].site)
#
# RETURN 0: the guard call site must propagate this status with `return run function`;
# a plain `run function` would let the caller continue. All macro_function guard sites do this.

$data modify storage vortex:callback in set value {id:"vortex:macro_function_blocked",module:"macro_function",site:"$(site)"}
function vortex:core/internal/callback/run
return 0
