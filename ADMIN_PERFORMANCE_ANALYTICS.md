# Aegis Claims System — Administrator Operational Performance Analytics

## 1. Principles of Objective Performance Tracking

Administrative performance tracking measures operational activity and throughput without subjective bias:
- Does **not** classify administrators as good or bad based purely on approval or rejection counts.
- Displays objective metrics derived directly from actual PostgreSQL records.
- Unattributed legacy records are honestly categorized rather than fabricating historical actor IDs.

---

## 2. Tracked Performance Dimensions

1. **Total Claims Reviewed**: Aggregate sum of claims evaluated by the administrator.
2. **Claims Approved**: Number of claim adjudications resulting in `APPROVED` or `PARTIALLY_APPROVED`.
3. **Claims Rejected**: Number of claim adjudications resulting in `REJECTED`.
4. **Policies Created**: Number of insurance product configurations authored.
5. **Policies Updated**: Number of policy amendments executed.
6. **Total Actions**: Cumulative count of auditable operations executed by the administrator.
7. **Average Claim Processing Duration**: Duration between claim filing and administrator sanction.
8. **Failed Login Telemetry**: Count of unsuccessful authentication attempts on the administrator account.

---

## 3. Visualization Implementation

- Built using **Recharts**.
- Visualizations:
  - Donut distribution of claims approved vs. rejected vs. policies configured.
  - Interactive tooltips with exact numeric counts and percentages.
  - Color-coded badges: Green for Approved, Red for Rejected, Indigo for Policies.
