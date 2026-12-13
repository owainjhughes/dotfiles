---
name: incident
description: >-
  Use when production (or staging) is down, broken or behaving wrongly and the work is to respond to it as an
  incident: find the cause, restore service, keep the incident record, decide on notices and regulator reports,
  and write the postmortem. Follows docs/ops/incident-response.md. Not for an ordinary bug with no outage
  (diagnose it normally) or for a planned rollback (docs/ops/release-rollback.md).
  Triggers on "/incident", "prod is down", "site is down", "can't connect to yourtory.com", "エラーが発生しました",
  "incident", "postmortem", "outage", "障害", "インシデント".
---

# Incident

Runs an incident from first report to merged postmortem, following `docs/ops/incident-response.md`. A good run restores service fast, records every fact with its source, leaves the decisions to the Incident Lead, and ends with a blameless postmortem and owned actions.

Worked example: the 2026-10-30 outage. Record #2135, postmortem `docs/ops/incidents/2026-10-30-prod-database-out-of-disk.md`.

## When to use / not

- **Use**: production or staging is down or degraded, data may be at risk, or someone asks for incident response or a postmortem.
- **Not**: a bug with no outage (diagnose normally); a planned rollback (`docs/ops/release-rollback.md`); a security finding with no live incident (`security-controls` skill).

## Flow

0. **Name the session.** `(Incident) Title`, for example `(Incident) Prod database out of disk`, in cyan. Once the record exists (step 4), add its number: `(Incident) #2135 Prod database out of disk`. Write the name on line one and `cyan` on line two of `~/.claude/session-titles/<id>.txt`, where `<id>` is `$CLAUDE_CODE_SESSION_ID`. The `session-label` mod runs `/rename` and `/color` from it when the turn ends. When the user says the session is done, put `*DONE*` at the front of the name.
1. **Find what is actually failing.** Probe the live system first. Read the deployed app's runtime logs, then the infrastructure it depends on. Do not start from recent PRs; check them only once a component is implicated. Sources and commands: [`references/evidence-sources.md`](references/evidence-sources.md).
2. **Restore service.** Prod changes need the Incident Lead's go-ahead, and often the human runs them. Give one exact command, after checking every flag with `--help`. Explain anything irreversible first (Cloud SQL disks cannot shrink).
3. **Verify recovery, including data.** Confirm the service answers, then that data survived (clean shutdown and restart in the Postgres log, data size before and after), then every downstream copy (compare prod and the BigQuery replica by ID).
4. **Open the incident record.** A private issue from `.github/ISSUE_TEMPLATE/incident-report.yml` (label `incident`), assigned to the Incident Lead, with the Supporting Engineer named. Add it to the Incidents project (org project 19) as In Progress. Record detection and confirmation separately, because the deadlines count from different times (plan §3).
5. **Preserve evidence.** Export the key log lines into a comment on the record. Cloud Logging keeps 30 days by default.
6. **Find the cause.** Fan out log and audit sweeps to a subagent. Ask the humans for what no log holds, such as emails received or actions taken in a console. Record those as reported.
7. **Decide notices and reports.** Severity, customer notice, channel and wording are the Incident Lead's decisions. Check the facts they rest on: personal data involved (APPI), the MIC outage thresholds against the real account count, and what the terms of service and contracts promise. Record each decision and its reasons in the record. Rules: [`references/notices.md`](references/notices.md).
8. **Remediate.** One issue or PR per action, each with an owner, linked from the record.
9. **Postmortem.** Blameless, in `docs/ops/incidents/YYYY-MM-DD-<slug>.md`, English then a Japanese mirror, within 10 business days of a Critical or Major incident (plan §4.5). Shape: [`references/postmortem.md`](references/postmortem.md).
10. **Close.** Link the postmortem in the record's last field. After a Critical incident, file the plan review (plan §6).

## Rules

- **Every fact comes from a check at its source.** A number the human gives is a lead. Count it yourself, and attribute it ("reported") when it cannot be checked. Prod counts come from the prod database, not the BigQuery replica, which can miss rows.
- **Never write "no alert fired" or "the monitor exists" without checking.** Check Sentry's alert `lastTriggered`, its uptime monitors' `status`, the GitHub issues opened by `app/sentry`, and the Terraform runs on `main`. A monitor in Terraform or the docs may be disabled or never applied.
- **Assume truncation.** `vercel logs --json` returns at most 50 lines per call. A slice that returns exactly 50 is cut off, so split it.
- **Read before overwriting.** Before editing an issue or PR body, fetch it and diff it against your copy. Teammates edit them too.
- **Blameless.** Name roles and systems, never a person as a cause.
- **Correct records the moment a fact changes.** Fix the record, the postmortem and the linked issues together, and say what was wrong.

## Checklist

- [ ] Service restored, and data and downstream copies verified
- [ ] Record open, with severity, Lead, Supporting Engineer, detection and confirmation times, on project 19
- [ ] Evidence exported before log retention runs out
- [ ] Notice, APPI and MIC decisions recorded with their reasons
- [ ] Every action has an owner and an issue or PR
- [ ] Postmortem merged and linked in the record
- [ ] Plan review filed after a Critical incident
