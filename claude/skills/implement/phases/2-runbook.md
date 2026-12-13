# Phase 2. Test runbook

Settle the runbook before any plan exists: the scenarios that define "working", each with its expected result. What the change should do is the user's decision, so the runbook is theirs.

- **They supplied one** (with the request, or at any point during the grill): it is the spec. Interrogate it instead of your own guess at the behaviour. Which scenarios are missing, what the denial path returns, what an empty dataset does, where it contradicts the code as it stands. Their answers amend it. Never rewrite, extend or reorder it silently.
- **They did not**: draft one from the grill conclusions.

Each entry names the action, the request where there is one, and the expected response and DB row. Write them from the requirement, never from an imagined implementation.

A runbook that can only pass proves nothing. The same agent drafts it, builds the change and grades it, so it drifts towards cases the code already handles. Draft against that:

- **Every entry must be able to fail.** Ask of each one: would it fail on the code before this change, or on a plausible bug in it? If not, it is a regression check. Keep it only if it guards something the change touched, and tag it `[regression]` in the runbook so the user sees how few entries test the new behaviour.
- **Include adversarial entries.** Each change needs its own negative and boundary cases, not only the happy path plus one denial. That means every role the change distinguishes (owner, editor, viewer, stranger, signed out), the edge of every limit (at the cap and one over, empty, maximum length), and attempts to get around the new behaviour (the old URL, a direct API call past the UI gate, mobile vs desktop paths to the same action). If a role or path exists and the runbook skips it, say why.
- **One expected result per entry.** No "404 or 403", no "200 or 204". If the right answer is unknown, that is a question for the user in this phase, not slack for phase 7.
- **Check the substance, not just the status code.** An export entry checks what is in the file, a save entry checks the DB row or the value after reload, and a UI entry checks the specific element rather than something that happens to match.
- **Every pre-merge entry must be runnable before the merge.** `migrate.yml` and `smoke-deployed.yml` cannot go green on a feature branch (see the migrate-dispatch-needs-long-lived-branch memory), so a check that needs them is a post-merge task in the plan, never a runbook entry.

The runbook needs no separate approval. The full runbook goes into the detailed plan's acceptance checks, which Claude follows. The user reviews it as a grid in the plan brief.

## The grid the user sees

Turn the runbook into a grid in plain words, with no requests, status codes or DB rows. Rows are who acts, columns are what they do, and each cell says what happens. Every runbook entry maps to one cell, and every cell maps to an entry. A role or case the runbook skips shows as an empty cell, so fill it or say why it is empty.

Under the grid, give one line with the count of checks and how many test the new behaviour against how many are tagged `[regression]`.

Example, for the entry "POST /api/fintory/export with another team's plan id, expect 403, no export row written" and its siblings:

```markdown
| Who | Exports own empty plan | Exports own 50-row plan | Exports another team's plan |
|---|---|---|---|
| Owner | Deck with a title slide only | Deck with all 50 rows | Blocked, nothing saved |
| Viewer | Blocked | Blocked | Blocked |

6 checks: 5 test the new behaviour, 1 guards old behaviour.
```
