# Aegis Claims System — Backend Audit, Testing, Validation & Project Review Report

**Evaluation Date:** October 30, 2026  
**Project Root:** `/Users/vybhavswaroop/Desktop/SOA project`  
**Architecture:** Spring Cloud Microservices with Netflix Eureka, Spring Cloud Gateway, JWT (HS512), Resilience4j, and PostgreSQL (Logical Multi-Tenant Schemas)  
**Overall Readiness:** **READY FOR LIVE EVALUATION** (61/61 Maven tests passed, 17/17 Integration/Failover scenarios passed, 10/10 service instances active)

---

## A. Executive Summary

This audit assesses the backend microservices architecture, JWT authentication and security boundary, API Gateway routing, service discovery, underwriting business rules, multi-instance load balancing, failover, and end-to-end claim adjudication workflows for the Aegis Claims System.

All evaluations were performed against the actual running code and live runtime environment. Every endpoint was tested through the API Gateway on port `8080`, and inter-service communications were validated across replicated instances.

### Key Audit Findings
1. **Service Discovery & Replicated Instances:** All 10 expected backend instances are active, healthy, and registered in Eureka (`http://localhost:9000`). Claim Service is running 3 instances (`8082`, `8085`, `8086`); Policy Service is running 2 instances (`8081`, `8088`); Approval Service is running 2 instances (`8083`, `8087`); API Gateway (`8080`) and Auth Service (`8084`) are operating with full service discovery.
2. **Security & JWT Boundary:** API Gateway strictly enforces JWT verification using JJWT with a 512-bit HMAC SHA secret. Token tampering, signature forgery, expired tokens, and missing tokens are uniformly rejected with `HTTP 401 Unauthorized`. Role-Based Access Control (RBAC) correctly separates `ROLE_USER` from `ROLE_ADMIN` (returning `HTTP 403 Forbidden` on unauthorized administrative operations).
3. **End-to-End Adjudication:** Claim submission executes a complete synchronous multi-service chain:
   $$\text{SUBMITTED} \longrightarrow \text{POLICY\_VALIDATED} \longrightarrow \text{UNDER\_REVIEW} \longrightarrow \text{APPROVED / REJECTED}$$
   Policy validation dynamically looks up coverage amounts from `policy-service`, passes them to `approval-service`, and records each transition into `claim_status_history` in PostgreSQL.
4. **Idempotency & Database Consistency:** Cross-instance duplicate submissions using the `Idempotency-Key` header return identical records without duplicate creation, protected by PostgreSQL unique constraints across all replicas.
5. **Demonstration Artifacts:** A modular, 6-file VS Code REST Client collection has been established in `rest-client/` with dynamic token extraction for immediate live demonstration.

---

## B. Rubric Mapping

| Rubric Category | Implemented & Verified | Evidence / Test | Gaps / Identified Risks |
| :--- | :--- | :--- | :--- |
| **1. Microservices, Discovery & Config** | Eureka server on `:9000`; Gateway on `:8080`; 3 claim instances, 2 policy instances, 2 approval instances; Spring Cloud LoadBalancer; externalized `.env` configuration. | Eureka JSON (`/eureka/apps`); `status-backend.sh`; `verify-scale-and-failover.sh` Scenario A. | In-memory STOMP broker does not broadcast cross-instance WebSockets without RabbitMQ relay. |
| **2. JWT Authentication & Security** | BCrypt password hashing; HS512 JWT generation and validation; role enforcement (`ROLE_USER` vs `ROLE_ADMIN`); Gateway identity header anti-spoofing (`identityHeaderFilter`). | `01-authentication.http`; `05-security-tests.http`; Gateway integration test suite (6/6 passed). | Google OAuth requires external credentials; fallback to native username/password. |
| **3. API Gateway & Service Integration** | Gateway routes `/claims/**`, `/policies/**`, `/approvals/**`, `/auth/**` via `lb://<service>`; Eureka client-side load balancing; Resilience4j circuit breakers & retries. | Gateway log verification; `X-Instance-Port` header rotation; `verify-scale-and-failover.sh` Scenarios B, C, D. | Direct bypass of Gateway via localhost service ports is possible if ports are publicly exposed (Gateway acts as perimeter). |
| **4. Testing, Validation & Demonstration** | 61/61 Maven unit & integration tests; 17/17 automated end-to-end failover scenarios; 6 `.http` REST client review files. | Maven reactor summary (`BUILD SUCCESS`); `mvn test`; `verify-scale-and-failover.sh` execution. | Live demonstration requires active PostgreSQL service (running locally on port 5432). |

