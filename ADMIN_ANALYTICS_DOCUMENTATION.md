# Aegis Claims System — Admin Analytics & Data Visualization Documentation

## 1. Analytics Architecture: Real Microservice Aggregation

The Aegis Claims System strictly prohibits synthetic or mock client-side analytics. All metrics, ratios, distributions, and financial exposure totals displayed on the Administrator Portal are computed directly on the backend from actual persisted database transactions.

```mermaid
flowchart LR
    Client["Admin Portal (React 18 + Recharts)"] -->|"GET /claims/analytics/* (Bearer ROLE_ADMIN)"| Gateway["API Gateway (:8080)"]
    Gateway -->|"X-User-Roles: ROLE_ADMIN"| ClaimSvc["Claim Service (:8082, :8085, :8086)"]
    ClaimSvc -->|"SELECT ... FROM claims"| ClaimDB[("PostgreSQL: claim_db")]
    ClaimSvc -->|"REST /policies"| PolicySvc["Policy Service (:8081, :8088)"]
    PolicySvc -->|"SELECT ... FROM policies"| PolicyDB[("PostgreSQL: policy_db")]
```

### Architectural Guarantees:
1. **Live Backend Aggregation:** Every call directly scans transactional tables in PostgreSQL.
2. **Multi-Instance Consistency:** As all Claim Service instances connect to the shared PostgreSQL `claim_db`, analytics queries executed on port 8082, 8085, or 8086 deliver identical, consistent data.
3. **Role-Enforced Boundary:** Customer tokens (`ROLE_USER`) receive `HTTP 403 Forbidden` if attempting to call analytics endpoints.

---

## 2. Analytics Endpoints & Telemetry Calculations

### 2.1 Overview Telemetry (`GET /claims/analytics/overview`)

Computes platform-wide claim counts, state counts, and financial volume.

#### Mathematical Definitions:
- **Active Claims:**
  $$\text{Active Claims} = \text{SUBMITTED} + \text{POLICY\_VALIDATED} + \text{UNDER\_REVIEW}$$
- **Total Claimed Amount:**
  $$\text{Total Claimed} = \sum_{c \in \text{Claims}} \text{c.claimAmount}$$
- **Total Approved Amount:**
  $$\text{Total Approved} = \sum_{c \in \text{Approved Claims}} \text{c.claimAmount}$$
- **Approval Rate (%):**
  $$\text{Approval Rate} = \left( \frac{\text{Approved Claims}}{\text{Total Claims}} \right) \times 100$$
- **Rejection Rate (%):**
  $$\text{Rejection Rate} = \left( \frac{\text{Rejected Claims}}{\text{Total Claims}} \right) \times 100$$

#### Response JSON:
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

---

### 2.2 Status Distribution (`GET /claims/analytics/status-distribution`)

Groups claims by status and calculates both absolute count and relative percentage for visualization in donut and pie charts.

#### Response JSON:
```json
[
  { "status": "SUBMITTED", "count": 0, "percentage": 0.0 },
  { "status": "POLICY_VALIDATED", "count": 0, "percentage": 0.0 },
  { "status": "UNDER_REVIEW", "count": 0, "percentage": 0.0 },
  { "status": "APPROVED", "count": 16, "percentage": 55.2 },
  { "status": "REJECTED", "count": 13, "percentage": 44.8 }
]
```

---

### 2.3 Historical Trends (`GET /claims/analytics/trends`)

Groups claims chronologically by year/month to track policyholder submission volume, approved payouts, and rejected cases.

#### Response JSON:
```json
[
  {
    "period": "Sep 2026",
    "totalClaims": 25,
    "approved": 14,
    "rejected": 11,
    "pending": 0,
    "totalAmount": 550000.00
  },
  {
    "period": "Oct 2026",
    "totalClaims": 4,
    "approved": 2,
    "rejected": 2,
    "pending": 0,
    "totalAmount": 54500.00
  }
]
```

---

### 2.4 Financial Performance Aggregates (`GET /claims/analytics/financial-summary`)

Provides portfolio financial indicators for executive capital adequacy planning.

#### Mathematical Definitions:
- **Pending / Rejected Exposure:**
  $$\text{Pending Liability} = \text{Total Claimed} - \text{Total Approved}$$
- **Average Claim Size:**
  $$\text{Average Claim Size} = \frac{\text{Total Claimed}}{\text{Total Claims}}$$
- **Average Approved Payout:**
  $$\text{Average Approved Payout} = \frac{\text{Total Approved}}{\text{Approved Claims Count}}$$

#### Response JSON:
```json
{
  "totalClaimed": 604500.00,
  "totalApproved": 199500.00,
  "totalPendingLiability": 405000.00,
  "averageClaimAmount": 20844.83,
  "averageApprovedAmount": 12468.75
}
```

---

## 3. Frontend Visualization with Recharts

The Administrator Portal integrates `recharts@3.10.1` to render responsive visual components:

1. **Claims Lifecycle Distribution (`PieChart` / `Pie`):**
   - Configured with `innerRadius={55}` and `outerRadius={85}` to render an Aegis donut chart.
   - Status color mapping:
     - `APPROVED`: Emerald `#10B981`
     - `REJECTED`: Rose `#EF4444`
     - `UNDER_REVIEW`: Amber `#F59E0B`
     - `SUBMITTED`: Lavender `#8B7CE8`
     - `POLICY_VALIDATED`: Blue `#3B82F6`
2. **Financial Capital Allocation (`BarChart`):**
   - Displays side-by-side comparison of Total Claimed vs Net Approved vs Rejected volume with formatted currency tick formatters.
3. **Interactive Tooltips and Legends:**
   - Custom stylized tooltip containers adhering to Aegis borders and fonts.
