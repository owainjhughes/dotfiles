# Phase 3. Plan (approval gate)

## Pre-plan read

Before writing the plan, spawn one `general-purpose` agent with `model: "opus"` to read end to end every file the plan will change, from the worktree path. Sonnet sweeps find where things are. The plan rests on this read, so it runs on Opus, and the main model does not do it. The brief carries the grill conclusions, the runbook and the file list, and asks for, per file with `file:line` citations:

- how the code the change touches works today,
- behaviour next to it that the change must keep,
- anything that contradicts a grill conclusion or a runbook entry,
- other copies of the same logic in the same file.

A contradiction it reports is settled with the user before the plan is written.

## The plan

The plan has two versions. Claude follows a detailed plan, and the user approves a brief of it. The user is not shown the detailed plan.

Write them in this order, because plan mode allows writing only the plan file:

1. Write the detailed plan to `PLAN.local.md` in the worktree root, with the grill conclusions at the top.
2. Draw the plan diagram.
3. Enter plan mode and write the brief as the plan file.

## The brief (what the user approves)

The brief fits on one screen and reads without knowledge of the code. It leaves out file paths, function names, requests, status codes and DB rows. It has five sections, in this order:

1. "What changes" says in a few plain lines what is different for the person using the product.
2. "Diagram" gives the full path of the plan diagram PNG.
3. "Checks" holds the grid and count line from phase 2.
4. "Decisions" gives each grill conclusion in one line. This includes every cut and every sibling copy left unfolded, with the reason.
5. "Post-merge tasks" repeats the list from the detailed plan, or says "None".

The plan diagram shows "today" and "after this change" side by side in the same layout, with the changed parts coloured. It covers the non-UI shape of the change (data flow, which part owns what, states, the order of calls). Draw it with the `drawio-skill` skill and save it in the worktree root as `plan-diagram.local.drawio` and `plan-diagram.local.png`. Never commit either file, and never open the PNG on the user's machine. A UI change gets screenshots or mockups in its place. A change with no structure to draw gets no diagram, and the brief says so in one line.

Everything the user decides is in the brief: every behaviour, every cut and every expected result. The detailed plan adds only how the change is built.

If the detailed plan ever has to differ from the approved brief on a behaviour, a cut, an expected result or the scope, stop and tell the user before going on. That applies when approval feedback changes it and at any point in phases 4-11. A difference in how the change is built needs no report.

## The detailed plan (what Claude follows)

**Unification and shared-code work needs a sibling sweep before the plan is written.** If the change moves code into a shared layer, unifies services, or touches code that exists once per service, search every service for other copies of the same thing (Sonnet `Explore` agents), and have the pre-plan read cover the touched files end to end, not just the parts the issue names. Copies are often in the same file, next to the code being folded. Put every copy found in the plan under a **Sibling copies** section, and fold them all by default. A copy may be left only if it differs on purpose, and the plan says why. "Out of scope" or "not named in the issue" is not a reason. The richer copy becomes the shared standard. If the fold is large, ask how to sequence it, never whether to do it. Unification passes keep folding exactly what the issue lists and leaving the rest. For example, #1737 moved the reply rules and `ask_question` into the shared engine and left the per-service session hooks and session sidebar copied four times in the same files.

The detailed plan ends with three sections:

- **Acceptance checks**: the phase 2 runbook, copied in verbatim. This is the source for the phase 7 probes and the PR test tasks. Do not re-author, extend or reorder it. If writing the plan exposes a gap, say so and ask, because that is a behaviour decision and not a planning one.
- **Claude decides alone**: the forks most likely to come up in phases 4-11, each marked either with the answer Claude applies or with "stop and ask".
- **Post-merge tasks**: work that can only happen after the PR merges, with where it runs. That means running a script or backfill against a real environment, applying infra, flipping a flag, a migration step, or a behaviour check that can only run after the merge (a migration result on dev, a workflow that only runs on develop). Opening a deployed page to look at it is never a post-merge task. Write "None" when there is nothing. Each entry becomes its own task in the task list after phase 12, and an open one puts `*TODO*` on the session name instead of `*DONE*`.

Example:

```markdown
## Acceptance checks
- Live test (UI): open a plan with no rows, click Export > Slides. Expect POST /api/fintory/export → 200 and a .pptx with 1 title slide, 0 data slides.
- Live test (backend): same POST with another team's plan id. Expect 403, no export row written.
- PR test tasks: the two above, plus "export a plan with 50 rows; deck has 50 rows across data slides".

## Claude decides alone
- No empty plan in the seed data: create one in the local DB.
- Button label or position differs from the plan: fine, test the behaviour.
- 403 comes back as 404: stop and ask.

## Post-merge tasks
- After the develop deploy, run the export-row backfill script against dev.
```

## Approval

Before `ExitPlanMode`, Read `c:/installers/declauding/declauding/references/register.md` and check the brief sentence by sentence against it. Passing the declaude-gate hook is not that pass. Check claims as well as style: every universal claim and every "before → after" must match the code.

The declaude-gate hook can reject the brief Write. Never send `ExitPlanMode` in the same tool batch as the Write. Write the brief, read the result, fix every hit until the Write returns success, and only then call `ExitPlanMode` alone. A rejected Write leaves the approval dialog with no plan in it.

Then present the brief for approval. Anything that needs the user's explicit yes is its own direct question, never a line inside the brief.

On approval, add the approved brief to the top of `PLAN.local.md` and apply any change the approval asked for to the detailed plan below it. Never commit this file. When committing, stage files explicitly, never `git add -A`.
