---
name: implement
description: "The user's full engineering flow for a fix or feature — grill, test runbook, plan, implement, simplify, verify, live test, Codex review, PR, CI, then close (cleanup, issues) on the user's say-so."
disable-model-invocation: true
---

# /implement: linear engineering flow

Run the phases strictly in order. A phase begins only when the previous one is complete. Never skip or reorder. The one exception is phase 8, which runs in the background beside phases 6 and 7 as `phases/6-verify.md` describes. The only human gates are phase 1 (grill answers), phase 3 (plan approval) and phases 7 and 11 when a failure needs a real decision. Otherwise phases 4-11 run without asking, and that includes applying simplify and Codex fixes. Stop mid-flow only for those gates, genuine scope changes, or destructive actions.

If the tree turns out to have moved under an approved plan anyway, stop and re-grill the decisions that changed rather than guessing, because the user answered against the old shape.

## Phase files

This file holds only what applies to the whole run. Each phase's instructions live in their own file under `~/.claude/skills/implement/phases/`.

**When a phase's task goes in_progress, Read that phase's file in full before doing anything else in the phase, and follow it.** Read it again when the phase resumes after a context summary or a long gap. Never run a phase from this table, from memory of an earlier run, or from a recovered transcript.

| Phase | File |
|---|---|
| 0. Worktree | `phases/0-worktree.md` |
| 1. Grill | `phases/1-grill.md` |
| 2. Test runbook | `phases/2-runbook.md` |
| 3. Plan (approval gate) | `phases/3-plan.md` |
| 4. Implement | `phases/4-implement.md` |
| 5. Simplify | `phases/5-simplify.md` |
| 6. Verify (machine gate), plus the order of phases 6-8 | `phases/6-verify.md` |
| 7. Live test (behaviour gate) | `phases/7-live-test.md` |
| 8. Codex review (adversarial gate) | `phases/8-codex.md` |
| 9. Flywheel check | `phases/9-flywheel.md` |
| 10. Open PR | `phases/10-pr.md` |
| 11. CI (GitHub gate) | `phases/11-ci.md` |
| 12. Close (only when the user says the session is done) | `phases/12-close.md` |
| Final report, after phase 11 | `completion.md` |

When the user says "done" or "merged", Read `phases/12-close.md` before anything else. The session rename in its step 1 is the first action of that turn.

When the user says "resume" and the earlier session was an /implement run, invoke this skill again and rebuild the task list with the finished phases marked completed. Take only state from the old transcript (worktree, boot script, tokens). The phases and close steps come from these files.

## Standing rules (these outrank every phase file)

Where a phase seems to instruct one of these, the rule wins. Do not reason your way past one because a phase says otherwise. That is how each of these got broken.

1. **Never create a GitHub issue without an explicit yes.** Applies to flywheel proposals, follow-ups for descoped work, and anything else. Offer it in chat; file only on a yes. Default is not to file.
2. **Never tell the user how or when to merge.** Report PR state, stop.
3. **Native tools for anything touching files.** Read / Grep / Glob to read and search, Edit / Write to change. Never `grep`, `cat`, `sed`, `find`, `ls`, `rm`, heredocs or scripts through Bash, because each one costs the user a permission prompt.
4. **One plain command per Bash call.** No `cd … &&` prefix (the cwd persists), no `&&` chains, no pipes into `jq`/`node -e`, no `until`/`while` polling loops. Compound commands get flagged for approval every time, and in a worktree session the guard rejects them outright. Never poll CI in a loop; phase 11 waits on one background `gh pr checks --watch` instead.
5. **Subagents inherit rules 3 and 4.** Say so in their prompt, or they will flood the user with prompts.
6. **Subagents and their models.** Every Agent call passes a `model`. The main model is never a subagent's model, and `~/.claude/hooks/agent-model-gate.js` denies a missing model, a fable pick and a fork.
   - **Code exploration** (searching and surveying the codebase for the grill, the runbook, the plan and the sibling sweep) goes to `Explore` agents with `model: "sonnet"`. Ask for findings with `file:line` citations and no file dumps.
   - **The pre-plan read** (phase 3) goes to one agent with `model: "opus"`. It reads end to end every file the plan will change.
   - **Execution tasks** (probes, lookups, the live test, cleanup, post-merge tasks) go to `general-purpose` agents with `model: "sonnet"`, with the exact commands in the brief.
   - The main model keeps the judgement, the plan, the writing and the conversation with the user. It reads a file itself only when it is about to edit that file or needs to confirm one specific line.
   - Ask before spawning a subagent for anything outside these four uses and the ones phases 5, 7 and 8 name.
7. **The task list is non-negotiable.** Before anything else, including the worktree, create one task per phase (0-12) with TaskCreate. Mark each in_progress when it starts and completed only when it is actually done. Never skip it because the change looks small, never merge phases into one task, and never drop a task. A phase that turns out not to apply is still completed, with the reason. Phase 12 is the exception and stays in_progress until the user says the session is done. The user tracks the run through this list.
8. **One run, one PR.** Never split the work across PRs, never ask whether to, and never write a multi-PR delivery into a plan. If one PR is truly impossible (an infra apply must land before the code can), say so in chat as its own message and wait.
