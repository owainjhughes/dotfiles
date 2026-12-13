# Postmortem shape

File: `docs/ops/incidents/YYYY-MM-DD-<slug>.md`, in its own PR, with `Refs #<record>`. English first, then a Japanese mirror under `---`. Example: `docs/ops/incidents/2026-10-30-prod-database-out-of-disk.md`.

## Sections

| Section | Content |
|---|---|
| Header table | Record, severity, outage window, data loss, users affected |
| Summary | One paragraph: what failed, why nothing caught it, what users saw |
| Impact | Availability, users, production data, downstream copies, notices |
| Timeline | Table in JST, from the first cause to recovery. Point to the record for the full evidence |
| Root cause | The mechanism. State what is unconfirmed as unconfirmed |
| Contributing factors | Why it was not caught or prevented. Each one is a missing system or process, never a person |
| What went well | Short and factual |
| Actions | Action, owner (by role), issue or PR |

## Rules

- Every figure comes from the record's evidence. Facts the humans supplied are marked "reported".
- Ask the Incident Lead for the owner of each action, and file an issue for every action without one.
- If a fact in the record changes, fix the postmortem in the same pass.
