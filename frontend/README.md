# ARP Shield: Frontend

React 19 + TypeScript + Vite + Tailwind v4 SOC-style dashboard for the ARP Shield defensive monitoring platform.
It is detection and reporting only. It never sends, injects or modifies network traffic.

## Quick start

```bash
npm install
cp .env.example .env      # VITE_USE_MOCK_DATA=true by default
npm run dev               # http://localhost:3000
npm run lint              # type-check
npm run build
```

## Mock mode vs real backend

| `VITE_USE_MOCK_DATA` | Behaviour |
|---|---|
| `true`  | Everything runs on built-in **DEMO** data in the browser. A banner says so, and generated alerts are labelled `DEMO EVENT`. Nothing here is real detection. |
| `false` | Auth, alerts, audit logs, admin and monitoring call the Spring Boot API (`VITE_API_BASE_URL`) and live alerts arrive over STOMP/WebSocket (`VITE_WS_URL`). |

### Development-only accounts (mock mode)

| Role | Email | Password |
|---|---|---|
| ADMIN | admin@arpshield.local | Admin@123 |
| ANALYST | analyst@arpshield.local | Analyst@123 |
| VIEWER | viewer@arpshield.local | Viewer@123 |

These are fake and only exist in the browser mock. They must never be used in a real deployment.

## Roles

| Capability | ADMIN | ANALYST | VIEWER |
|---|:-:|:-:|:-:|
| View dashboard, devices, alerts, analytics | yes | yes | yes |
| Start/stop monitoring, change alert status | yes | yes | no |
| Reports | yes | yes | no |
| Audit logs, user administration | yes | no | no |

The UI hides what a role cannot use, but the server enforces the same rules (`@PreAuthorize` and URL rules), and is the authority.

## Status: wired to the backend

With `VITE_USE_MOCK_DATA=false` every page reads real data from the Spring Boot API:

| Page | Source |
|---|---|
| Login, Account, Administration | `/auth/*`, `/admin/users` (JWT, roles enforced by the server) |
| Dashboard | `/dashboard/summary` (score + reasons, KPIs, gateway, recent alerts) + live WebSocket pushes |
| Devices, device drawer/detail | `/devices`, `/devices/{id}` (IP-MAC history), trust changes `PATCH /devices/{id}/trust` |
| Security Alerts, alert detail | `/alerts` (+ acknowledge / investigate / resolve / dismiss) |
| ARP Events | `/arp-events` (optional live tail) |
| Network View / Overview | `/network/topology`, built only from observed devices and open alerts |
| Analytics | `/analytics/*` with 24H / 7D / 30D / 90D / custom ranges |
| Reports | `/reports` (snapshots computed from live data), CSV export `/reports/export`, PDF via browser print |
| Audit Logs | `/audit-logs` (admin) |
| Settings | Account (name, password) and Detection thresholds (`/settings`, admin-only edits, audited) |
| Notifications | `/notifications` per user, plus WebSocket-triggered refresh and optional browser notifications |

With `VITE_USE_MOCK_DATA=true` the same pages run on demo data derived from one small set of mock devices and alerts, so
charts, topology, score and reports always agree with each other. A banner says DEMO MODE. Demo data is never presented as detection.

### Things that were removed because the product cannot back them

The original mock UI claimed capabilities that do not exist. They were removed rather than left as decoration:
MFA/YubiKey "protected" status, API-token generation, fake "active sessions", a fixed 25-node topology with an invented
WAN address, "Dynamic ARP Inspection" and VLAN labels, a network picker for networks that are not monitored, an always-on
"MONITORING - LIVE" badge, random "live" ARP events, a score-history chart with no stored history, and export buttons that only
showed a toast. Quarantine/auto-block controls were removed earlier: ARP Shield only observes and reports.

## Verifying the logic without a browser

```bash
npm run verify:utils     # compiles the pure utils with tsc --strict, then runs 8 scenario checks
```
Covers range bucketing, analytics aggregation (empty buckets stay null), the security score (identical formula to the backend),
topology building and layout. Component, hook and service tests (Vitest + Testing Library) are in `src/**/*.test.tsx`: run `npm test`. See `../docs/testing/TESTING.md` for what has been executed.

## Verification status

| Part | Status |
|---|---|
| Pure utils (analytics, score, topology, layout) | Compiled `--strict` and **executed: 8 checks pass** |
| All 74 source files | Type-checked against typed stubs for React, axios, STOMP and the router (icons/charts typed loosely): **no errors in project code**. Not yet built with the real packages |
| Pages, routing, charts, WebSocket in a browser | **Not run.** Run `npm install && npm run lint && npm run build && npm run dev`, point it at the backend, and report anything that breaks |
