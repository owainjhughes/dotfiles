# Phase 0. Worktree (before reading any code)

If invoked in the user's main checkout, create the worktree FIRST and read, grill, plan and implement inside it:

```
git fetch origin develop
git worktree add .claude/worktrees/<short-name> -b <branch> origin/develop
```

Then start dependency install in the background and read every file from the worktree path. Tell every subagent to read only that path.

If the request is tied to a GitHub issue, move it to In progress on EVERY project board it is linked to (`gh issue view <n> --json projectItems`, then `gh project item-edit`; ids in the issue-in-progress-on-board memory). Do this now, not at the end, because the board is read as "what is live".

Name and colour the session so the agent list shows what it is. The name is `(Type) #N Title`: the type of work, the issue number (swapped for the PR number in phase 10), then a short plain title, for example `(Backend) #1811 Gate pages server-side`. Leave out the number when there is none. The colour follows the type, never the service or project:

| Type | Used for | Colour |
|---|---|---|
| (Bugfix) | fixing broken behaviour, in any layer | red |
| (Frontend) | screens, components, styling | blue |
| (Backend) | endpoints, services, DB, migrations | green |
| (Infra) | CI, Terraform, GCP, Vercel, env | orange |
| (Misc) | docs, tooling, skills, anything else | yellow |

A change spanning layers takes the type where most of the diff lands. Write the name on line one and the colour on line two of `~/.claude/session-titles/<id>.txt`, where `<id>` is the full UUID in `$CLAUDE_CODE_SESSION_ID` (never the 8-character job id from `$CLAUDE_JOB_DIR`). The `session-label` mod runs `/rename` and `/color` from it when the turn ends. Never edit `$CLAUDE_JOB_DIR/state.json`, because Claude Code refuses writes to the jobs folder.

This is phase 0, not phase 4, because the main checkout is routinely behind `develop`. Grilling and planning against it produces a plan for code that no longer exists, since a whole feature can have been reworked since. Discovering that mid-implementation wastes the plan and forces re-grilling the user on decisions already made. It also keeps their working copy free, which was the original reason.