---

## C. Service Health and Registration Matrix

| Logical Service | Target Ports | Active Instances | Process PIDs | Health Status (`/actuator/health`) | Eureka Registered Instance ID | Shared Database |
| :--- | :---: | :---: | :---: | :---: | :--- | :--- |
| **Eureka Server** | `9000` | 1 | 78685 | `UP` (HTTP 200) | `SERVER (SELF)` | In-Memory Registry |
| **API Gateway** | `8080` | 1 | 78739 | `UP` (HTTP 200) | `api-gateway:8080` | Stateless Boundary |
| **Auth Service** | `8084` | 1 | 78707 | `UP` (HTTP 200) | `auth-service:8084` | In-Memory (Dev) / `authdb` |
| **Policy Service** | `8081`, `8088` | 2 | 78711, 79758 | `UP` (HTTP 200) | `policy-service:8081`, `policy-service:8088` | `policy_db` (PostgreSQL) |
| **Approval Service** | `8083`, `8087` | 2 | 78719, 79595 | `UP` (HTTP 200) | `approval-service:8083`, `approval-service:8087` | `approval_db` (PostgreSQL) |
| **Claim Service** | `8082`, `8085`, `8086` | 3 | 78727, 78731, 79404 | `UP` (HTTP 200) | `claim-service:8082`, `:8085`, `:8086` | `claim_db` (PostgreSQL) |

---

## D. REST Client Demonstration Guide

All `.http` files are located in `/Users/vybhavswaroop/Desktop/SOA project/rest-client/`.

### Recommended Demonstration Sequence

```text
[Step 1] rest-client/01-authentication.http
         ├── Send #adminLogin -> Inspect HTTP 200 & JWT token in response body
         ├── Send #userLogin -> Inspect HTTP 200 & USER role token
         └── Send #userRegister -> Inspect HTTP 201 & auto-generated JWT

[Step 2] rest-client/02-policies.http
         ├── Send #createPolicy (Admin) -> Inspect HTTP 201 Created (Port 8081/8088)
         ├── Send GET /policies -> Inspect HTTP 200 & list of policies
         ├── Send GET /policies/{id}/validate -> Inspect HTTP 200 (valid=true)
         └── Send POST /policies (User Token) -> Inspect HTTP 403 Forbidden (RBAC)

[Step 3] rest-client/03-claims.http
         ├── Send #submitApprovedClaim -> Inspect HTTP 201 & status: APPROVED
         ├── Send GET /claims/{id}/history -> Inspect 4-state audit trail
         ├── Send Duplicate Claim -> Inspect HTTP 201/200 Idempotent identical response
         └── Send #submitExceededClaim -> Inspect HTTP 201 & status: REJECTED

[Step 4] rest-client/04-approvals.http
         ├── Send GET /approvals -> Inspect HTTP 200 all underwriting decisions
         └── Send GET /approvals/claim/{claimId} -> Inspect matching adjudication

[Step 5] rest-client/05-security-tests.http
         ├── Send GET /claims (No Token) -> Inspect HTTP 401 Unauthorized
         ├── Send GET /claims (Malformed/Fake Key) -> Inspect HTTP 401 Unauthorized
         └── Send PUT /claims/1/status (User Token) -> Inspect HTTP 403 Forbidden

[Step 6] rest-client/06-load-balancing.http
         ├── Send repeated GET /claims -> Inspect X-Instance-Port alternating: 8082/8085/8086
         ├── Send repeated GET /approvals -> Inspect X-Instance-Port alternating: 8083/8087
         └── Send repeated GET /policies -> Inspect X-Instance-Port alternating: 8081/8088
```

---

## E. Security & JWT Test Results

