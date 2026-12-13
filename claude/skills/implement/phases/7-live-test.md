# Phase 7. Live test (behaviour gate)

Verify proves the code compiles and the tests pass. It does not prove the change does what the plan says, and it cannot check an infra change at all. Exercise the changed behaviour for real by running the runbook in the plan's acceptance checks, scoped strictly to what this branch touched. Nothing else: no regression tour of untouched screens.

A live test means the running app, driven through its real UI and real HTTP. Never swap in a script that calls the logic directly.

**Any frontend change or addition also gets screenshots for the PR.** Capture them in this phase with the same booted app, following the repo's `pr-authoring` skill (`references/evidence.md`): a throwaway Playwright script, before and after where a before exists, every image opened with Read and checked by eye. Save them in the job tmp dir; phase 10 attaches them.

## Who runs it

A `general-purpose` subagent with `model: "sonnet"` runs this phase. Its prompt carries the runbook verbatim, the worktree path, the boot recipe, the evidence and grading rules below, and standing rules 3-4. It changes no branch code. It never Reads a secret file, and it redirects any secret a command prints straight into a file in the job tmp dir.

The user does sign-ins and nothing else (Google, a third-party account, 2FA). Every other step is the run's: creating projects, making test files, uploading to a third party's web UI, pressing buttons. When an entry needs a sign-in, launch a visible Chromium with `--remote-debugging-port`, have the user sign in there once, and drive it with `connectOverCDP` scripts run from `e2e-pw`.

## Evidence

The subagent returns the raw evidence for every runbook entry, as well as its own result for it:

- the exact command, request or click sequence it ran,
- the response status and the part of the body the entry checks,
- the DB row or reloaded value where the entry names one, with the query,
- the screenshot path for a UI entry,
- the route it took, if that differs in any way from the entry as written.

You grade each entry from that evidence against the entry's one expected result. An entry reported as passed with no evidence is NOT RUN.

## Files and resources the live test creates

This phase changes nothing in the branch. It adds no spec, fixture, script or CI step to `e2e-pw/`, `scripts/verify.sh` or the workflows, and it does not replace verify. Never stage or commit anything it creates.

Never delete what the live test creates: throwaway specs and scripts, mocks, probe projects, DB clones, probe tables and rows. Leave each one and list it (name, where, how to delete) in the final report. The user deletes them.

## Probes by change type

- **UI**: boot the app from the worktree and drive it with Playwright. Write a throwaway spec in `e2e-pw/` using the `authedContext` fixture and run it with `BASE_URL` and `E2E_JWT_TOKEN`. Check only the functionality the runbook describes: the click, submit or render, and the request it fires. Use the `@yourtory/e2e-pw` package, not the Playwright MCP (its default Chrome channel is not installed on this machine).
- **Backend**: boot the same way and hit the touched endpoints with real HTTP requests. Run every happy-path, denial and boundary entry in the runbook. Compare the response and the DB row to what the runbook says, not to what the code does.
- **Infra**: probe only if the change is already applied somewhere reachable (dev or staging). Check it serves the right connections and denies the wrong ones: TLS required, IP outside the allowlist, a role without the grant, a workflow without the permission. If it is not applied yet, write the exact probe commands into the PR under Notes for Reviewer and into the final report, so they run straight after apply. Never apply infra in this phase. For a `.github/workflows` change, follow the throwaway-PR recipe in the live-test-workflow-changes memory.

## Boot recipe

Boot from the worktree only, never the main checkout. Migrate and seed the local DB (`pnpm --filter @yourtory/db db:migrate`, `pnpm --filter web db:seed`), mint the token with `pnpm tsx apps/web/src/scripts/gen-e2e-jwt.ts`, copy the main checkout's `apps/web/.env.local` into the worktree, and start `pnpm exec next dev --port 3000` in `apps/web` with the env the e2e job in `.github/workflows/ci.yml` uses (`AUTH_TRUST_HOST=true`, `NEXT_PUBLIC_ENV=local`, `NEXT_PUBLIC_APP_URL=http://localhost:3000`).

If port 3000 is already listening, that is the user's server. Never kill it and never ask. Boot on 3001 (or the next free port) with `NEXTAUTH_URL` and `NEXT_PUBLIC_APP_URL` set to match. The e2e JWT cookie needs no OAuth, so every runbook entry works on another port. Only Google sign-in itself needs 3000; if an entry needs real OAuth, say so in the report.

If the busy server was started from this same worktree's `apps/web`, a second `next dev` there exits with "Another next dev server is already running" (`.next/dev/lock`). Then `git worktree add --detach <job tmp>/live-<n> <sha>`, `pnpm --dir <it> install --frozen-lockfile`, `pnpm --dir <it> exec turbo run build --filter=web^...`, and boot from that checkout on 3001.

Use a per-run live-test DB, `yourtory_livetest_<issue>` (`test-db:up` with that `DATABASE_URL`, then `db:seed`), and report its name so the release step in `phases/6-verify.md` can drop it.

When the subagent finishes, it stops the server, kills any orphan node process on its port, and closes every Chromium it launched, unless the user asks to keep them up. The release step in `phases/6-verify.md` checks that nothing is left.

## When it will not run

Environment hurdles are tasks to clear, not reasons to skip: start Docker, fix the DB, boot the app (windows-dev-environment memory). If the boot or login still does not work after two attempts, or the check needs seeded data states or an environment that is not reachable, report "not live-tested: <reason>" with the probe you would have run, and move on. Do not build mocks to force it.

## On failure: diagnose and fix

Do not stop at the first failure and hand back a "should I investigate?" choice. Probe until you know whether the cause is the harness, the branch's code, or something older than the branch. Fix harness problems straight away. Fix bugs in the branch's own code in the batch (see `phases/6-verify.md`), then re-run the entries they touched. A fork listed under the plan's "Claude decides alone" follows that answer; "stop and ask" items go to the user. Otherwise go back to the user only when the fix needs a real decision: the runbook itself was wrong, the fix is a product or scope change such as an older bug outside the branch, or it needs access you don't have. Then report what the runbook expected, what happened, the probe that showed it, and the decision needed.

## Grading

Grade strictly. An entry is PASSED only if it was exercised exactly as written, and the evidence matches the one expected result.

- **Took a different route than written** (an API call instead of the UI click, a seeded row instead of the create flow, a helper instead of the real screen): the entry is PARTIAL, whatever the result, and the substitution is named.
- **Had to change data or setup mid-run to make it pass:** say so next to the result.
- **Later found a bug in an area an entry covered** (Codex, CI, anything after the entry ran): go back and downgrade that entry. It passed because it was too weak, and the playback must say so.

Record the outcome per runbook entry, and the whole phase in one line: what was exercised and the result, in the PR under Notes for Reviewer and in the final message.
