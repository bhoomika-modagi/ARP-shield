# ARP Shield: Backend

Spring Boot 3.5 / Java 21 / MySQL 8 / Flyway / JWT. **Defensive monitoring only**: it observes and reports.
It never sends, injects or modifies network traffic, and "BLOCKED" is an inventory label, not a network action.

## Status

| Done | Not yet |
|---|---|
| 13-table schema, Flyway V1-V3, dev seed data | OUI vendor lookup |
| JWT login, BCrypt, RBAC, login and password-change rate limiting, append-only audit | IPv6 neighbour discovery |
| Devices, alerts, ARP events, notifications, audit, admin users, account APIs | Email / Slack / SIEM delivery |
| Dashboard summary, analytics, topology, reports (snapshots + CSV), settings APIs | Server-side PDF (the UI prints to PDF) |
| **Pcap4J passive ARP capture** on an administrator-authorized interface | Multi-interface / multi-network monitoring |
| **Detection engine**: 6 rules + multi-indicator risk, correlation, deduplication, rule toggles | Shared state for scale-out |
| Monitoring sessions, device inventory + IP-MAC history | Running the integration tests and Docker images (written, not yet run) |
| **STOMP WebSocket push** of alerts and monitoring status, JWT-authenticated | |
| Clearly-labelled DEMO events (opt-in) | |

See [docs/detection-rules.md](docs/detection-rules.md) for the rules, risk model, correlation and limitations.

## Run it

Prerequisites: JDK 21, Maven 3.9+, MySQL 8.

```sql
CREATE DATABASE arpshield CHARACTER SET utf8mb4;
CREATE USER 'arpshield'@'%' IDENTIFIED BY 'change_me';
GRANT ALL ON arpshield.* TO 'arpshield'@'%';
```

```bash
cp .env.example .env            # edit DB_PASSWORD and JWT_SECRET (>= 32 chars)
SPRING_PROFILES_ACTIVE=dev mvn spring-boot:run
```

* `dev` profile loads sample data (`db/seed`, every alert flagged `demo=true`) and creates three **dev-only** users:
  `admin@arpshield.local / Admin@123`, `analyst@arpshield.local / Analyst@123`, `viewer@arpshield.local / Viewer@123`.
* Without `dev` (production) no sample data or default users exist. Set `BOOTSTRAP_ADMIN_EMAIL` and
  `BOOTSTRAP_ADMIN_PASSWORD` once to create the first admin when the users table is empty.
* Swagger UI: http://localhost:8080/swagger-ui.html (disable with `SWAGGER_ENABLED=false`).
* Health: `GET /actuator/health`.

### Packet capture prerequisites

Capture needs a native library and OS privileges. ARP Shield does not try to bypass either: if they are missing,
`POST /api/monitoring/start` returns `503 CAPTURE_UNAVAILABLE` with instructions.

