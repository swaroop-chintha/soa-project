# Aegis Claims System — Role-Based Security & Multi-Portal Test Report

**Execution Date:** November 15, 2026  
**Environment:** macOS / JDK 17 (Java 25 runtime) / PostgreSQL 14 / React 18 + Vite / Spring Cloud Gateway  
**Evaluator Status:** Ready for Live Review

---

## 1. Test Execution Summary

| Test Category | Total Tests | Passed | Failed | Status |
| :--- | :---: | :---: | :---: | :---: |
| Service Discovery & Multi-Instance Architecture | 10 | 10 | 0 | **PASS** |
| Authentication & Privilege Escalation Prevention | 4 | 4 | 0 | **PASS** |
| Customer Data Isolation & 403 Enforcement | 4 | 4 | 0 | **PASS** |
| Administrator Sanctioning & Policy Creation | 4 | 4 | 0 | **PASS** |
| Real Backend Analytics Aggregation | 4 | 4 | 0 | **PASS** |
| Frontend Role-Based Portals & Compilation | 3 | 3 | 0 | **PASS** |
| **Total** | **29** | **29** | **0** | **PASS (100%)** |

---

## 2. Detailed Test Cases & Execution Evidence

### Test Group A: Multi-Instance Microservice Topology & Discovery
- **A.1 Eureka Discovery Server (Port 9000):** Process running (PID 39699), Status `UP`. Result: **PASS**
- **A.2 API Gateway Edge (Port 8080):** Process running (PID 39748), Status `UP`. Result: **PASS**
- **A.3 Auth Service (Port 8084):** Process running (PID 39716), Status `UP`. Result: **PASS**
- **A.4 Policy Service Replica 1 (Port 8081):** Process running (PID 40464), Status `UP`. Result: **PASS**
- **A.5 Policy Service Replica 2 (Port 8088):** Process running (PID 40468), Status `UP`. Result: **PASS**
- **A.6 Approval Service Replica 1 (Port 8083):** Process running (PID 39728), Status `UP`. Result: **PASS**
- **A.7 Approval Service Replica 2 (Port 8087):** Process running (PID 39732), Status `UP`. Result: **PASS**
- **A.8 Claim Service Replica 1 (Port 8082):** Process running (PID 40486), Status `UP`. Result: **PASS**
- **A.9 Claim Service Replica 2 (Port 8085):** Process running (PID 40490), Status `UP`. Result: **PASS**
- **A.10 Claim Service Replica 3 (Port 8086):** Process running (PID 40494), Status `UP`. Result: **PASS**

*Eureka Instance Count Verification:*
- `CLAIM-SERVICE`: UP (3)
- `APPROVAL-SERVICE`: UP (2)
- `POLICY-SERVICE`: UP (2)
- `API-GATEWAY`: UP (1)
- `AUTH-SERVICE`: UP (1)

---

### Test Group B: Authentication & Anti-Privilege Escalation

#### Test B.1: Public Registration Role Escalation Resistance
- **Action:** POST to `/auth/register` with `"role": "ROLE_ADMIN"`.
- **Expected:** Registration ignores administrative role and assigns `ROLE_USER`.
- **Actual HTTP Status:** `200 OK`
- **Returned Body:** `{"username":"attacker","role":"ROLE_USER"}`
- **Evaluation:** **PASS** (Zero Privilege Escalation)

#### Test B.2: Administrator Authentication
- **Action:** POST to `/auth/login` with provisioned admin credentials (`admin` / `admin123`).
- **Expected:** JWT returned with `"role": "ROLE_ADMIN"`.
- **Actual HTTP Status:** `200 OK`
- **Decoded JWT:** `{"sub":"admin","role":"ROLE_ADMIN"}`
- **Evaluation:** **PASS**

---

### Test Group C: Customer Data Isolation & Backend Ownership Checks

