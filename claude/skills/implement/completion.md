# Completion and the final report

Report done only when: verify green, live test passed (or reported as not testable, with the probe), Codex findings resolved or explicitly skipped with reasons (or Codex reported as out of credits), PR open, PR checks green (or the remaining red reported per phase 11, with that task still in_progress), the run's processes stopped. Phase 12 stays open until the user says the session is done.

Final message: plain-English wrap-up (no jargon), branch name, PR link, the live-test outcome line, the CI result, any left-out scope offered as follow-up issues, the post-merge tasks still to do (if any), every throwaway test resource the live test left behind (name, where, how to delete), and the test runbook played back with results.

Play back the runbook from the plan's acceptance checks, in its order, with each entry annotated by what phase 7 did to it: passed, failed and fixed, or not exercised with the reason. Add only the detail needed to follow it without opening the code: where to run it (the PR's preview deploy, or local when the preview cannot exercise the change), any data setup needed first (for example "create a plan with no rows"), and the exact clicks or requests. Never add, drop or reorder entries, so a result maps straight back to a PR checkbox.

Start every entry with its status tag in capitals and brackets, before the number: `(PASSED) 1. …`. Entries that did not simply pass use `(FAILED)`, `(FIXED)`, `(PARTIAL)` or `(NOT RUN)` in the same spot, so the user can spot them at a glance. Use the strict grading from phase 7. After the list, give the count of entries tagged `[regression]`. If every entry passed, say in one line which entry was the hardest to pass and why it could have failed. If you cannot name one, the runbook was too easy, and you say that.

**Never tell the user how or when to merge.** No merge command, no "once CI is green, run…", no reminder that merging is their call. State the PR's status and stop. Their words: "Dont tell me how or when to merge."
