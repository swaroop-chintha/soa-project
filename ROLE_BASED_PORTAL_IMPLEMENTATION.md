# Aegis Claims System — Role-Based Portal Architecture & Implementation

## 1. Executive Summary

The Aegis Claims System separates platform access into two completely distinct role-based experiences sharing the unified Aegis visual design system (`#30264A`, `#5B4886`, `#8B7CE8`, `#F0EDFF`, `#F7F6FA`, `#211D2B`):

1. **Portal A — Customer / Policyholder Portal (`ROLE_USER`)**: Focused entirely on the policyholder's own insurance policies, claims submission, status lifecycle tracking, document downloads, and profile management. Strict backend data isolation ensures customers can never view or manipulate claims or policies belonging to other customers.
2. **Portal B — Administrator / Insurance Management Portal (`ROLE_ADMIN`)**: Comprehensive enterprise operations console accessible exclusively to DBA-provisioned administrators. Delivers platform-wide aggregated analytics, financial exposure metrics, interactive Recharts visualizations, underwriting policy issuance, and a claim sanctioning decision engine.

---

## 2. Portal Separation & Layout Architecture

| Capability / Feature | Portal A: Customer Portal (`ROLE_USER`) | Portal B: Admin Portal (`ROLE_ADMIN`) |
| :--- | :--- | :--- |
| **Primary Audience** | Insured customers & policyholders | Underwriters, DBA operators, Claim adjusters |
| **Authentication Flow** | Self-service registration & login | DBA-only provisioning & login |
| **Layout Shell** | `CustomerLayout.tsx` | `AdminLayout.tsx` |
| **Sidebar Theme** | Clean White with Pale Lavender accents | Dark Enterprise Slate (`#1E192D`) with Purple accents |
| **Portal Status Badge** | `Policyholder Portal` | `DBA Administrator Active` |
| **Primary CTA** | `File a Claim` | `Issue Policy` |
| **Data Scope** | User's own records only (`/my` endpoints) | Platform-wide cross-database records |
| **Claims Access** | View own claims, submit new claim | View all claims, filter, sanction (Approve/Reject) |
| **Policy Access** | View own policies, purchase coverage | View all platform policies, issue new contracts |
| **Analytics Access** | None (Access Denied / 403 Forbidden) | Executive KPIs, Recharts donut, bar, and trend charts |
| **Customer Directory** | None | Aggregated portfolio summaries of all customers |

---

## 3. Frontend Route & Navigation Matrix

```mermaid
flowchart TD
    Login["/login"] --> AuthCheck{"Authenticated & Role?"}
    AuthCheck -->|"ROLE_USER"| CustHome["/dashboard (Customer Portal)"]
    AuthCheck -->|"ROLE_ADMIN"| AdminHome["/admin/dashboard (Admin Portal)"]

    subgraph PortalA["Portal A: Customer Portal (ROLE_USER)"]
        CustHome
        CustClaims["/claims & /claims/:id"]
        CustFile["/claims/new"]
        CustPolicies["/policies"]
        CustBuy["/buy-insurance"]
        CustProfile["/profile"]
        CustDocs["/documents"]
    end

    subgraph PortalB["Portal B: Admin Portal (ROLE_ADMIN)"]
        AdminHome
        AdminClaims["/admin/claims (Sanctioning Queue)"]
        AdminPolicies["/admin/policies (Portfolio)"]
        AdminNewPolicy["/admin/policies/new (Issuance)"]
        AdminCustomers["/admin/customers (Directory)"]
        AdminAnalytics["/admin/analytics (Executive BI)"]
    end
```

### Route Definitions (`frontend/src/App.tsx`)

- **Public Routes:**
  - `/` — Aegis Landing Page
  - `/login` — Login Page with automatic role-based redirect
  - `/register` — Customer Self-Registration (strictly enforces `ROLE_USER`)
  - `/oauth2/callback` — Google OAuth authentication callback

- **Customer Protected Routes (`allowedRoles={['ROLE_USER']}`):**
  - `/dashboard` — Policyholder dashboard (My policies, My claims, Adjudication status)
  - `/claims` — Personal claims history
  - `/claims/new` — File a claim against active policy
  - `/claims/:id` — Claim details and chronological status timeline
  - `/policies` — Active and historical policies belonging to the user
  - `/buy-insurance` — Insurance marketplace
  - `/profile` — User profile management
  - `/documents` — Insurance policy documents
  - `/help` & `/privacy` — Support and consent terms

- **Admin Protected Routes (`allowedRoles={['ROLE_ADMIN']}`):**
  - `/admin/dashboard` — Platform overview, KPI telemetry, interactive Recharts visualizations
  - `/admin/claims` — Full claims table with status filter, search, and Approve/Reject sanction modal
  - `/admin/policies` — Complete policy portfolio across all policyholders
  - `/admin/policies/new` — Underwriting form to issue new policies
  - `/admin/customers` — Platform customer directory with aggregated policies and claims
  - `/admin/analytics` — Executive reporting on financial exposure and adjudication rates

---

## 4. Backend Data Isolation & Security Enforcement

### 1. Verification of Untrusted Identity Headers
The API Gateway (`api-gateway`) removes any client-supplied `X-User-Name` and `X-User-Roles` headers before requests reach microservices. It validates the signed JWT and injects verified `X-User-Name` and `X-User-Roles` headers downstream.

### 2. Customer `/my` Endpoints
Downstream services filter queries by the authenticated user's identity:
- `policy-service`: `GET /policies/my` queries `PolicyRepository.findByCustomerNameIgnoreCase(userName)`.
- `claim-service`: `GET /claims/my` queries `ClaimRepository.findByCustomerNameIgnoreCase(userName)`.

### 3. Strict Resource Ownership Enforcement
When a request accesses a single resource (`GET /claims/{id}` or `GET /policies/{id}`):
- If caller has `ROLE_USER` and does not match the resource's `customerName`, the microservice throws an `org.springframework.web.server.ResponseStatusException(HttpStatus.FORBIDDEN)`.
- Global exception handlers catch this and return `HTTP 403 Forbidden` with `{ "status": 403, "error": "Forbidden", "message": "Access Denied: You do not have permission to view this resource" }`.
- Admins (`ROLE_ADMIN`) bypass this restriction and have global visibility.

### 4. Admin API Route Protection
In `api-gateway` (`SecurityConfig.java`):
- `/claims/analytics/**` $\rightarrow$ requires `ROLE_ADMIN`
- `POST /policies` $\rightarrow$ requires `ROLE_ADMIN`
- `PUT /policies/**` $\rightarrow$ requires `ROLE_ADMIN`
- `DELETE /policies/**` $\rightarrow$ requires `ROLE_ADMIN`
- `PUT /claims/*/status` $\rightarrow$ requires `ROLE_ADMIN`
Attempts by customers with `ROLE_USER` to access these endpoints receive `HTTP 403 Forbidden`.
