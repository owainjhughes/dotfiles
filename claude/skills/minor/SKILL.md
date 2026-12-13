---
name: minor
description: "Small fixes: implement the change, sweep out unnecessary comments, simplify what changed, then commit, push, PR, wait for CI and do bookkeeping. No gates, no local verify."
disable-model-invocation: true
---

# /minor

The lightweight counterpart to /implement, for a small change. Often a follow-up after a long /implement session, sometimes just a one-off tweak. The point of the flow is that the change lands clean even when it is tiny: no comments that should not be there, no complexity the fix did not need.

Six phases, in order. The second one never gets skipped, however small the change.

Branch-agnostic. Run wherever the session already is, whether that is main, develop, or a feature branch. Never create a branch or a worktree.

Invoking `/minor` is the go-ahead. No grilling, no plan mode, no approval gate. Ask a question only when the request is genuinely ambiguous, by exception rather than by default.

**Escape hatch**: if the work turns out not to be minor, because it spans several subsystems or rests on a product decision or wants a reviewable plan, stop and say so, and point at /implement. Do not plow through.

## Phases

### 1. Implement
Make the change. Repo skills apply as normal (backend-architecture, frontend-architecture, yourtory-design-system, testing). Keep track of every file touched, because phase 2 needs exactly that list.

### 2a. Comment sweep, always
Re-read the diff of every file touched in phase 1, whatever kind of file it is: source, dotfile, config, YAML, shell script, `.gitignore`. Find every comment the change added and delete the ones that do not earn their place. A comment that explains what the code does or how gets deleted, and so does a JSDoc per prop or function. A comment survives only when it explains a why that a future agent reading the code could miss. Survivors stay at 1-2 tight lines, written in English and Japanese. See `~/.codex/AGENTS.md` and the yourtory-comment-style memory.

This half of the flow exists because that rule keeps getting ignored on changes that feel too small to be worth a review. A one-line addition to `.gitignore` came back with a comment explaining the line. Small is not an exemption, and no diff is too trivial for the sweep.

### 2b. Simplify, when there is code to simplify
Invoke the `simplify` skill, scoped to the files touched in phase 1 and nothing else. Other uncommitted work in the tree is off limits. Skip this half when the change touched no code, such as a dotfile or config edit.

Then apply the user's contract to every survivor:
- Remove defenses for rare cases whose failure is benign.
- Remove speculative abstraction, indirection, and generality the change does not need.

Flag genuine judgement calls to the user rather than deciding them.

### 3. Commit and push
Invoking `/minor` authorizes this; do not ask. Stage exactly the files touched in phases 1-2 (never `git add -A`; other uncommitted work and `*.local.md` stay out). Conventional-commit subject, body in English then Japanese, no attribution. Then `git push`.

Only on a feature branch. On main, master, staging or develop, commit nothing: stop and say the change is left in the working tree, because those branches take changes only through a PR. Phases 4-6 are skipped too.

### 4. PR
If the branch has no PR, open one: `gh pr create --base develop --assignee @me`, body in the pr-description-format memory's shape (English then Japanese, Screenshots / Demo kept once, no attribution), `Closes #n` for any linked issue. If the branch already has a PR, the push updated it; edit the body only when the change alters what the PR says it does (a behaviour line, a Concern that is now resolved).

### 5. CI
Wait with one background `gh pr checks <n> --watch --fail-fast`. No loops, no sleeps. On red, read `gh run view <run-id> --log-failed`, fix causes in this change, commit, push and wait again. A flaky-looking failure gets one `gh run rerun <run-id> --failed`. Red that is already red on develop, or needs a decision or access, goes to the user with the job, log line and cause. Stop after three fix pushes and report what is still red.

### 6. Bookkeeping
Confirm any linked issue is In progress on every board it sits on (ids in the issue-in-progress-on-board memory); never set Done. Comment on an issue only if the change diverged from what it describes. Never file a follow-up issue; offer it in the report and file only on a yes.

## Out of scope
No lint, no type-check, no local tests, no Codex review. CI is the only check.

## Completion
Report in plain English: what changed, what the cleanup pass removed or flagged, the commit hash pushed, the PR link and the CI result, and any bookkeeping done. Never say how or when to merge.
