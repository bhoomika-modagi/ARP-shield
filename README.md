# ARP Shield

**ARP spoofing detection and network security monitoring for networks you are authorized to monitor.**

ARP Shield passively watches ARP traffic with Pcap4J, keeps a history of which MAC owns which IP, detects suspicious
changes, scores and correlates them into alerts, pushes them to a SOC-style dashboard in real time, and supports a
role-based investigation workflow with an audit trail, analytics and reports.

> **Defensive only.** It observes and reports. It never sends, injects or modifies traffic, never disconnects a device
> ("Blocked" is an inventory label), and contains no attack functionality. Monitor only networks you own or are authorized to monitor.
>
> **Honest by design.** Alerts say "potential indicator", scores are prioritisation aids, demo data is labelled `DEMO`,
> and the limitations are written down ([Limitations](#limitations), [`docs/SECURITY.md`](docs/SECURITY.md)).

![Architecture](docs/diagrams/architecture.svg)

## Features

* **Detection (6 rules + correlation):** IP-MAC mapping change, gateway MAC change, duplicate IP, unknown device, ARP frequency anomaly, rapid mapping changes, and a bonus when independent indicators occur together. Configurable weights, thresholds and windows. ([rules](detection-engine/documentation/detection-rules.md))
* **Alerts:** deduplicated and correlated, with evidence and a timeline; status workflow (acknowledge, investigate, resolve, dismiss) with validated transitions and optimistic locking.
* **Real time:** STOMP over WebSocket, pushed only after the database commit; the UI shows when the live connection is down.
* **Dashboard:** computed security score *with reasons*, KPIs, monitoring panel with interface selection, recent events.
* **Devices and baseline:** inventory, IP-MAC history that is never deleted, Trusted/Blocked labels (records only).
* **Analytics, network view, ARP events, reports** (CSV export with formula-injection protection; print to PDF), **audit log**, **notifications**.
* **Security:** JWT, BCrypt, ADMIN/ANALYST/VIEWER roles re-read on every request, login and password-change rate limiting, append-only audit, safe error handling.
* **Demo mode** that is explicit and never mistaken for real detection.

## Technology

React 19, TypeScript, Vite, Tailwind, Recharts, axios, STOMP · Java 21, Spring Boot 3.5, Spring Security, JPA, Flyway, JJWT, springdoc ·
Pcap4J (libpcap/Npcap) · MySQL 8 · Docker, nginx · JUnit, Mockito, Testcontainers, Vitest, Testing Library.

## Repository layout

```
ARP-SHIELD/
├── frontend/              React app (see frontend/README.md)
├── backend/               Spring Boot app (see backend/README.md)
├── database/              readable copies of the Flyway scripts (+ README)
├── detection-engine/documentation/   rules and risk model
├── docs/
│   ├── architecture/      architecture overview
│   ├── diagrams/          Mermaid sources + SVG/PNG (architecture, ER, sequence, use case, class, deployment...)
│   ├── api/endpoints.md   REST reference generated from the controllers
│   ├── testing/TESTING.md what is tested, what was executed
│   ├── project-report/    final-year report, chapters 1-9
│   ├── SECURITY.md  DEMO.md  TROUBLESHOOTING.md
├── scripts/               API-doc generator, SQL sync check
├── docker-compose.yml  docker-compose.capture.yml  .env.example
└── .github/workflows/ci.yml
```

## Prerequisites

JDK 21 and Maven 3.9+ · Node 22+ · MySQL 8 · (live capture) libpcap on Linux/macOS or Npcap on Windows plus capture privileges ·
(optional) Docker with Compose v2.

## Quick start

### A. Frontend only: demo mode, no backend (5 minutes)

```bash
cd frontend && cp .env.example .env     # VITE_USE_MOCK_DATA=true
npm install && npm run dev              # http://localhost:3000
```
Sign in with a demo button. A banner says *DEMO MODE*; everything is sample data.

### B. Full stack on your machine

```sql
CREATE DATABASE arpshield CHARACTER SET utf8mb4;
CREATE USER 'arpshield'@'%' IDENTIFIED BY 'change_me';
GRANT ALL ON arpshield.* TO 'arpshield'@'%';
```
```bash
cd backend && cp .env.example .env                # set DB_PASSWORD and JWT_SECRET (32+ chars)
SPRING_PROFILES_ACTIVE=dev mvn spring-boot:run    # dev = sample data + dev accounts + demo events
# in another terminal
cd frontend && echo "VITE_USE_MOCK_DATA=false" > .env && npm run dev
```
Dev accounts (public, **dev only**): `admin@arpshield.local / Admin@123`, `analyst@arpshield.local / Analyst@123`, `viewer@arpshield.local / Viewer@123`.
Without the `dev` profile there are no default users: set `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD` once to create the first admin.
Swagger UI: `http://localhost:8080/swagger-ui.html`.

### C. Docker Compose

```bash
cp .env.example .env        # set DB_PASSWORD, JWT_SECRET, BOOTSTRAP_ADMIN_*
docker compose up --build   # UI at http://localhost:3000, API on 127.0.0.1:8080 only
```
In this mode the backend runs unprivileged on the bridge network: everything works **except live capture** (a bridge-network
container cannot see your LAN). For live capture on Linux add the override, which uses the host network and grants only
`NET_RAW` and `NET_ADMIN`:
```bash
docker compose -f docker-compose.yml -f docker-compose.capture.yml up --build
```

## Packet capture setup

1. Install libpcap (`apt install libpcap0.8`) or Npcap (Windows, WinPcap-compatible mode).
2. Grant capture rights without running everything as root (Linux): `sudo setcap cap_net_raw,cap_net_admin=eip $(readlink -f $(which java))`.
   If rights are missing, `POST /api/monitoring/start` returns `503 CAPTURE_UNAVAILABLE`; ARP Shield never tries to work around the OS.
3. An administrator **authorizes** an interface: set `MONITORING_INTERFACE`, or use *Authorize* in the monitoring panel (`PUT /api/monitoring/interfaces/authorization`).
4. Set `GATEWAY_IP` to enable the gateway rule, then mark your real devices **Trusted** (this baselines their IP-MAC).
5. Choose the interface in the monitoring panel and press **START MONITORING**.

More in [`docs/TROUBLESHOOTING.md`](docs/TROUBLESHOOTING.md).

## Configuration

| Variable | Where | Meaning |
|---|---|---|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | backend | MySQL connection (no default password) |
| `JWT_SECRET` | backend | **required**, 32+ characters |
| `JWT_EXPIRATION_MINUTES` | backend | token lifetime (default 60) |
| `CORS_ALLOWED_ORIGINS` | backend | exact UI origin(s), comma separated |
| `SERVER_PORT` | backend | default 8080 |
| `BOOTSTRAP_ADMIN_NAME/EMAIL/PASSWORD` | backend | first admin, only while no users exist |
| `MONITORING_INTERFACE` | backend | interface to pre-authorize |
| `GATEWAY_IP` | backend | enables the gateway rule |
| `ARP_FREQUENCY_THRESHOLD` | backend | pins the per-minute threshold (0 = use the database setting) |
| `MONITORING_PROMISCUOUS` | backend | promiscuous capture (default false) |
| `DEMO_MODE_ENABLED` | backend | allow labelled demo events (never in production) |
| `SWAGGER_ENABLED` | backend | OpenAPI UI (default true locally, false in compose) |
| `SPRING_PROFILES_ACTIVE` | backend | `dev` = sample data + dev accounts. **Never on a real network** |
| `VITE_API_BASE_URL`, `VITE_WS_URL`, `VITE_USE_MOCK_DATA` | frontend | API, WebSocket (a relative `/ws` is resolved against the page), demo mode |

Detection thresholds, windows and weights are also editable by an admin in **Settings → Detection** (applied at the next monitoring start).

## API and real time

* REST reference (47 endpoints, generated from the code): [`docs/api/endpoints.md`](docs/api/endpoints.md); interactive: `/swagger-ui.html`.
* WebSocket: `ws://host/ws`, JWT in the STOMP `CONNECT` header; subscribe to `/topic/alerts` and `/topic/monitoring`.

## Testing

```bash
cd backend  && mvn test                      # unit + integration (integration needs Docker)
cd frontend && npm install && npm run lint && npm test && npm run verify:utils && npm run build
```
Details, and exactly what was executed vs only written: [`docs/testing/TESTING.md`](docs/testing/TESTING.md).

## Verification status (please read)

This code was produced in an environment **without Maven, the npm registry, Docker, MySQL or libpcap**. So:

| Part | Status |
|---|---|
| Detection engine, risk, analytics, score, CSV, topology, settings validation (backend) | compiled and **executed: 53 tests pass** |
| Frontend pure logic | type-checked `--strict` and **executed: 24 tests + 8 scenario checks pass** |
| All sources | parse cleanly; no dangling references to project classes; frontend type-checked against typed stubs with no errors in project code |
| Spring wiring, JPA mappings vs the Flyway SQL, Pcap4J calls, STOMP, Docker images, nginx config, component/integration tests | **written, not run**. Run the commands above and report anything that breaks. The most likely first-run issues: a `ddl-auto=validate` schema mismatch (the integration test will pinpoint it) or a dependency version Maven/npm cannot resolve |
| Live capture on real traffic | not exercised |

## Limitations

First-seen baseline can learn an attacker present at that moment · DHCP churn can raise false positives · visibility depends on
where the interface sits (switched networks need a mirror port) · scores are heuristics, not proof · IPv4 ARP only ·
single node · no MFA/TLS termination in the provided setup · no independent security review. See [`docs/SECURITY.md`](docs/SECURITY.md).

## Documentation

[Architecture](docs/architecture/ARCHITECTURE.md) · [Security model](docs/SECURITY.md) · [Demo guide](docs/DEMO.md) ·
[Troubleshooting](docs/TROUBLESHOOTING.md) · [Testing](docs/testing/TESTING.md) · [Detection rules](detection-engine/documentation/detection-rules.md) ·
[Database](database/README.md) · [Project report](docs/project-report/README.md)

## Future enhancements

Multiple interfaces/networks, IPv6 NDP, email/Slack/SIEM delivery, OUI vendor lookup, DHCP-aware baselines, ML-assisted
detection, MFA and token revocation, TLS in the deployment, browser end-to-end and load tests. See report Chapter 9.
