import type { Register } from 'claude-code'

const COLOURS = new Set(['red', 'blue', 'green', 'orange', 'yellow', 'cyan'])

export function parseLabel(content: string): { name: string; colour?: string } | undefined {
  const [name = '', colour = ''] = content.split(/\r?\n/).map((line) => line.trim())
  if (!name) return undefined
  return COLOURS.has(colour) ? { name, colour } : { name }
}

export const register: Register = (on) => {
  on('tool.call', { tool: 'Write' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny !== undefined || ran.isError === true) return ran

    const id = await $.session.id()
    const path = e.file_path.replace(/\\/g, '/').toLowerCase()
    if (!path.endsWith(`/.claude/session-titles/${id}.txt`)) return ran

    const label = parseLabel(e.content)
    if (!label) return ran

    // $.command.run rejects inside a hook the turn waits on, so the commands go out from a timer.
    $.clock.after(0, () => {
      void $.command.run({ command: 'rename', args: label.name })
      if (label.colour) void $.command.run({ command: 'color', args: label.colour })
    })
    return ran
  }).catch(($, e, next) => next(e))
}
