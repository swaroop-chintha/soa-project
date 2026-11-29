# Aegis Claims System — Administrator API Documentation

All administrative endpoints require a valid JWT bearer token carrying `ROLE_ADMIN` in the `role` claim. Unauthenticated calls receive `HTTP 401 Unauthorized`. Authenticated calls with `ROLE_USER` receive `HTTP 403 Forbidden`.

Base URL: `http://localhost:8080` (API Gateway)

---

## 1. Authentication & Administrative Login

### `POST /auth/login`
Authenticates a provisioned administrator and returns a signed JWT.

**Request:**
```http
POST /auth/login HTTP/1.1
Host: localhost:8080
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}
```

**Response (`200 OK`):**
```json
{
  "token": "eyJhbGciOiJIUzUxMiJ9...",
  "type": "Bearer",
  "username": "admin",
  "role": "ROLE_ADMIN",
  "expiresInMs": 86400000
}
```

---

## 2. Policy Management APIs

### `POST /policies`
Issues a new insurance policy contract. Restricted to `ROLE_ADMIN`.

**Request:**
```http
POST /policies HTTP/1.1
Host: localhost:8080
Authorization: Bearer <ADMIN_JWT>
Content-Type: application/json

{
  "policyNumber": "POL-2026-AUTO-999",
  "customerName": "Clark Kent",
  "policyType": "COMPREHENSIVE",
  "coverageAmount": 85000.00,
  "startDate": "2026-01-01",
  "endDate": "2026-12-31",
  "status": "ACTIVE"
}
```

**Response (`201 Created`):**
```json
{
  "id": 15,
  "policyNumber": "POL-2026-AUTO-999",
  "customerName": "Clark Kent",
  "policyType": "COMPREHENSIVE",
  "coverageAmount": 85000.00,
  "startDate": "2026-01-01",
  "endDate": "2026-12-31",
  "status": "ACTIVE",
  "holderName": "Clark Kent",
  "active": true
}
```

### `GET /policies`
Retrieves all policies across all platform customers.

**Response (`200 OK`):**
```json
[
  {
    "id": 1,
    "policyNumber": "POL-2026-AUTO-001",
    "customerName": "Bruce Wayne",
    "policyType": "COMPREHENSIVE",
    "coverageAmount": 75000.00,
    "startDate": "2026-01-01",
    "endDate": "2026-12-31",
    "status": "ACTIVE"
  }
]
```

### `PUT /policies/{id}`
Updates an existing policy contract.

**Request:**
```http
PUT /policies/1 HTTP/1.1
Host: localhost:8080
Authorization: Bearer <ADMIN_JWT>
Content-Type: application/json

{
  "policyNumber": "POL-2026-AUTO-001",
  "customerName": "Bruce Wayne",
  "policyType": "COMPREHENSIVE",
  "coverageAmount": 90000.00,
  "startDate": "2026-01-01",
  "endDate": "2026-12-31",
  "status": "ACTIVE"
}
```

**Response (`200 OK`):** Updated policy DTO.

### `DELETE /policies/{id}`
Deletes a policy by ID. Restricted to `ROLE_ADMIN`.

**Response (`204 No Content`)**

---

## 3. Claim Sanctioning & Adjudication APIs

### `GET /claims`
Lists all claims across the platform across all customers.

**Response (`200 OK`):**
```json
[
  {
    "id": 1,
    "claimNumber": "CLM1001",
    "policyId": 1,
    "customerName": "Bruce Wayne",
    "claimAmount": 12000.00,
    "description": "Armor plating repair after night patrol",
    "claimDate": "2026-09-23",
    "status": "APPROVED"
  }
]
```

### `PUT /claims/{id}/status`
Executes an administrative sanction decision (Approve or Reject). Restricted to `ROLE_ADMIN`.

**Request (Approve):**
```http
PUT /claims/12/status HTTP/1.1
Host: localhost:8080
Authorization: Bearer <ADMIN_JWT>
Content-Type: application/json

{
  "status": "APPROVED",
  "reason": "Verified against underwritten vehicle policy limits"
}
```

**Request (Reject):**
```http
PUT /claims/12/status HTTP/1.1
Host: localhost:8080
Authorization: Bearer <ADMIN_JWT>
Content-Type: application/json

{
  "status": "REJECTED",
  "reason": "Missing required diagnostic shop report"
}
```

**Response (`200 OK`):**
```json
{
  "id": 12,
  "claimNumber": "CLM1012",
  "policyId": 2,
  "customerName": "Diana Prince",
  "claimAmount": 3400.00,
  "status": "APPROVED",
  "rejectionReason": null
}
```

---

## 4. Executive Analytics & Telemetry APIs

### `GET /claims/analytics/overview`
Platform-wide KPI aggregation across all databases.

**Response (`200 OK`):**
```json
{
  "totalClaims": 29,
  "activeClaims": 0,
  "submittedClaims": 0,
  "policyValidatedClaims": 0,
  "underReviewClaims": 0,
  "approvedClaims": 16,
  "rejectedClaims": 13,
  "totalClaimedAmount": 604500.00,
  "totalApprovedAmount": 199500.00,
  "totalRejectedAmount": 405000.00,
  "approvalRate": 55.17,
  "rejectionRate": 44.83
}
```

### `GET /claims/analytics/status-distribution`
Counts and percentages by claim status for donut/pie charts.

**Response (`200 OK`):**
```json
[
  { "status": "SUBMITTED", "count": 0, "percentage": 0.0 },
  { "status": "POLICY_VALIDATED", "count": 0, "percentage": 0.0 },
  { "status": "UNDER_REVIEW", "count": 0, "percentage": 0.0 },
  { "status": "APPROVED", "count": 16, "percentage": 55.2 },
  { "status": "REJECTED", "count": 13, "percentage": 44.8 }
]
```

### `GET /claims/analytics/trends`
Aggregated monthly claim volumes and approved vs rejected counts.

**Response (`200 OK`):**
```json
[
  {
    "period": "Sep 2026",
    "totalClaims": 25,
    "approved": 14,
    "rejected": 11,
    "pending": 0,
    "totalAmount": 550000.00
  }
]
```

### `GET /claims/analytics/financial-summary`
Financial exposure indicators.

**Response (`200 OK`):**
```json
{
  "totalClaimed": 604500.00,
  "totalApproved": 199500.00,
  "totalPendingLiability": 405000.00,
  "averageClaimAmount": 20844.83,
  "averageApprovedAmount": 12468.75
}
```
