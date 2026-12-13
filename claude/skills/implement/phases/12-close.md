# Phase 12. Close (only when the user says the session is done)

The run does not remove its worktree after phase 11. The user often comes back to the same session for review fixes, more implementation or merge conflicts, and a torn-down worktree means setting the branch and install up again. The dev server, browsers and test databases are already gone (release step in `phases/6-verify.md`). After the final report, stop any watcher still running (step 2 below) and leave this task in_progress. The worktree and branch stay. Later work in the session reuses that worktree.

## When the user says "merged" (or the PR merges) before "done"

If the plan's post-merge task list is not "None", put `*TODO*` at the front of the session name at once, in the same turn, before any post-merge work. Then do the post-merge tasks.

## When the user says "done"

Run every step without asking. Never run this because the PR merged, CI went green or the session went quiet, and never ask whether to run it. This holds even when phase 7 or 11 ended with something unresolved.

Everything this run created as run infrastructure is removed, and nothing it did not create is touched.

1. **Rename the session. This is the first action, with no conditions.** Rewrite the phase 0 title file (`~/.claude/session-titles/<full session UUID>.txt`, name on line one, colour on line two) so the name starts with `*DONE*`, for example `*DONE* (Backend) #1832 Shared question rules`. Never check first whether a PR exists, merged or passed CI. Never prompt the user to merge.

   The one exception is an open post-merge task from the plan. Then the prefix is `*TODO*` instead, with no push-back question, and the reply names the open entries. Do each one yourself when it needs nothing you lack (the deploy has landed, the script runs with your credentials), through a Sonnet subagent. If one is blocked, say what unblocks it. Change `*TODO*` to `*DONE*` once the list is clear. Looking at a deployed page is never a post-merge task and never holds back `*DONE*`.

2. **Stop the run's processes.** TaskStop every background shell this run started (dev server, watchers, `gh pr checks --watch`). `next dev` can survive TaskStop, so then check the port it used with `netstat -ano -p tcp` and kill a leftover listener with `taskkill //PID <pid> //T //F`, but only if this run started it.
3. **Drop any of the run's test databases still present.** The release step in `phases/6-verify.md` normally dropped them, but later work in the session may have recreated them. Drop verify's base and its slots `<base>_1` to `<base>_10`, and the per-run live-test DB and its slots, in one call: `docker exec yourtory-db psql -U yourtory -d postgres -c "DROP DATABASE IF EXISTS <db> WITH (FORCE)" -c "…"`. If the run used the shared `yourtory_test_db` or `yourtory_livetest_db`, leave them, because other worktrees use them too. If Docker is not running, skip this step and say so in one line. Never start Docker to clean up.
4. **Take down any Compose project the run started**, with its volume: `docker compose --project-directory <worktree> down -v`. Skip this if the run only used the existing `yourtory-db` container.
5. **Remove the worktree.** First confirm nothing would be lost. `git status --porcelain` may show only `PLAN.local.md` and ignored files, and `git log origin/<branch>..HEAD` must be empty. If either check fails, stop and ask. Then, each in its own call: `cd` into the main checkout's `.claude/worktrees`, run `rm -rf ./<name>` with the bare folder name only (never an absolute path, `..`, `~`, a variable or a wildcard), `cd ../..` back to the main checkout, and run `git worktree prune`. The `shell-delete-guard.js` hook refuses any other shape, including a recursive delete from a repo root. `git worktree remove` fails on long `node_modules` paths on this machine. This step is the one exception to standing rule 3, since no native tool deletes a folder. The branch stays on the remote.
6. **Close every linked issue that is still open** with `gh issue close <n>`. No issue comment; any divergence is already in the PR body.
7. **File the follow-up issues the user said yes to**, and nothing else. Scope deliberately left out goes in the PR body under Concerns or Notes for Reviewer and in the final report as prose, with the offer "want these as issues?". File only on a yes. Filing unasked inflates the backlog. The user's words: "2 issues are added for every one fixed. STOP adding them automatically."

Never end the close by handing the user commands to run (`taskkill`, `rm -rf`, `git worktree prune`). Ask a yes/no only for something you are not sure this run owns, such as an unknown process locking the worktree folder.
