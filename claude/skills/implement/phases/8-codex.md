# Phase 8. Codex review (adversarial gate)

The review must be done by Codex. A different model family reviewing is the entire point. Never substitute a Claude-based review (no /code-review, no ultra).

- Run it yourself. Never pause the flow or ask the user to type `/codex:review`. The `codex:review` skill refuses model invocation, so launch the `codex:codex-rescue` agent in the background with a read-only review prompt: the full branch diff against `origin/develop`, and `PLAN.local.md` as the spec to check conformance against.
- Tell the agent to run Codex in the foreground and return Codex's final message verbatim. If it ran Codex as a background job anyway and cannot read the result, ask it for the output path and Read that file yourself. Codex's findings are the last lines after "Turn completion inferred".
- Prompt framing: flag real bugs, spec mismatches, and unnecessary complexity. Do NOT flag missing defenses for vanishingly-rare cases whose failure is benign.
- Filter findings through the same rule before acting: fix confirmed real issues in the batch without asking, and report defensive-coding suggestions to the user as "Codex suggested X, skipping because Y".
- If Codex fails on a usage or credit limit, never wait for the reset and never ask. Use any findings it produced before stopping, note "Codex review incomplete: out of credits" in the report and the PR's Notes for Reviewer, and move on to the next phase.
