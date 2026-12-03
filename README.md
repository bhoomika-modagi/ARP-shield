<div align="center">

# 🛡️ ARP Shield
### **Real-Time ARP Spoofing Detection, Network Telemetry & Defense Platform**

*An enterprise-grade network intrusion detection and response platform built with **Java Spring Boot, React, WebSockets, Flyway/MySQL, and Docker**—featuring live ARP packet monitoring, automated risk scoring, topology mapping, attack simulation, and downloadable PDF forensic reports.*

<p>
  <img src="https://img.shields.io/badge/Java-Spring_Boot-6DB33F?style=for-the-badge&logo=springboot&logoColor=white" alt="Spring Boot" />
  <img src="https://img.shields.io/badge/Security-JWT_%2B_RBAC_%2B_Rate_Limit-EF4444?style=for-the-badge&logo=springsecurity&logoColor=white" alt="Spring Security" />
  <img src="https://img.shields.io/badge/Real--Time-WebSockets-0284C7?style=for-the-badge&logo=socketdotio&logoColor=white" alt="WebSockets" />
  <img src="https://img.shields.io/badge/Database-MySQL_%2B_Flyway-4479A1?style=for-the-badge&logo=mysql&logoColor=white" alt="MySQL & Flyway" />
  <img src="https://img.shields.io/badge/DevOps-Docker_%2B_GitHub_Actions-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker & CI" />
</p>

[🔄 Detection & Response Pipeline](#-detection--response-pipeline) • [✨ Core Capabilities](#-core-capabilities) • [🏗️ Architecture](#%EF%B8%8F-project-architecture) • [🚀 Quick Start](#-quick-start)

</div>

---

### 🔄 Detection & Response Pipeline

| Stage | Module | Action & Security Logic |
| :---: | :--- | :--- |
| **1** | **📡 Live Monitoring & Capture** | `MonitoringService` inspects live network interfaces and ARP request/reply frames across active `MonitoringSession`s. |
| **2** | **🧠 Risk & Anomaly Engine** | `AlertIngestService` & `RiskEngine` evaluate `IpMacMapping` conflicts, MAC vendor anomalies (`MacVendorResolverService`), and randomized MACs. |
| **3** | **🚨 Evidence & Timeline Capture** | Generates structured `SecurityAlert` records complete with `AlertEvidence` packets and chronological `AlertTimelineEntry` logs. |
| **4** | **⚡ WebSocket Live Push** | Broadcasts `AlertChangedEvent` and live telemetry streams over `WebSocketConfig` to the React SOC console. |
| **5** | **📄 Forensics & Mitigation** | Administrators verify/quarantine hosts, inspect network `TopologyController` maps, and export executive PDF reports via `PdfReportService`. |

---

### ✨ Core Capabilities

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>📡 Threat Detection & Attack Simulation</h3>
      <ul>
        <li><b>Real-Time ARP Telemetry:</b> Tracks live ARP traffic, device discovery, hostname resolution, and IEEE MAC OUI vendor lookups.</li>
        <li><b>Automated Risk Scoring:</b> Configurable detection thresholds (<code>DetectionConfig</code>) and multi-factor <code>RiskEngine</code> severity classification.</li>
        <li><b>Built-In Attack Simulator:</b> Dedicated <code>SimulationController</code> &amp; <code>SimulationService</code> to safely test ARP spoofing detection workflows.</li>
        <li><b>Network Topology View:</b> Visualizes discovered endpoints, gateways, and trust states (<code>TrustStatus</code>) across monitored subnets.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🛡️ Enterprise Security, Forensics & Ops</h3>
      <ul>
        <li><b>JWT Auth, RBAC &amp; Rate Limiting:</b> Hardened API layer with <code>JwtAuthenticationFilter</code>, role-based access, and <code>RateLimitingService</code>.</li>
        <li><b>PDF Incident Reports:</b> Automated generation of downloadable security &amp; compliance reports via <code>PdfReportService</code>.</li>
        <li><b>Full Audit Trail &amp; Alerts:</b> Tracks every administrative action in <code>AuditLog</code> alongside real-time user notifications.</li>
        <li><b>Dockerized &amp; CI-Tested:</b> Multi-container deployment via <code>docker-compose.yml</code>, Flyway schema migrations (<code>V1</code>–<code>V4</code>), and GitHub Actions CI.</li>
      </ul>
    </td>
  </tr>
</table>

---

### 🏗️ Project Architecture

<pre>
arp-shield/
├── .github/workflows/ci.yml              # Automated CI build &amp; security integration tests
├── docker-compose.yml                    # Full-stack containerized orchestration
├── docker-compose.capture.yml            # Host-network packet capture compose profile
├── database/
│   ├── migrations/                       # Flyway SQL migrations (V1–V4)
│   └── seed/V100__dev_seed_data.sql      # Development seed dataset
├── backend/                              # Java Spring Boot Security &amp; Telemetry API
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/main/java/com/arpshield/
│       ├── controller/                   # 15 REST Controllers (Alerts, Monitoring, Topology, Simulation, Reports, Auth...)
│       ├── detection/                    # RiskEngine, DetectionConfig, AlertCandidate
│       ├── monitoring/                   # MonitoringService, AlertIngestService, NotificationService
│       ├── security/                     # JWT Auth, RateLimitingService, OpenAPI/Swagger, SecurityConfig
│       ├── service/                      # PdfReportService, MacVendorResolverService, SimulationService, TopologyService...
│       ├── entity/ &amp; repository/         # JPA Domain Models &amp; Spring Data Repositories
│       └── websocket/                    # Real-time WebSocket configuration
└── frontend/                             # React + Vite SOC Dashboard (Nginx production container)
</pre>

---

### 🚀 Quick Start

#### Option 1: Run with Docker Compose (Recommended)
<pre>
cp .env.example .env
docker compose up --build
</pre>
*(For live host-interface packet capture mode, run `docker compose -f docker-compose.yml -f docker-compose.capture.yml up --build`.)*

#### Option 2: Run Backend & Frontend Locally
1. **Backend (Spring Boot + MySQL):**
   <pre>
   cd backend
   cp .env.example .env
   mvn spring-boot:run
   </pre>
2. **Frontend (React + Vite):**
   <pre>
   cd frontend
   npm install
   npm run dev
   </pre>

---

<div align="center">

### 👩‍💻 Built by **Bhoomika Modagi**
*Final-Year B.E. Computer Science & Engineering (2027) • Akshaya Institute of Technology, Tumkuru*

[![GitHub](https://img.shields.io/badge/GitHub-181717?style=flat-square&logo=github&logoColor=white)](https://github.com/bhoomika-modagi)
[![LinkedIn](https://img.shields.io/badge/LinkedIn-0A66C2?style=flat-square&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/bhoomika-modagi)
[![Email](https://img.shields.io/badge/Email-EA4335?style=flat-square&logo=gmail&logoColor=white)](mailto:bhoomikamodagi26@gmail.com)

</div>
