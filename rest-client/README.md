# Aegis Claims System — REST Client CRUD Test Collection

This directory contains a complete, automated, and human-readable collection of VS Code REST Client (`.http`) files for testing the entire Aegis Claims System microservices architecture without requiring the React frontend.

---

## 1. Prerequisites & Execution Setup

1. **Install VS Code Extension:**  
   Install the **REST Client** extension (`humao.rest-client`) by Huachao Mao from the VS Code Marketplace.
2. **Backend Stack Running:**  
   Ensure all microservices are started natively:
   ```bash
   ./start-backend.sh
   ./start-ai-service.sh
   ```
3. **Verify Service Discovery:**  
   Check `http://localhost:9000` to confirm Eureka has registered all services.

---

## 2. Directory Structure & Execution Order

Execute the `.http` files in the following numerical sequence:

| File | Purpose | Key Target Service |
|---|---|---|
| `00-health-and-discovery.http` | Verifies health of all 11 Spring Boot replicas, Eureka registry, and AI Orchestrator | Gateway (8080), Eureka (9000), AI (8090) |
| `01-authentication.http` | Tests customer registration, customer/admin login, DBA 2FA challenge, OAuth URL | Auth Service (8084) |
| `02-policy-crud.http` | Tests Policy creation, retrieval, filtering, customer query, update, cancellation | Policy Service (8081, 8088) |
| `03-claim-crud.http` | Tests claim filing, customer claims, status transitions, audit history, decision adjudication | Claim Service (8082, 8085, 8086) |
| `04-approval-workflow.http` | Tests automated underwriting evaluation against policy coverage limits | Approval Service (8083, 8087) |
| `05-dba-management.http` | Tests DBA governance, admin provisioning, status suspension, security audit logs | Auth Service (8084) |
| `06-analytics.http` | Tests platform-wide 10 KPI overview, financial trends, status breakdowns | Claim Service (8082) |
| `07-otp-and-security.http` | Tests OTP MFA generation/verification, and strict RBAC enforcement (401/403) | OTP (8089) & Gateway (8080) |
| `08-ai-orchestrator.http` | Tests role-aware synchronous & streaming chat, conversation history, and RAG reindexing | AI Orchestrator (8090) |

---

## 3. Environment Variables Used

The collection utilizes REST Client file-level variables and dynamic response capture:

- `baseUrl`: `http://localhost:8080` (API Gateway edge router)
- `eurekaUrl`: `http://localhost:9000` (Eureka Service Discovery)
- `aiUrl`: `http://localhost:8090` (FastAPI AI Assistant)
- `@customerToken`: Captured automatically from `POST /auth/login` for user `user` (`ROLE_USER`)
- `@adminToken`: Captured automatically from `POST /auth/login` for user `admin` (`ROLE_ADMIN`)
- `@dbaToken`: Acquired following 2FA/MFA OTP validation (`ROLE_DBA_ADMIN`)
- `@createdPolicyId`: Captured dynamically from `POST /policies`
- `@createdClaimId`: Captured dynamically from `POST /claims`
- `@approvalId`: Captured dynamically from `POST /approvals/evaluate`
- `@adminId`: Captured dynamically from `POST /dba/admins`

---

## 4. How to Execute Requests in VS Code

1. Open any `.http` file in VS Code.
2. Click the small **"Send Request"** text link above each HTTP block.
3. The response headers and JSON body will appear in a split editor panel on the right.
4. Subsequent requests automatically reuse captured IDs and Bearer tokens.
