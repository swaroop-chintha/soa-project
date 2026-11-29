# Aegis Claims System — Backend Startup & Infrastructure Guide

**Date:** November 28, 2026  
**Architecture:** Multi-Module Spring Boot 3.3.4, Spring Cloud 2023.0.3, Netflix Eureka, Spring Cloud Gateway, PostgreSQL, FastAPI AI Assistant  

---

## 1. Prerequisites

Before launching the backend services, verify:

| Component | Minimum Version | Verified Active Version |
|---|---|---|
| **Java SDK** | JDK 17+ | OpenJDK 25.0.4 (Target `--release 17`) |
| **Apache Maven** | 3.8+ | 3.9.12 |
| **Python** | 3.10+ | 3.13.9 |
| **PostgreSQL** | 15+ | PostgreSQL 16/18 running on `localhost:5432` |
| **Databases** | Required logical DBs | `authdb`, `policy_db`, `claim_db`, `approval_db` |

### Environment Variables (`.env`)
The stack automatically loads configurations from `.env`. Ensure your `.env` contains:
```bash
SPRING_PROFILES_ACTIVE=prod
DB_HOST=localhost
DB_PORT=5432
DATABASE_USERNAME=your_db_username
DATABASE_PASSWORD=your_db_password
JWT_SECRET=d41d8cd98f00b204e9800998ecf8427e_aegis_secure_jwt_secret_key_2026_spring_boot_3_3_4
JWT_EXPIRATION_MS=86400000
EUREKA_SERVER_URL=http://localhost:9000/eureka/
```

---

## 2. Startup Phases & Dependency Order

The backend must be started in phased dependency sequence:

```
┌────────────────────────────────────────────────────────┐
│ Phase 1: Service Discovery                             │
│ Eureka Registry (Port 9000)                            │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Phase 2: Core Business Microservices                   │
│ - Auth Service (8084)        - OTP Service (8089)      │
│ - Policy Service Inst 1 (8081)                         │
│ - Claim Service Inst 1 (8082)                          │
│ - Approval Service Inst 1 (8083)                       │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Phase 3: High-Availability Scale Replicas              │
│ - Policy Service Inst 2 (8088)                         │
│ - Claim Service Inst 2 (8085), Inst 3 (8086)           │
│ - Approval Service Inst 2 (8087)                       │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Phase 4: Edge Routing & Gateway                        │
│ API Gateway (Port 8080)                                │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Phase 5: Intelligent AI Orchestrator                   │
│ FastAPI AI Assistant (Port 8090)                       │
└────────────────────────────────────────────────────────┘
```

---

## 3. Launch Commands

### A. Full Stack Startup (Single Command)
```bash
./start-backend.sh
./start-ai-service.sh
```

### B. Verification & Health Status
```bash
./status-backend.sh
./status-ai-service.sh
```

### C. Safe Shutdown Commands
To cleanly terminate instances without leaving stray processes:
```bash
./stop-backend.sh
./stop-ai-service.sh
```

---

## 4. Port Map & Process Reference

| Service | Instance | Host Port | Process Identification | Log Output |
|---|---|---|---|---|
| **Eureka Server** | 1 | `9000` | PID saved in `logs/eureka-server.pid` | `logs/eureka-server.log` |
| **API Gateway** | 1 | `8080` | PID saved in `logs/api-gateway.pid` | `logs/api-gateway.log` |
| **Auth Service** | 1 | `8084` | PID saved in `logs/auth-service.pid` | `logs/auth-service.log` |
| **OTP Service** | 1 | `8089` | PID saved in `logs/otp-service.pid` | `logs/otp-service.log` |
| **Policy Service** | 1 | `8081` | PID saved in `logs/policy-service-1.pid`| `logs/policy-service-1.log` |
| **Policy Service** | 2 | `8088` | PID saved in `logs/policy-service-2.pid`| `logs/policy-service-2.log` |
| **Approval Service**| 1 | `8083` | PID saved in `logs/approval-service-1.pid`| `logs/approval-service-1.log`|
| **Approval Service**| 2 | `8087` | PID saved in `logs/approval-service-2.pid`| `logs/approval-service-2.log`|
| **Claim Service** | 1 | `8082` | PID saved in `logs/claim-service-1.pid` | `logs/claim-service-1.log` |
| **Claim Service** | 2 | `8085` | PID saved in `logs/claim-service-2.pid` | `logs/claim-service-2.log` |
| **Claim Service** | 3 | `8086` | PID saved in `logs/claim-service-3.pid` | `logs/claim-service-3.log` |
| **AI Assistant** | 1 | `8090` | PID saved in `logs/ai-service.pid` | `aegis-ai-orchestrator/logs/ai-service.log` |

---

## 5. Troubleshooting & Diagnostics

- **Port Conflict (`address already in use`):**  
  Run `lsof -ti :<PORT>` and terminate only aegis processes via `./stop-backend.sh`.
- **Database Connection Failure:**  
  Verify Postgres is running with `pg_isready -h localhost -p 5432`.
- **Eureka Registration Delay:**  
  Clients have a 3-second heartbeat renewal (`lease-renewal-interval-in-seconds: 3`). Allow up to 10 seconds for initial discovery sync.
