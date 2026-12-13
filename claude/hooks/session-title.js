// UserPromptSubmit/SessionStart hook: a session names itself by writing
// ~/.claude/session-titles/<session_id>.txt. Since 2.1.300 Claude Code refuses writes to a job's
// state.json, and sessionTitle on these two events is the supported way to set the name.
const fs = require('fs')
const os = require('os')
const path = require('path')

let data = ''
process.stdin.on('data', (c) => (data += c))
process.stdin.on('end', () => {
  let input
  try {
    input = JSON.parse(data)
  } catch {
    return
  }

  let title
  try {
    const file = path.join(os.homedir(), '.claude', 'session-titles', `${input.session_id}.txt`)
    title = fs.readFileSync(file, 'utf8').trim()
  } catch {
    return
  }
  if (!title) return

  console.log(
    JSON.stringify({ hookSpecificOutput: { hookEventName: input.hook_event_name, sessionTitle: title } }),
  )
})
