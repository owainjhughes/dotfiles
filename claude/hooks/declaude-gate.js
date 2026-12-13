// PreToolUse(Bash|PowerShell|Edit|Write) hook: runs the declauding linter on prose before it ships.
// Covers PR and issue bodies, review comments and commit messages (Bash), Markdown and text files
// (Write/Edit), and the comment lines in code files (Write/Edit).
//
// A hit denies the call. The same text sent a second time passes, because the linter reports
// candidates and some of them are earned. Without that exit an earned hit would block forever.

const crypto = require('crypto')
const fs = require('fs')
const path = require('path')
const { spawnSync } = require('child_process')
const { markersFor } = require('./comment-scan-lib')

const DECLAUDING = 'c:/installers/declauding/declauding'
const LINT = `${DECLAUDING}/scripts/declaude_lint.py`
const REGISTER = `${DECLAUDING}/references/register.md`
const MAX_LISTED = 20

const PROSE_FILE = /\.(md|mdx|markdown|txt|rst)$/i

// Comments are short and clipped by convention, so the categories that measure sentence length,
// line layout and missing subjects fire on almost every comment.
const NOT_FOR_COMMENTS = new Set(['cadence', 'density', 'subjectless', 'header', 'list-shape', 'typography'])

// An Edit carries only the replaced fragment, and these two measure a whole document's shape.
const NOT_FOR_FRAGMENTS = new Set(['cadence', 'density'])

// The register and the standard quote bad prose as specimens, so linting them blocks every edit.
// Session title files hold only a name and a colour.
const SPECIMEN_FILE = /[\\/]declauding[\\/]|declauding-standard\.md$|[\\/]session-titles[\\/]/i

const PUBLISHES = [
  /\bgh\s+(pr|issue)\s+(create|new|edit|comment|review)\b/,
  /\bgh\s+api\b[^|;&]*\b(body|title)=/,
  /\bgit\s+(-c\s+\S+\s+)*commit\b/,
]

// Flags whose value is prose, and flags whose value is a file of prose.
const TEXT_FLAGS = new Set(['--body', '-b', '--title', '-t', '-m', '--message'])
const FILE_FLAGS = new Set(['--body-file', '-F', '--file'])

function shellWords(cmd) {
  const words = []
  let word = ''
  let quote = null
  let started = false
  for (let i = 0; i < cmd.length; i++) {
    const ch = cmd[i]
    if (quote === "'") {
      if (ch === "'") quote = null
      else word += ch
    } else if (quote === '"') {
      if (ch === '\\' && i + 1 < cmd.length) word += cmd[++i]
      else if (ch === '"') quote = null
      else word += ch
    } else if (ch === "'" || ch === '"') {
      quote = ch
      started = true
    } else if (/\s/.test(ch)) {
      if (started || word) words.push(word)
      word = ''
      started = false
    } else {
      word += ch
      started = true
    }
  }
  if (started || word) words.push(word)
  return words
}

