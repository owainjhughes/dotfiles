// PreToolUse(Agent) hook: subagents must run on Sonnet, Haiku or Opus. A missing
// model inherits the parent (Fable), and a fork always inherits, so both
// are denied along with any explicit fable pick.
const ALLOWED = /sonnet|haiku|opus/i

let data = ''
process.stdin.on('data', (c) => (data += c))
process.stdin.on('end', () => {
  let input = {}
  try {
    input = JSON.parse(data).tool_input || {}
  } catch {}

  const model = input.model
  const fork = input.subagent_type === 'fork'
  if (!fork && model && ALLOWED.test(model)) return

  const why = fork
    ? 'subagent_type "fork" always inherits the parent model'
    : model
      ? `model "${model}" is not allowed`
      : 'no model given, so it would inherit the parent model'
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: `Subagent model gate: ${why}. Pass model: "sonnet", "haiku" or "opus" to every Agent call (~/.claude/hooks/agent-model-gate.js)`,
      },
    }),
  )
})
