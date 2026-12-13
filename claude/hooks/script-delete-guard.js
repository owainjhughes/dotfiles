// PreToolUse(Bash|PowerShell) hook: shell-delete-guard and write-boundary only read the
// command line, so a delete inside a script file, an inline -e/-c payload or a heredoc
// gets past them. When an interpreter runs code, this hook reads that code and allows a
// delete only when its target is a quoted plain relative path. Disk-level tools are
// refused wherever they appear.
const fs = require('fs')
const path = require('path')

const INTERPRETER = /^(node|nodejs|tsx|ts-node|bun|deno|python3?|py|bash|sh|zsh|pwsh|powershell|cmd)(\.exe)?$/i
const SKIP = /^(pnpm|pnpx|npx|exec|dlx|[A-Z_][A-Z0-9_]*=.*)$/i
const SCRIPT_FILE = /\.(m?[jt]s|c[jt]s|py|sh|ps1|cmd|bat)$/i
const INLINE_FLAG = /^(-e|--eval|-p|--print|-c|-command|\/[ck]|-)$/i
const HEREDOC = /<<-?\s*['"]?\w+/

const DELETE_VERB = /^(rm|rmdir|rd|del|erase|ri|remove-item)(\.exe)?$/i
const CMD_DELETE = /^(rmdir|rd|del|erase)$/i
const CODE_DELETE = /\b(rm|rmSync|rmdir|rmdirSync|rmtree|rimraf|rimrafSync)\s*\(\s*([^,)]*)/g
const DISK_TOOL = /\b(format-volume|clear-disk|diskpart|cipher\s+\/w|mkfs(\.\w+)?|format\s+[a-z]:)/i

// Absolute (POSIX, drive, UNC, Git Bash /c/), home, parent, variable or wildcard.
const UNSAFE_TARGET = /^([\\/]|[a-z]:|~)|(^|[\\/])\.\.([\\/]|$)|[$%*?{]|^\.[\\/]?$/i
const QUOTED = /^(?:'([^']*)'|"([^"]*)"|`([^`]*)`)$/

const tokenize = (segment) =>
  [...segment.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3])

const toNative = (p) => p.replace(/^\/([a-z])(\/|$)/i, '$1:/')

function shellDeleteTarget(line) {
  const [name, ...args] = tokenize(line.trim())
  if (!name || !DELETE_VERB.test(name)) return null
  const recursive = args.some(
    (a) => (/^-[a-z]{0,3}$/i.test(a) && /r/i.test(a)) || /^--?rec/i.test(a) || (CMD_DELETE.test(name) && /^\/s$/i.test(a)),
  )
  if (!recursive) return null
  const targets = args.filter((a) => !/^-/.test(a) && !/^\/[a-z]$/i.test(a))
  return targets.find((t) => UNSAFE_TARGET.test(t)) ?? null
}

function unsafeDelete(code) {
  const disk = code.match(DISK_TOOL)
  if (disk) return `disk tool "${disk[0]}"`

  for (const [, fn, arg] of code.matchAll(CODE_DELETE)) {
    const literal = arg.trim().match(QUOTED)
    const target = literal && (literal[1] ?? literal[2] ?? literal[3])
    if (!target || UNSAFE_TARGET.test(target)) return `${fn}(${arg.trim()})`
  }
  for (const line of code.split(/&&|\|\||[;|\n]/)) {
    const target = shellDeleteTarget(line)
    if (target) return `delete of "${target}"`
  }
  return null
}

const deny = (reason) =>
  console.log(
    JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PreToolUse',
        permissionDecision: 'deny',
        permissionDecisionReason: `${reason} blocked inside script code: a delete target must be a quoted plain relative path such as './tmp', with no absolute path, ~, .., variable, wildcard or expression. (~/.claude/hooks/script-delete-guard.js)`,
      },
    }),
  )

let data = ''
process.stdin.on('data', (c) => (data += c))
process.stdin.on('end', () => {
  let cmd = ''
  let cwd = process.cwd()
  try {
    const input = JSON.parse(data)
    cmd = input.tool_input.command || ''
    if (input.cwd) cwd = input.cwd
  } catch {}

  const payloads = []
  if (HEREDOC.test(cmd)) payloads.push(cmd)

  for (const segment of cmd.split(/&&|\|\||[;|\n]/)) {
    const tokens = tokenize(segment.trim())
    if (/^(cd|set-location|sl|chdir)$/i.test(tokens[0] ?? '') && tokens[1]) {
      cwd = path.resolve(cwd, toNative(tokens[1]))
      continue
    }
    const at = tokens.findIndex((t) => !SKIP.test(t))
    if (at < 0 || !INTERPRETER.test(tokens[at])) continue
    const args = tokens.slice(at + 1)

    // The inline code is the token after the flag; tokenize already stripped its quotes.
    args.forEach((a, i) => {
      if (INLINE_FLAG.test(a)) payloads.push(cmd, args[i + 1] ?? '')
    })

    const file = args.find((a) => !/^-/.test(a) && SCRIPT_FILE.test(a))
    if (file) {
      try {
        payloads.push(fs.readFileSync(path.resolve(cwd, toNative(file)), 'utf8'))
      } catch {}
    }
  }

  for (const code of payloads) {
    const reason = unsafeDelete(code)
    if (reason) return deny(reason.charAt(0).toUpperCase() + reason.slice(1))
  }
})