| Test Scenario | Gateway Request | Auth Provided | Expected HTTP Status | Observed HTTP Status | Result |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Valid Admin Login** | `POST /auth/login` | `{"admin", "admin123"}` | `200 OK` | `200 OK` | **PASS** |
| **Valid User Login** | `POST /auth/login` | `{"user", "user123"}` | `200 OK` | `200 OK` | **PASS** |
| **Valid User Registration** | `POST /auth/register` | Unique credentials | `201 Created` | `201 Created` | **PASS** |
| **Duplicate Registration** | `POST /auth/register` | Existing username `admin` | `400 Bad Request` | `400 Bad Request` | **PASS** |
| **Incorrect Password** | `POST /auth/login` | `{"admin", "wrong"}` | `401 Unauthorized` | `401 Unauthorized` | **PASS** |
| **Unknown Username** | `POST /auth/login` | Non-existent user | `401 Unauthorized` | `401 Unauthorized` | **PASS** |
| **Missing Fields** | `POST /auth/login` | Empty strings `""` | `400 Bad Request` | `400 Bad Request` | **PASS** |
| **Access Protected API** | `GET /claims` | Valid JWT (ROLE_USER) | `200 OK` | `200 OK` | **PASS** |
| **Missing Auth Header** | `GET /claims` | None | `401 Unauthorized` | `401 Unauthorized` | **PASS** |
| **Invalid Token String** | `GET /claims` | `Bearer not-a-token` | `401 Unauthorized` | `401 Unauthorized` | **PASS** |
| **Malformed Token** | `GET /claims` | Corrupted Base64 | `401 Unauthorized` | `401 Unauthorized` | **PASS** |
| **Wrong Signing Secret** | `GET /claims` | HS512 with bogus secret | `401 Unauthorized` | `401 Unauthorized` | **PASS** |
| **Expired Token** | `GET /claims` | Valid sig, past `exp` | `401 Unauthorized` | `401 Unauthorized` | **PASS** |
| **RBAC Policy Creation** | `POST /policies` | `ROLE_USER` token | `403 Forbidden` | `403 Forbidden` | **PASS** |
| **RBAC Claim Manual Override** | `PUT /claims/1/status` | `ROLE_USER` token | `403 Forbidden` | `403 Forbidden` | **PASS** |
| **Header Spoofing Attack** | `PUT /claims/1/status` | User token + spoofed `X-User-Roles: ROLE_ADMIN` | `403 Forbidden` | `403 Forbidden` | **PASS** |

---

## F. Business Workflow & Data Consistency Results

### 1. Adjudication Flow (Claim #25)
- **Policy Referenced:** Policy ID 9 (`coverageAmount: $90,000.00`, Status `ACTIVE`).
- **Claim Request:** Amount `$15,000.00`.
- **Result:** HTTP 201 Created.
- **Observed Transitions in `claim_status_history`:**
  1. `null` $\longrightarrow$ `SUBMITTED` (`"Claim submitted"`, `user`)
  2. `SUBMITTED` $\longrightarrow$ `POLICY_VALIDATED` (`"Policy is valid"`, `user`)
  3. `POLICY_VALIDATED` $\longrightarrow$ `UNDER_REVIEW` (`"Claim entered adjudication"`, `user`)
  4. `UNDER_REVIEW` $\longrightarrow$ `APPROVED` (`"Claim amount is within policy coverage"`, `user`)

### 2. Over-Limit Rejection Flow (Claim #26)
- **Policy Referenced:** Policy ID 9 (`coverageAmount: $90,000.00`).
- **Claim Request:** Amount `$150,000.00`.
- **Result:** HTTP 201 Created with `status: REJECTED`.
- **Reason:** `"Claim amount exceeds policy coverage"`.
- **Audit Record:** Persisted in `approval_db` and logged in `claim_status_history`.

### 3. Nonexistent Policy Flow (Claim #27)
- **Policy Referenced:** Policy ID 999999.
- **Result:** HTTP 201 Created with `status: REJECTED`.
- **Reason:** `"Policy validation failed: Policy not found"`.

### 4. Cross-Instance Idempotency
- Submitting twice with `Idempotency-Key: idemp-review-app-1793293893`:
  - Request 1 served by Port `8085` $\longrightarrow$ Claim `CLM1025`.
  - Request 2 served by Port `8082` $\longrightarrow$ Returned identical Claim `CLM1025` with no duplicate database row.

---

## G. Testing Summary

### Maven Reactor Test Execution (`mvn test`)
- **Total Modules:** 7 (Parent aggregator + 6 microservice JARs)
- **Total Tests Run:** 61
- **Passed:** 61 (100%)
- **Failures:** 0
- **Errors:** 0
- **Skipped:** 0
- **Total Build Time:** 3 minutes 16 seconds