// `--body "$(cat <<'EOF' ... EOF)"` carries the prose inside a heredoc.
function unwrapHeredoc(value) {
  const bodies = [...value.matchAll(/<<-?\s*['"]?(\w+)['"]?\r?\n([\s\S]*?)\r?\n\s*\1\b/g)].map((m) => m[2])
  return bodies.length ? bodies.join('\n') : value
}

function readFile(file, cwd) {
  try {
    return fs.readFileSync(path.resolve(cwd || '.', file), 'utf8')
  } catch {
    return ''
  }
}

function proseFromCommand(cmd, cwd) {
  if (!PUBLISHES.some((re) => re.test(cmd))) return null
  const words = shellWords(cmd)
  const parts = []
  for (let i = 0; i < words.length; i++) {
    const [flag, inline] = words[i].startsWith('--') ? words[i].split(/=(.*)/s) : [words[i], undefined]
    const value = inline !== undefined ? inline : words[i + 1]
    if (value === undefined) continue
    if (TEXT_FLAGS.has(flag)) parts.push(unwrapHeredoc(value))
    else if (FILE_FLAGS.has(flag)) parts.push(readFile(value, cwd))
    else if (/^(-f|-F|--field|--raw-field)$/.test(flag) && /^(body|title)=/.test(value)) {
      parts.push(unwrapHeredoc(value.replace(/^(body|title)=/, '')))
    }
  }
  return parts.join('\n\n')
}

function commentText(file, text) {
  const markers = markersFor(file.replace(/\\/g, '/'))
  if (!markers) return ''
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#!') && markers.some((m) => line.startsWith(m)))
    .map((line) => line.replace(/^(\{\/\*|<!--|\/\/+|\/\*+|\*\/|\*+|#+|--)\s?/, '').replace(/(\*\/\}?|-->)\s*$/, ''))
    .join('\n')
}

function proseFromFileEdit(input) {
  const file = input.file_path || ''
  if (!file || SPECIMEN_FILE.test(file)) return null
  const text = input.content !== undefined ? input.content : input.new_string || ''
  if (PROSE_FILE.test(file)) return text.replace(/```[\s\S]*?```/g, '')
  return commentText(file, text)
}

function lint(text) {
  // Python on Windows reads stdin as cp1252, which garbles Japanese into fake dashes and quotes.
  const run = spawnSync('py', [LINT, '-', '--json', '--skip-quoted'], {
    input: text,
    encoding: 'utf8',
    timeout: 15000,
    env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
  })
  try {
    return JSON.parse(run.stdout).hits || []
  } catch {
    return []
  }
}

// Remembers texts that were denied once, per session, so the second send passes.
function seenBefore(sessionId, text) {
  const hash = crypto.createHash('sha256').update(text).digest('hex')
  const statePath = path.join(__dirname, '.state', `declaude-${sessionId || 'none'}.json`)
  let seen = []
  try {
    seen = JSON.parse(fs.readFileSync(statePath, 'utf8'))
  } catch {}
  if (seen.includes(hash)) return true
  try {
    fs.mkdirSync(path.dirname(statePath), { recursive: true })
    fs.writeFileSync(statePath, JSON.stringify(seen.concat(hash)))
  } catch {}
  return false
}

let data = ''
process.stdin.on('data', (c) => (data += c))
process.stdin.on('end', () => {
  let input = {}
  try {
    input = JSON.parse(data)
  } catch {
    return
  }
  const tool = input.tool_name
  const toolInput = input.tool_input || {}
  const isCommand = tool === 'Bash' || tool === 'PowerShell'
  const text = isCommand ? proseFromCommand(toolInput.command || '', input.cwd) : proseFromFileEdit(toolInput)
  if (!text || !text.trim()) return

  const isComments = !isCommand && !PROSE_FILE.test(toolInput.file_path || '')
  const hits = lint(text).filter(
    (h) =>
      !(isComments && NOT_FOR_COMMENTS.has(h.category)) && !(tool === 'Edit' && NOT_FOR_FRAGMENTS.has(h.category)),
  )
  if (hits.length === 0) {
    if (isCommand) {
      console.log(
        JSON.stringify({
          hookSpecificOutput: {
            hookEventName: 'PreToolUse',
            additionalContext:
              `Declaude gate: the linter found nothing. It cannot see dressed metaphor, noun stacks, dropped "that", distant verbs or wrong facts, so do the sentence pass from ${REGISTER} if you have not.`,
          },
        }),
      )
    }
    return
  }
  if (seenBefore(input.session_id, text)) return

  const listed = hits
    .slice(0, MAX_LISTED)
    .map((h) => `  L${h.line || '?'} [${h.category}] ${String(h.match).slice(0, 120)}: ${h.note}`)
    .join('\n')
  const more = hits.length > MAX_LISTED ? `\n  ...and ${hits.length - MAX_LISTED} more` : ''
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason:
          `Declaude gate: ${hits.length} lexical candidate(s) in the prose this call writes.\n${listed}${more}\n` +
          `Rewrite each against ${REGISTER} and do the sentence pass. If a hit is earned, send the same text again and the gate lets it through. (~/.claude/hooks/declaude-gate.js)`,
      },
    }),
  )
})
