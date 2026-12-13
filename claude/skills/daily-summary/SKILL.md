---
name: daily-summary
description: Summarise today's coding activity as a short Slack-ready bullet list, one line per pull request with its link nested underneath. Use when the user types /daily-summary or asks for a daily summary, standup update, or "what did I do today" for Slack.
---

# Daily summary

Write a Slack-ready list of what the user did today, one entry per pull request.

## 1. Collect the pull requests

Run in Bash. The window is the local calendar day, or the date the user names.

```bash
since=$(date +%Y-%m-%dT00:00:00%:z)
gh search prs --author @me --updated ">=$since" --limit 100 \
  --json number,title,state,url,repository,createdAt,closedAt
```

The search covers every repository, and it returns open, merged and closed pull requests.

`updated` also moves when someone else comments, so keep a pull request only if one of these happened inside the window:

- it was created
- it was merged or closed
- the user pushed a commit to it (`gh pr view <n> --repo <owner/repo> --json commits`, compare `authoredDate`)

Only the third check needs the extra call, and only for pull requests that fail the first two.

## 2. Write the list

Reply with a single code block, so the user can copy it straight into Slack.

```
- GitHub Issues
    - Fixed X and Y
        - https://github.com/owner/repo/pull/123
    - Changed A to B
        - https://github.com/owner/repo/pull/124
```

Rules for each entry:

- The first line says what the pull request does, in a few words. One short sentence is the maximum.
- Rewrite the title into plain past tense. Drop the conventional-commit prefix (`fix(db):`), issue numbers and jargon a teammate outside the task would not know.
- If the title alone is unclear, read the body with `gh pr view` before writing the line.
- The link sits on its own line, nested one level under its explanation.
- The first line is always `- GitHub Issues`, with no indent. Slack pastes a list whose first line is indented as plain text, so this line is what lets the rest nest.
- Start each explanation with four spaces then `- `, and each link with eight spaces then `- `. Slack turns these into its own nested bullets on paste, so never write literal `•` or `◦` characters.
- Leave out bold, headings, an intro line and totals.

If the search returns no pull requests for the window, say so in one sentence.
