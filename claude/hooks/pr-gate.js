// PreToolUse(Bash|PowerShell) hook: Claude may not open a pull request.
// The exception is a session where the user typed /implement or /incident themselves.
// Denies rather than asks, because auto mode answers "ask" without the user.

const fs = require('fs')

// Skill commands record <command-message> before <command-name>; built-ins start with <command-name>.
const ALLOWED = /^(<command-message>[^<]*<\/command-message>\s*)?<command-name>\/(implement|incident)<\/command-name>/

// A slash command the user typed is a string-content user entry; model-invoked skills leave none.
function userTypedAllowedCommand(transcriptPath) {
  let text = ''
  try {
    text = fs.readFileSync(transcriptPath, 'utf8')
  } catch {
    return false
  }
  return text.split('\n').some((line) => {
    if (!line.includes('<command-name>/')) return false
    try {
      const entry = JSON.parse(line)
      const content = entry.message && entry.message.content
      return (
        entry.type === 'user' &&
        !entry.isMeta &&
        !entry.toolUseResult &&
        typeof content === 'string' &&
        ALLOWED.test(content.trimStart())
      )
    } catch {
      return false
    }
  })
}

let data = ''
process.stdin.on('data', (c) => (data += c))
process.stdin.on('end', () => {
  let input = {}
  try {
    input = JSON.parse(data)
  } catch {}
  const cmd = (input.tool_input && input.tool_input.command) || ''

  // `gh pr new` is an alias of `gh pr create`.
  const prCreate = /\bgh\b[^|;&()]*\bpr\s+(create|new)\b/.test(cmd)

  // `gh api` defaults to GET; a body flag or an explicit POST makes it create.
  const apiPost = cmd
    .split(/[|;&()]/)
    .some(
      (seg) =>
        /\bgh\s+api\b/.test(seg) &&
        /\bpulls\b/.test(seg) &&
        /(-X|--method)\s*=?\s*POST\b|\s(-f|-F|--field|--raw-field|--input)\b/i.test(seg),
    )

  if (!prCreate && !apiPost) return
  if (userTypedAllowedCommand(input.transcript_path)) return

  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason:
          'PR gate: Claude may not open a pull request outside a user-typed /implement or /incident. Ask the user; they open it themselves. (~/.claude/hooks/pr-gate.js)',
      },
    }),
  )
})
