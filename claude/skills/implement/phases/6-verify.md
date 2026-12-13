# Order of phases 6-8

Verify and the live test run one after the other, never at the same time. The Codex review reads the tree and runs nothing locally, so it runs in the background beside both. Each keeps its own task and its own file.

1. **Start the Codex review** as a background `codex:codex-rescue` agent. Read `phases/8-codex.md` first.
2. **Run verify** as a background shell and wait for it to finish. Start nothing else locally while it runs: no dev server, no live-test subagent.
3. **Run the live test** through a Sonnet subagent only after verify has exited, and wait on its report. Read `phases/7-live-test.md` first.
4. **Batch the fixes.** While any of the three is still running, change no code and commit nothing (Codex may be reading `git diff`). Record each failure with its diagnosis instead. When all three are done, apply every fix in one batch. If code changed, re-run verify once, then re-run only the runbook entries the fix touched, and do not re-run Codex.
5. **Release the run's local resources** as soon as the batch and its re-runs are finished, before phase 9. Phases 9 to 11 never run the app or verify locally. Several sessions share this machine's memory, and many sessions never reach "done", so this release must not wait for phase 12.
   - Stop the dev server, every Chromium the live test launched (including the visible sign-in one), and any Playwright process. TaskStop the background shells, then check the dev port with `netstat -ano -p tcp` and kill a leftover listener with `taskkill //PID <pid> //T //F`, but only if this run started it.
   - Drop the run's test databases in one call: verify's base (`node scripts/test-db.mjs url` in the worktree gives it) and its slots `<base>_1` to `<base>_10`, plus the per-run live-test DB the boot recipe created and its slots. Use `docker exec yourtory-db psql -U yourtory -d postgres -c "DROP DATABASE IF EXISTS <db> WITH (FORCE)" -c "…"`. Leave the shared `yourtory_test_db` and `yourtory_livetest_db`, and leave the probe resources `phases/7-live-test.md` says to keep. If Docker is not running, skip the drop and say so in one line.
   - If a later step needs verify or the app again (review fixes, a returning session), run `pnpm --filter @yourtory/db test-db:up` first and release again when that work is done.

# Phase 6. Verify (machine gate)

Run `bash scripts/verify.sh --changed origin/develop` in the background (after `pnpm --filter @yourtory/db test-db:up`; Windows details in the windows-dev-environment memory). This is the scope CI uses for PRs into develop: lint and type-check in full, and only the tests the diff reaches. `scripts/test-changed.mjs` runs every test when the lockfile, a `package.json`, a migration or a test config changes. For a PR into staging, drop `--changed`, because CI runs everything there. Fix failures in the batch and re-run until green. Run it once for the gates, plus once more only if the batch changed code.
