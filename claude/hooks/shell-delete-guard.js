// PreToolUse(Bash|PowerShell) hook: a recursive delete may only name a plain relative
// path, and may never run from a repo root, a drive root or the home directory. One
// mangled quote or a shell that misreads another's syntax is enough to turn an
// absolute path into a drive wipe, so the only allowed shape is "cd into the parent
// in one call, delete a bare name in the next". Runs before the permission prompt,
// so a deny holds even if the user would have approved.
const fs = require('fs')
const os = require('os')
const path = require('path')

const DELETE = /^(rm|rmdir|rd|del|erase|ri|remove-item)(\.exe)?$/i
const CMD_DELETE = /^(rmdir|rd|del|erase)$/i

// Absolute (POSIX, drive, UNC, Git Bash /c/), home, parent, variable or wildcard.
const UNSAFE_TARGET = /^([\\/]|[a-z]:|~)|(^|[\\/])\.\.([\\/]|$)|[$%*?]|^\.[\\/]?$/i

const NESTED_SHELL = /\b(powershell|pwsh)(\.exe)?\b[^|;&\n]*\s-(c|command)\b|\bcmd(\.exe)?\s+\/[ck]\b/i

const tokenize = (segment) =>
  [...segment.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3])

// Git Bash spells C:\Work as /c/Work, which path.resolve on Windows would read as \c\Work.
const toNative = (p) => p.replace(/^\/([a-z])(\/|$)/i, '$1:/')

function recursiveDeleteTargets(tokens) {
  const [name, ...args] = tokens
  if (!name || !DELETE.test(name)) return null
  const recursive = args.some(
    (a) => (/^-[a-z]{0,3}$/i.test(a) && /r/i.test(a)) || /^--?rec/i.test(a) || (CMD_DELETE.test(name) && /^\/s$/i.test(a)),
  )
  if (!recursive) return null
  return args.filter((a) => !/^-/.test(a) && !/^\/[a-z]$/i.test(a))
}

function isProtectedDir(dir) {
  const resolved = path.resolve(dir)
  if (resolved === path.parse(resolved).root) return 'a drive root'
  if (resolved.toLowerCase() === os.homedir().toLowerCase()) return 'the home directory'
  if (fs.existsSync(path.join(resolved, '.git'))) return 'the top of a git repository'
  return null
}

const deny = (reason) =>
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: `${reason} Run \`cd <parent dir>\` in its own call, then \`rm -rf ./<name>\` with a bare relative name. (~/.claude/hooks/shell-delete-guard.js)`,
      },
    }),
  )

let data = ''
process.stdin.on('data', (c) => (data += c))
process.stdin.on('end', () => {
  let tool = ''
  let cmd = ''
  let cwd = process.cwd()
  try {
    const input = JSON.parse(data)
    tool = input.tool_name
    cmd = input.tool_input.command || ''
    if (input.cwd) cwd = input.cwd
  } catch {}

  if (tool === 'Bash' && NESTED_SHELL.test(cmd) && /[$\\]/.test(cmd)) {
    return console.log(
      JSON.stringify({
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'deny',
          permissionDecisionReason:
            'Nested shell blocked: bash expands $ and eats backslashes before PowerShell/cmd sees them. Use the PowerShell tool directly, or write a .ps1 file and run it with -File. (~/.claude/hooks/shell-delete-guard.js)',
        },
      }),
    )
  }

  for (const segment of cmd.split(/&&|\|\||[;|\n]/)) {
    const tokens = tokenize(segment.trim())

    // A cd earlier in the same command moves where the delete runs.
    if (/^(cd|set-location|sl|chdir)$/i.test(tokens[0] ?? '') && tokens[1]) {
      cwd = path.resolve(cwd, toNative(tokens[1]))
      continue
    }

    const targets = recursiveDeleteTargets(tokens)
    if (!targets) continue

    const unsafe = targets.find((t) => UNSAFE_TARGET.test(t))
    if (unsafe) {
      return deny(
        `Recursive delete of "${unsafe}" blocked: the target must be a plain relative path, with no absolute path, ~, .., variable or wildcard.`,
      )
    }
    const protectedDir = isProtectedDir(cwd)
    if (protectedDir) {
      return deny(`Recursive delete blocked: it would run from ${protectedDir} (${cwd}).`)
    }
  }
})
