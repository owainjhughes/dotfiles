---
name: dry-search
description: "Read-only DRY audit of one topic across the whole codebase (e.g. /dry-search ai assistant). Finds every per-service copy of the topic's code, separates the parts that should differ (prompts, domain copy) from everything else, and reports each duplicate that should live in shared code. Changes nothing."
disable-model-invocation: true
---

# /dry-search <topic> — find code that should be shared

The argument is a topic, such as `ai assistant`, `session sidebar` or `export menu`. The job is to find every piece of code that implements that topic, in every app, service and package, and report each place where the same thing is written more than once.

This skill only looks and reports. It edits no file, commits nothing, and files no issue. At the end it offers to file issues, and files them only on an explicit yes.

## The standard

Something used in more than one place lives once, in shared code. A per-service copy is allowed only for content that really differs between services: prompts, domain wording, domain types, and the small adapter that maps the shared engine onto that service's data. Everything else is a finding. That covers UI components, hooks, layout constants, animation, session handling, API route plumbing, validation schemas, persistence, DB tables and tests.

Take the AI assistant as an example. Four services have it, and the only real difference between them is the prompts and how a proposal is applied to each service's data. So every other piece of UI and backend code in it should be shared.

"It works", "it was out of scope last time" and "the shapes differ slightly" do not excuse a copy. Small drift between copies makes the case for folding stronger, because the copies are already diverging.

## Process

### 1. Fresh tree
The main checkout is often behind `develop`, so a stale audit reports code that is already gone. Run `git fetch origin develop` and add a detached worktree at `origin/develop` under `.claude/worktrees/dry-search-<topic-slug>`. Do all reading there. Remove it at the end (step 6).

### 2. Map the topic
Find every file that belongs to the topic, across `apps/`, `packages/` and every service. Search by name, import graph and behaviour, not just by the topic's words. A copy may be named differently in each service (for example `useCanvasAiSessions` and `useGreetoryAiSessions`). Start from the shared module if one exists, then follow every import of it and every file that does the same job without importing it.

For a large topic, fan out one subagent per service (model sonnet) to list that service's files for the topic and the role each file plays. Tell each subagent it is read-only, must use Read / Grep / Glob and not shell commands for files, and must return paths with a one-line role for each, not file dumps.

Build a role table. Each row is a role (the panel wrapper, the session hook, the backend route, the system prompt and so on). Each column is a service plus the shared layer, and each cell is the file that fills that role, or empty.

### 3. Compare each role
For every row with more than one filled cell, compare the copies properly. A matching file name does not show the code is shared, and a different name does not show it isn't.

- Normalise service names, ID names, semicolons, quote style and comments, then diff. Record how many lines differ out of the total.
- Classify each copy as **identical** (only names differ), **same logic** (cosmetic differences only), **drifted** (same job, behaviour has diverged), or **legitimately different** (the difference is prompts, domain wording or domain mapping).
- For drifted copies, name the behaviour that differs. A fix or feature present in one copy and missing from the others is the most valuable thing this audit finds, because it is a live bug in the other services.
- Check for partial folds too. A shared version may exist while one service still keeps its own copy, or a shared constant may be redefined locally.

Look inside files as well as at whole files. A wrapper can be 80% per-service logic and still contain a copied 50-line component, a block of layout constants, or three identical effects.

### 4. Verify before reporting
Every finding needs evidence from step 3: the paths, the line ranges and the diff count. Drop anything you have not actually compared. "Probably similar" is not a finding.

### 5. Report
Lead with one paragraph saying how much of the topic is shared today and how much is copied. Then give:

1. **Findings**, most valuable first (drifted copies with a missing fix, then identical copies, then same-logic copies). For each one, say:
   - what is duplicated, in one plain sentence;
   - where each copy is (`path:line-range`);
   - how similar the copies are, with the classification and the diff count;
   - which copy is richest, since that copy should become the shared version;
   - where the shared version should live (the existing shared module if there is one).
2. **Legitimate differences**: the per-service parts left alone and why, so the user can challenge the baseline.
3. **Gaps**: services that lack the topic entirely, listed in one line with no recommendation. They are not a DRY problem.

Then offer to file the findings as issues, and stop.

### 6. Cleanup
Move the Bash cwd back to the main checkout, delete the step 1 worktree folder with `rm -rf` (`git worktree remove` fails on long paths on this machine), and run `git worktree prune`. Leave nothing behind.
