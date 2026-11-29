# Aegis Claims System — DBA Account Provisioning Specification

## 1. Principle of Exclusive Administrative Creation

Under no circumstances can an administrative account (`ROLE_ADMIN` or `ROLE_DBA_ADMIN`) be provisioned through public registration:
- `POST /auth/register` is hardcoded to assign `ROLE_USER` exclusively.
- All `ROLE_ADMIN` accounts are provisioned solely by the authenticated Database Administrator through `POST /dba/admins`.
- Creation of additional `ROLE_DBA_ADMIN` accounts is strictly blocked by the backend.

---

## 2. Administrator Provisioning Workflow

```mermaid
flowchart LR
    DBA["Authenticated DBA (ROLE_DBA_ADMIN)"] --> Form["Create Administrator Form (/dba/admins/create)"]
    Form --> Valid["Frontend Input Validation"]
    Valid --> API["POST /dba/admins"]
    API --> CheckRole{"Role == ROLE_ADMIN?"}
    CheckRole -- "No" --> Reject400["400 Bad Request (Role Rejected)"]
    CheckRole -- "Yes" --> CheckUnique{"Unique Username & Email?"}
    CheckUnique -- "Duplicate" --> RejectDup["400 Bad Request (Conflict)"]
    CheckUnique -- "Unique" --> Hash["BCrypt Hash Password"]
    Hash --> Save["Persist in PostgreSQL users table"]
    Save --> Audit["Record ADMIN_CREATED in admin_audit_logs"]
    Audit --> Success["201 Created (Admin Response without Password)"]
```

---

## 3. Form Attributes & Validation Rules

| Attribute | Field Name | Constraints | Description |
|---|---|---|---|
| Full Name | `fullName` | Non-blank, max 255 chars | Legal name of the administrative employee |
| Email Address | `email` | Valid email, unique across system | Corporate administrative email |
| Username | `username` | 3–50 chars, alphanumeric + underscores, unique | Unique login handle |
| Password | `password` | Min 6 chars, uppercase, digit, symbol | Initial temporary credentials |
| Confirm Password | `confirmPassword` | Must match `password` exactly | Confirmation safeguard |
| Phone Number | `phoneNumber` | Optional | Contact phone number |
| Role | `role` | Strictly `"ROLE_ADMIN"` | Fixed and unchangeable |
