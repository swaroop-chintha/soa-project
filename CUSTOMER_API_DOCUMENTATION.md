# Aegis Claims System — Customer API Documentation

Customer APIs are accessible to authenticated policyholders possessing `ROLE_USER`. All customer endpoints enforce strict data isolation: customers can only access their own policies and claims.

Base URL: `http://localhost:8080` (API Gateway)

---

## 1. Customer Authentication

### `POST /auth/register`
Self-service customer registration. Strictly enforces `ROLE_USER` regardless of client payload.

**Request:**
```http
POST /auth/register HTTP/1.1
Host: localhost:8080
Content-Type: application/json

{
  "username": "diana_prince",
  "email": "diana@themyscira.gov",
  "password": "Password123!",
  "fullName": "Diana Prince"
}
```

**Response (`200 OK` / `201 Created`):**
```json
{
  "token": "eyJhbGciOiJIUzUxMiJ9...",
  "type": "Bearer",
  "username": "diana_prince",
  "role": "ROLE_USER",
  "expiresInMs": 86400000
}
```

### `POST /auth/login`
Authenticates an existing policyholder.

**Response (`200 OK`):** Returns JWT token with `"role": "ROLE_USER"`.

---

## 2. Customer Policy APIs

### `GET /policies/my`
Retrieves only the policies issued to the authenticated customer.

**Request:**
```http
GET /policies/my HTTP/1.1
Host: localhost:8080
Authorization: Bearer <CUSTOMER_JWT>
```

**Response (`200 OK`):**
```json
[
  {
    "id": 3,
    "policyNumber": "POL-2026-HOME-003",
    "customerName": "Diana Prince",
    "policyType": "PROPERTY",
    "coverageAmount": 250000.00,
    "startDate": "2026-01-01",
    "endDate": "2026-12-31",
    "status": "ACTIVE",
    "active": true
  }
]
```

### `GET /policies/{id}`
Retrieves a single policy's details.

- **Allowed (`200 OK`):** If the policy's `customerName` matches the authenticated user.
- **Denied (`403 Forbidden`):** If the policy belongs to another customer.

```json
{
  "timestamp": "2026-11-15T15:55:54.048",
  "status": 403,
  "error": "Forbidden",
  "message": "Access Denied: You do not have permission to view this policy",
  "path": "/policies/1"
}
```

---

## 3. Customer Claims APIs

### `GET /claims/my`
Retrieves all claims submitted by the authenticated customer.

**Request:**
```http
GET /claims/my HTTP/1.1
Host: localhost:8080
Authorization: Bearer <CUSTOMER_JWT>
```

**Response (`200 OK`):**
```json
[
  {
    "id": 12,
    "claimNumber": "CLM1012",
    "policyId": 3,
    "customerName": "Diana Prince",
    "claimAmount": 4500.00,
    "description": "Roof repair from severe thunderstorm",
    "claimDate": "2026-10-15",
    "status": "APPROVED",
    "createdAt": "2026-10-15T11:20:00"
  }
]
```

### `POST /claims`
Submits a new insurance claim against an active policy owned by the customer.

**Request:**
```http
POST /claims HTTP/1.1
Host: localhost:8080
Authorization: Bearer <CUSTOMER_JWT>
Idempotency-Key: claim-req-diana-001
Content-Type: application/json

{
  "policyId": 3,
  "customerName": "Diana Prince",
  "claimAmount": 4500.00,
  "description": "Roof repair from severe thunderstorm"
}
```

**Response (`201 Created`):**
```json
{
  "id": 30,
  "claimNumber": "CLM1030",
  "policyId": 3,
  "customerName": "Diana Prince",
  "claimAmount": 4500.00,
  "description": "Roof repair from severe thunderstorm",
  "claimDate": "2026-11-15",
  "status": "APPROVED"
}
```

### `GET /claims/{id}`
Retrieves claim status and adjudication history.

- **Allowed (`200 OK`):** When caller is the owner of the claim.
- **Denied (`403 Forbidden`):** When caller attempts to query a foreign claim ID.

```json
{
  "timestamp": "2026-11-15T15:55:53.955",
  "status": 403,
  "error": "Forbidden",
  "message": "Access Denied: You do not have permission to view this claim",
  "path": "/claims/1"
}
```

### `GET /claims/{id}/history`
Returns the complete status audit trail for the customer's claim.

---

## 4. Denied Endpoints for Customer Role (`ROLE_USER`)

| Endpoint | Method | Customer Result | Reason |
| :--- | :--- | :--- | :--- |
| `/claims/analytics/**` | `GET` | **403 Forbidden** | Admin executive telemetry only |
| `/policies` | `POST` | **403 Forbidden** | Underwriting policy creation restricted to Admin |
| `/policies/{id}` | `PUT` | **403 Forbidden** | Underwriting policy modifications restricted to Admin |
| `/policies/{id}` | `DELETE` | **403 Forbidden** | Policy cancellation restricted to Admin |
| `/claims/{id}/status` | `PUT` | **403 Forbidden** | Claim sanctioning restricted to Admin |