| Module | Tests Run | Result | Notes |
| :--- | :---: | :---: | :--- |
| `eureka-server` | 1 | **SUCCESS** | Context loads & discovery registry startup |
| `auth-service` | 15 | **SUCCESS** | BCrypt, login, registration, validation, error handler |
| `api-gateway` | 6 | **SUCCESS** | Security WebFilter, JWT verification, RBAC, route mappings |
| `policy-service` | 12 | **SUCCESS** | CRUD, date/coverage validation, duplicate rejection |
| `approval-service` | 9 | **SUCCESS** | Underwriting limits, positive amount validations |
| `claim-service` | 18 | **SUCCESS** | Lifecycle transitions, idempotency, Feign/RestClient mocks |

### Automated Integration & Failover Suite (`./verify-scale-and-failover.sh`)
- **Scenarios Executed:** 17
- **Passed:** 17
- **Failed:** 0
- **Key Results:**
  - Round-robin load balancing confirmed across all replicas (Claims: `8082`, `8085`, `8086`; Approvals: `8083`, `8087`; Policies: `8081`, `8088`).
  - Single-replica termination for each service demonstrated zero downtime for incoming Gateway requests.
  - Restarted instances re-registered automatically with Eureka.

---

## H. Defect & Remediation List

| Defect ID | Severity | Description & Evidence | Remediation Applied | Status |
| :---: | :---: | :--- | :--- | :---: |
| **DEF-01** | **High** | `approval-service` and `policy-service` did not return `X-Instance-Port` / `X-Instance-Id` headers, preventing transparent verification of multi-instance load balancing via HTTP clients. | Updated `CorrelationIdFilter.java` in both services to inject `server.port` and `service-name:port` headers into the response. Rebuilt and retested. | **FIXED & VERIFIED** |
| **DEF-02** | **Medium** | `start-backend.sh` and `status-backend.sh` only managed 2 claim instances and single policy/approval instances, failing to launch the required 10-instance topology. | Updated `start-backend.sh`, `stop-backend.sh`, and `status-backend.sh` to manage instances on `8086`, `8087`, and `8088` with separate PID and log files. | **FIXED & VERIFIED** |
| **DEF-03** | **Medium** | `README.md` documented Eureka on default port `8761`, whereas the project configuration binds Eureka to port `9000`. | Corrected architecture diagram, service table, and links in `README.md` to `http://localhost:9000`. | **FIXED & VERIFIED** |
| **DEF-04** | **Low** | `check_port_available` in startup script did not recognize existing Aegis PIDs if the PID file was deleted or re-created, preventing clean idempotency. | Enhanced `check_port_available` to inspect the process command line (`ps -p $pid`) before refusing startup. | **FIXED & VERIFIED** |

---

## I. Review Readiness & Evaluator Guidance

### What Is Ready to Demonstrate
1. **Live Eureka Registry:** 10 registered instances clearly visible at `http://localhost:9000`.
2. **REST Client Demonstration:** Complete workflow execution via `rest-client/*.http` showing visible JWT tokens, RBAC `403` blocks, and multi-instance response headers.
3. **Automated Verification:** Running `./verify-scale-and-failover.sh` demonstrates 17/17 test passes, load balancing, and failover in ~45 seconds.
4. **PostgreSQL Persistence:** All records safely reside in `policy_db`, `claim_db`, and `approval_db` on PostgreSQL.

### What NOT to Claim to the Evaluator
- **Do NOT claim cross-instance WebSocket broadcasting:** STOMP broker is in-memory per `claim-service` instance; WebSocket clients receive events only from the instance they connect to.
- **Do NOT claim Google OAuth works without external internet/credentials:** Full Google OAuth requires valid Google Cloud Client IDs; native username/password authentication should be demonstrated.

---

## J. Exact Operational Commands

```bash
# 1. Inspect status of all 10 microservice instances
./status-backend.sh

# 2. Run the automated multi-instance test suite (Scenarios A through G)
./verify-scale-and-failover.sh

# 3. View live logs of any specific service
tail -f logs/api-gateway.log
tail -f logs/claim-service-1.log
tail -f logs/eureka-server.log

# 4. Gracefully terminate the backend stack (when review is finished)
./stop-backend.sh

# 5. Start the backend stack clean
./start-backend.sh
```