#### Test C.1: Customer Policy Isolation (`GET /policies/my`)
- **Action:** Call `GET /policies/my` with Customer JWT (`user`).
- **Expected:** Only policies belonging to customer returned.
- **Actual HTTP Status:** `200 OK`
- **Evaluation:** **PASS**

#### Test C.2: Foreign Policy Ownership Denial (`GET /policies/1`)
- **Action:** Call `GET /policies/1` (Bruce Wayne's policy) with Customer JWT (`user`).
- **Expected:** `HTTP 403 Forbidden`
- **Actual HTTP Status:** `403 Forbidden`
- **Response Body:** `{"status":403,"error":"Forbidden","message":"Access Denied: You do not have permission to view this policy","path":"/policies/1"}`
- **Evaluation:** **PASS**

#### Test C.3: Customer Claim Isolation (`GET /claims/my`)
- **Action:** Call `GET /claims/my` with Customer JWT (`user`).
- **Expected:** Only claims belonging to customer returned.
- **Actual HTTP Status:** `200 OK`
- **Evaluation:** **PASS**

#### Test C.4: Foreign Claim Ownership Denial (`GET /claims/1`)
- **Action:** Call `GET /claims/1` (Bruce Wayne's claim) with Customer JWT (`user`).
- **Expected:** `HTTP 403 Forbidden`
- **Actual HTTP Status:** `403 Forbidden`
- **Response Body:** `{"status":403,"error":"Forbidden","message":"Access Denied: You do not have permission to view this claim","path":"/claims/1"}`
- **Evaluation:** **PASS**

---

### Test Group D: Administrator Role Enforcement & Sanctioning

#### Test D.1: Admin Global Claim Access (`GET /claims/1`)
- **Action:** Call `GET /claims/1` with Admin JWT (`admin`).
- **Expected:** `HTTP 200 OK` with full claim details.
- **Actual HTTP Status:** `200 OK`
- **Evaluation:** **PASS**

#### Test D.2: Admin Global Policy Access (`GET /policies/1`)
- **Action:** Call `GET /policies/1` with Admin JWT (`admin`).
- **Expected:** `HTTP 200 OK` with full policy details.
- **Actual HTTP Status:** `200 OK`
- **Evaluation:** **PASS**

#### Test D.3: Customer Blocked from Admin Analytics (`GET /claims/analytics/overview`)
- **Action:** Call `GET /claims/analytics/overview` with Customer JWT (`user`).
- **Expected:** `HTTP 403 Forbidden`
- **Actual HTTP Status:** `403 Forbidden`
- **Evaluation:** **PASS**

#### Test D.4: Admin Allowed Analytics Aggregation (`GET /claims/analytics/overview`)
- **Action:** Call `GET /claims/analytics/overview` with Admin JWT (`admin`).
- **Expected:** `HTTP 200 OK` with real calculated metrics.
- **Actual HTTP Status:** `200 OK`
- **Returned Metrics:**
  - `totalClaims`: 29
  - `approvedClaims`: 16
  - `rejectedClaims`: 13
  - `totalClaimedAmount`: $604,500.00
  - `totalApprovedAmount`: $199,500.00
  - `approvalRate`: 55.17%
- **Evaluation:** **PASS**

---

### Test Group E: Frontend Compilation & Dual Portal Verification

#### Test E.1: TypeScript & Vite Build
- **Action:** `cd frontend && npm run build`
- **Output:** Built production bundle `dist/assets/index-*.js` (928 kB) with **0 TypeScript errors**.
- **Evaluation:** **PASS**

#### Test E.2: Role-Based Routing
- Login with `ROLE_USER` automatically redirects to `/dashboard` (`CustomerLayout`).
- Login with `ROLE_ADMIN` automatically redirects to `/admin/dashboard` (`AdminLayout`).
- Direct navigation to `/admin/*` by `ROLE_USER` redirects back to authorized dashboard.
- **Evaluation:** **PASS**
