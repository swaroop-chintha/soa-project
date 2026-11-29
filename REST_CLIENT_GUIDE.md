# Aegis Claims System — VS Code REST Client Execution Guide

**Folder Location:** `rest-client/`  
**Tool Requirement:** VS Code with [REST Client Extension](https://marketplace.visualstudio.com/items?itemName=humao.rest-client) (`humao.rest-client`)

---

## 1. Quick Start

1. Open VS Code in the project root directory (`SOA project`).
2. Ensure backend microservices are running (`./start-backend.sh` and `./start-ai-service.sh`).
3. Open any file in `rest-client/` (e.g. `01-authentication.http`).
4. Click **"Send Request"** above any HTTP definition block.
5. Review the split-screen HTTP response panel showing Status, Headers, and JSON response body.

---

## 2. Recommended Test Execution Sequence

Execute the `.http` files in the following order:

```
00-health-and-discovery.http   -> Confirm all 11 Spring Boot replicas & AI service are UP
       │
01-authentication.http         -> Register user, authenticate Customer, Admin & DBA
       │
02-policy-crud.http            -> Issue policies, query customer policies, validate eligibility
       │
03-claim-crud.http             -> Submit claims, track status history, record adjudication decisions
       │
04-approval-workflow.http      -> Evaluate claims against coverage limits automatically
       │
05-dba-management.http         -> Admin provisioning, performance tracking, audit logging
       │
06-analytics.http              -> 9 Executive KPI and financial distribution endpoints
       │
07-otp-and-security.http       -> OTP lifecycle and RBAC enforcement (401 / 403 test cases)
       │
08-ai-orchestrator.http        -> AI chat, streaming responses, session memory, RAG reindex
```

---

## 3. Dynamic Variables & Token Chaining

The `.http` test files leverage REST Client's named request responses for seamless parameter chaining:

- **Customer Flow:**  
  Running request `# @name customerLogin` captures `@customerToken = {{customerLogin.response.body.token}}`, automatically injecting it into customer endpoints.
- **Admin Flow:**  
  Running request `# @name adminAuth` captures `@adminToken = {{adminAuth.response.body.token}}`, passing it to admin-only management routes.
- **Resource Chaining:**  
  Creating a policy captures `@createdPolicyId`, which is immediately used by subsequent claim submissions and validation requests without manual copy-pasting.

---

## 4. Key Endpoints Tested in Each File

### `01-authentication.http`
- `POST /auth/register`: Public customer onboarding.
- `POST /auth/login`: Issues JWT tokens for `ROLE_USER` and `ROLE_ADMIN`.
- `POST /auth/login` (DBA): Returns `MFA_REQUIRED` challenge without exposing JWT.
- `GET /auth/oauth2/google/url`: Google OAuth authorization endpoint.

### `02-policy-crud.http`
- `POST /policies`: Creates policy under `ROLE_ADMIN`.
- `GET /policies`: Lists all policies with status filters.
- `GET /policies/{id}`: Retrieves specific policy (enforces customer isolation).
- `GET /policies/my`: Lists authenticated customer's policies.
- `POST /policies/{id}/validate`: Checks eligibility for claims.
- `PUT /policies/{id}`: Updates coverage and dates.
- `DELETE /policies/{id}`: Retires policy.

### `03-claim-crud.http`
- `POST /claims`: Files claim with idempotency support.
- `GET /claims`: Lists all claims across system (Admin).
- `GET /claims/my`: Scoped to customer.
- `GET /claims/{id}/history`: Full chronological audit trail of state transitions.
- `PUT /claims/{id}/decision`: Records official decision & approved payout.
- `GET /claims/{id}/decision`: Retrieves latest decision summary.

### `04-approval-workflow.http`
- `POST /approvals/evaluate`: Evaluates claim against coverage amount.
- `GET /approvals`: Lists all historical approval records.
- `GET /approvals/{id}`: Retrieves approval details.
- `GET /approvals/claim/{claimId}`: Retrieves latest approval for a given claim.

### `05-dba-management.http`
- `GET /dba/analytics/overview`: DBA operational metrics.
- `POST /dba/admins`: Provisions a new admin user.
- `PATCH /dba/admins/{id}/status`: Suspends/Activates admin access.
- `GET /dba/audit-logs`: Queries immutable security logs.

### `06-analytics.http`
- 9 KPI analytics endpoints (`/overview`, `/status-distribution`, `/trends`, `/claim-amount-distribution`, `/processing-time`, `/policy-analytics`, `/customer-growth`, `/financial-summary`, `/decision-outcomes`).

### `07-otp-and-security.http`
- Multi-factor OTP lifecycle (`/otp/generate`, `/otp/resend`, `/otp/verify`).
- Negative RBAC security checks verifying HTTP 401 and HTTP 403 enforcement.

### `08-ai-orchestrator.http`
- AI Assistant health, chat (`/api/v1/chat`), streaming (`/api/v1/chat/stream`), conversation management, and RAG re-indexing.
