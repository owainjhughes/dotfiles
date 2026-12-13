# Evidence sources

Where to look during an incident, and the commands that worked on 2026-10-30. Project `fintory-470107`, Vercel scope `visit-space-com`.

## The site

- `curl` gets `429` with `x-vercel-mitigated: challenge` on every host. That is Bot Protection challenging a non-browser and is normal. Ask the human what their browser shows.
- The app's error screen ("エラーが発生しました") means the app is running but failing. Go to the runtime logs.

## Vercel runtime logs

*Errors in the last two hours:*

```bash
vercel logs --scope visit-space-com -p yourtory-web --environment production --no-branch --level error --since 2h -n 40 -x
```

- At most 50 lines per call, whatever `-n` says. To count requests, slice the window and split any slice that returns 50.
- Entries carry path, status and deployment only: no user, IP or browser.
- A page can return `200` and still show the error screen, because the error renders in the browser.

## Cloud SQL

*Instance state and disk:*

```bash
gcloud sql instances describe yourtory-prod --project fintory-470107 --format="value(state,settings.activationPolicy,settings.dataDiskSizeGb,settings.storageAutoResizeLimit)"
```

- Admin events (shutdowns, storage increases, updates): `gcloud logging read 'protoPayload.methodName:"cloudsql.instances" AND protoPayload.resourceName:"yourtory-prod" AND NOT protoPayload.methodName="cloudsql.instances.connect"'`. `databaseShutdownOutOfStorage` is the out-of-disk shutdown.
- Postgres log: filter `logName:"postgres.log"` on `resource.labels.database_id="fintory-470107:yourtory-prod"`. "database system was shut down at" with no redo means a clean restart.
- Disk by kind: Cloud Monitoring metric `cloudsql.googleapis.com/database/disk/bytes_used_by_data_type`, labels `Data` and `Wal`. Normal WAL is about 0.3 GB, so WAL growing while data stays flat means a slot nobody reads.
- `gcloud sql instances patch` flags: `--storage-size`, `--storage-auto-increase-limit`, `--activation-policy=ALWAYS`.

## Datastream and BigQuery

- `gcloud datastream streams describe yourtory-prod-cdc --location=asia-northeast1`: `state` and `updateTime`.
- Activity log `datastream.googleapis.com%2Fstream_activity`: the text is in `jsonPayload.message`, not `textPayload`. A healthy stream logs "CDC checkpointed" every minute.
- A restarted stream does not replay the stopped window. Compare prod and `postgres_raw` by ID (latest row per key, deletes excluded), and rebuild by delete-then-backfill (`docs/ops/analytics-warehouse.md`).

## Sentry

Use the Sentry MCP (`yourtoryinc`, project `javascript-nextjs`):

- `find_alert_rules`: `lastTriggered` shows whether an alert fired and when.
- `find_uptime_monitors`: check `status`. A monitor can exist and be `disabled`.
- `search_events`: errors in the window, with `user.id` when one was set.
- The production error alert also opens GitHub issues as `app/sentry`, labelled `bug`.

## Terraform

`gh run list --branch main --limit 20` and look at the Terraform runs. A failed `apply-*` job means that root's resources may not match the code or the docs.

## Prod database reads

These need prod credentials, so the human runs them in their own PowerShell window, outside Claude Code. Use `count(1)`, because PowerShell drops the `*` in `count(*)` on the way to `docker exec`.

```powershell
$p = Start-Process cloud-sql-proxy -ArgumentList '--port','5434','fintory-470107:asia-northeast1:yourtory-prod' -PassThru -WindowStyle Hidden; Start-Sleep 5; $pw = infisical secrets get PGPASSWORD --env=prod --plain --silent --projectId c99150da-f606-428b-9089-883b3d2d6e41; docker exec -e PGPASSWORD=$pw yourtory-db psql "host=host.docker.internal port=5434 user=yourtory_app dbname=yourtory_db" -c "SELECT count(1) FROM yourtory.users"; Stop-Process $p
```
