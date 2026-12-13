# Notices and reports

The Incident Lead decides. The agent gathers the facts each decision rests on and records the decision with its reasons in the incident record.

## Customers

- `docs/ops/incident-response.md` §3 gives a Critical incident a 24-hour customer notice and a Major one 3 business days, counted from confirmation.
- This is an internal target. The terms of service let the service stop without notice (第12条), and no SLA or contract promises a notice. The bank answer files (`docs/security/bank-*.md`) are prepared drafts, not commitments.
- The admin broadcast only reaches accounts with marketing consent, so it cannot reach every account.
- "Customer" in §1 is not yet defined, and the notice channel is under review (#2138). Until that lands, ask the Incident Lead and record the answer.
- If a notice goes out, draft it from `docs/ops/incident-disclosure-template.md` as a comment on the record for the Japanese team to review.

## Personal data (APPI)

Notices to individuals and reports to the Personal Information Protection Commission apply only when personal data was leaked, lost or damaged. An outage alone does not trigger them.

## Telecommunications (MIC)

- Chattory makes Yourtory a notified telecom operator. A leak of the secrecy of communications is always reportable.
- An outage is reportable as a serious accident (施行規則 第58条) when it lasts 2 hours or more and affects 30,000 users or more, or lasts 1 hour or more and affects 1,000,000 or more. Source: https://www.soumu.go.jp/menu_seisaku/ictseisaku/net_anzen/jiko/judai.html
- Compare against the real account count from the prod database, recorded with its source.