* **Windows:** install [Npcap](https://npcap.com) (WinPcap-compatible mode not required).
* **Linux:** `sudo apt install libpcap-dev`, then either run as root or grant the JVM the capability:
  `sudo setcap cap_net_raw,cap_net_admin=eip $(readlink -f $(which java))`.
* **macOS:** libpcap is built in; give your user access to `/dev/bpf*` (or run with sudo).

First use: an **administrator** authorizes an interface (`PUT /api/monitoring/interfaces/authorization`, or set
`MONITORING_INTERFACE`), then an admin/analyst calls `POST /api/monitoring/start`. Set `GATEWAY_IP` to enable the
gateway rule. Without real traffic you can still demo the flow: with `DEMO_MODE_ENABLED=true` (on in the `dev`
profile) `POST /api/monitoring/demo-event` stores a synthetic alert titled "(DEMO EVENT)".

Connect the frontend: set `VITE_USE_MOCK_DATA=false` and `VITE_API_BASE_URL=http://localhost:8080/api`.

## API summary

All responses use `{ success, data, message, error:{code,message}, timestamp }`. List endpoints return a JSON array and
the total match count in the `X-Total-Count` header.

| Method & path | Roles | Notes |
|---|---|---|
| `POST /api/auth/login` | public | Returns `{ token, user }`; 5 failures / 15 min per IP and per email -> 429 |
| `GET /api/auth/me`, `POST /api/auth/logout` | any | logout writes an audit entry |
| `GET /api/devices`, `/{id}`, `/{id}/history` | any | filters: `q, trust, type, online, minRisk, limit` |
| `PATCH /api/devices/{id}/trust` | ADMIN, ANALYST | body `{ "trustStatus": "TRUSTED" }`, record only |
| `GET /api/alerts`, `/{id}` | any | filters: `severity, status, type, q, from (yyyy-MM-dd), limit` |
| `PATCH /api/alerts/{id}/acknowledge\|investigate\|resolve\|dismiss` | ADMIN, ANALYST | validated transitions, 409 otherwise |
| `GET /api/dashboard/summary` | any | score + reasons, KPIs, gateway, recent alerts (all computed from the DB) |
| `GET /api/analytics/alerts\|severity\|events\|risk?range=24H\|7D\|30D\|90D\|CUSTOM&from&to` | any | `/api/analytics/devices` for device risk; empty risk buckets are `null`, not 0 |
| `GET /api/network/topology` | any | devices, gateway, LAN links and alert-based SUSPECT links; nothing invented |
| `GET /api/arp-events` | any | filters: `q, operation, limit`; ARP metadata only |
| `GET /api/reports`, `POST /api/reports/generate`, `POST /api/reports/export` | ADMIN, ANALYST | snapshots computed from live data; CSV for alert/threat/device/activity/audit (audit: ADMIN only); spreadsheet formulas in values are neutralised |
| `GET /api/settings`, `PUT /api/settings` | any / ADMIN | detection toggles, thresholds, windows, risk weights; validated and audited; applied on next monitoring start |
| `PATCH /api/auth/me`, `POST /api/auth/change-password` | any | name only; password change needs the current password |
| `GET /api/audit-logs` | ADMIN | filters: `action, q, limit` |
| `GET /api/monitoring/status`, `/sessions` | any | counters, last error, session history |
| `GET /api/monitoring/interfaces` | ADMIN, ANALYST | host interfaces + authorization flag |
| `PUT /api/monitoring/interfaces/authorization` | ADMIN | body `{ "name": "eth0", "authorized": true }` |
| `POST /api/monitoring/start`, `/stop` | ADMIN, ANALYST | start body `{ "interfaceName": "eth0" }` (optional) |
| `POST /api/monitoring/demo-event` | ADMIN, ANALYST | only when `DEMO_MODE_ENABLED=true`; alert is labelled DEMO |
| `GET /api/notifications`, `PATCH /{id}/read`, `POST /read-all`, `DELETE` | any | own notifications only |
| `GET/POST /api/admin/users`, `PATCH/DELETE /api/admin/users/{id}`, `POST .../{id}/reset-password` | ADMIN | cannot modify self or remove the last admin |

## WebSocket

Endpoint `ws://localhost:8080/ws` (STOMP over plain WebSocket). The HTTP upgrade is open but the **CONNECT frame must
carry `Authorization: Bearer <jwt>`**; invalid or expired tokens, `SEND` frames, and subscriptions outside `/topic/**`
are rejected. Topics:

* `/topic/alerts`: `{ type:"SECURITY_ALERT", alertId, severity, alertType, sourceIp, sourceMac, riskScore, timestamp, isDemo, update, escalated }`.
  Sent only **after** the database commit, for new alerts and for updates of an existing one.
* `/topic/monitoring`: `{ type:"MONITORING_STATUS", state, interfaceName, packetsProcessed, arpPackets, eventsDetected, alertsGenerated, timestamp }` every 5 s and on start/stop.

A token that expires mid-connection is not re-checked until the client reconnects.

## Design notes

* **Roles are re-read from MySQL on every request**, so disabling a user or changing a role is effective immediately.
* **Audit rows commit in the same transaction** as the action they describe; failed logins are audited too.
* **Alert status changes use optimistic locking** (`@Version`): concurrent edits give 409 instead of silent overwrite.
* `ddl-auto=validate`: Flyway owns the schema, Hibernate only verifies it matches.
* Public self-registration is deliberately **not** exposed (the spec lists `/auth/register`); accounts are created by an admin.
* Login rate limiting is in-memory (single instance). Use a shared store if you scale out.
* `remoteAddr` is used for client IP. Behind a reverse proxy, set `server.forward-headers-strategy=native` and trust only your proxy.

## Verification status (what was and was not actually run)

| Part | Status |
|---|---|
| Detection engine, risk engine, `MacUtil` | Compiled and **executed: 53 tests pass** (detection, risk, settings validation, MAC utils, analytics bucketing, security score, CSV injection protection, topology). A deliberately broken risk weight made 2 of them fail, so the tests do detect regressions |
| All 154 source files (main + test) | Parse cleanly; no reference to a missing project class |
| Spring wiring, JPA mappings vs Flyway SQL, Pcap4J calls, STOMP, Mockito tests of the services | **Written but not compiled or run** (the build sandbox has no Maven, network, MySQL or libpcap). Run `mvn test`, then start with the `dev` profile, and report any error. Most likely first-run issues: a `ddl-auto=validate` schema mismatch, or a dependency version Maven cannot resolve |
| Capture against a real network | Not exercised. Test it first on a network you own, using the dev profile and `POST /api/monitoring/demo-event` to check the dashboard flow independently of capture |

## Tests

```bash
mvn test
```
Unit tests cover status transitions, severity thresholds, JWT, the rate limiter, `AlertService` and
`AlertIngestService` (Mockito), the whole detection engine and risk model (19 engine scenarios from the spec plus 5 risk-model tests),
`MacUtil`, and `PassiveOnlyTest`, which fails the build if any source file uses a packet-sending API.
Integration tests (Testcontainers MySQL) are in `src/test/java/com/arpshield/integration/`: they check that the Flyway schema matches the entities and exercise authentication, roles, audit, reports and settings. They are skipped when Docker is not available. Capture against real traffic is not covered by automated tests. See `../docs/testing/TESTING.md`.
