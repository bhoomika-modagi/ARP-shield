# Database

MySQL 8, UTC timestamps, schema owned by **Flyway**. Hibernate only validates it (`ddl-auto=validate`).

| Script | Purpose | Loaded when |
|---|---|---|
| `migrations/V1__initial_schema.sql` | all tables, foreign keys, indexes, CHECK constraints, default tunables | always |
| `migrations/V2__detection_settings.sql` | duplicate-IP weight and window, correlation window, update throttle | always |
| `migrations/V3__reports_and_toggles.sql` | `reports` table, rule on/off switches | always |
| `seed/V100__dev_seed_data.sql` | sample devices, alerts (all flagged `demo`), timelines, audit rows | only with `SPRING_PROFILES_ACTIVE=dev` |

Dev users are created at startup by `DevDataSeeder` (never in SQL, so no password hashes are committed).

**Source of truth:** `backend/src/main/resources/db/`. The files here are copies for readers; `scripts/check-sql-sync.sh`
fails if they drift. Never edit a migration that has been applied anywhere: add a new `V4__...sql`.

ER diagram: [`docs/diagrams/er-diagram.svg`](../docs/diagrams/er-diagram.svg).

## Design notes

* A **device is identified by its MAC** (`uq_devices_mac`). The same IP can appear on several device rows over time, which is exactly what the duplicate-IP and gateway rules look for.
* `ip_mac_mappings` keeps **history forever**; only one mapping per IP is `is_current` (the accepted baseline). A different MAC claiming the IP is stored with `is_current = false`.
* `security_alerts.version` is an **optimistic-lock** column; `demo` marks synthetic alerts; the index `idx_alert_dedup` serves the deduplication lookup.
* `audit_logs` is append-only by construction: the entity is `@Immutable`, the repository exposes no update or delete, and no endpoint writes it except through the services that perform the audited action.
* Raw `arp_events` are metadata only (no payloads) and are purged after `event-retention-days` (default 7).
* CHECK constraints enforce roles, severities, statuses, trust states and 0-100 scores in the database itself, not only in Java.
