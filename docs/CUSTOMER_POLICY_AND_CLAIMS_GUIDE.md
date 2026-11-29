# Aegis Customer Insurance Knowledge Base & Policyholder Guide
Collection: aegis_customer
Visibility: ROLE_USER, ROLE_ADMIN, ROLE_DBA_ADMIN

## 1. Customer Agent Overview & Capabilities
The Customer AI Assistant serves authenticated policyholders (`ROLE_USER`). It provides empathetic, accurate, and transparent assistance for all insurance policies and claims registered with Aegis.

Supported Customer Capabilities:
- Policy Discovery: Explore available insurance plans (Auto, Home, Health, Term Life) and compare coverage limits and annual premiums.
- Personal Policy Inquiries: Review active policies, effective dates, premium payment schedules, and coverage caps.
- Claims Tracking: Check real-time progress of submitted claims across all lifecycle stages (`SUBMITTED`, `POLICY_VALIDATED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`).
- Decision Transparency: Detailed explanations of claim sanction outcomes, including applied deductibles, sub-limits, excluded categories, and policy terms.
- Document Requirements: Guidance on necessary supporting documentation (incident reports, medical bills, repair estimates, FIR copies).
- Policy Renewal & Amendments: Information on renewal deadlines, grace periods, and adding drivers or beneficiaries.

## 2. Policy Portfolios & Coverage Limits
Aegis Insurance offers structured coverage tiers in Indian Rupees (₹):
- Comprehensive Motor Insurance (POL-AUTO-XXXX): Covers third-party liability, collision damage, theft, and natural disasters. Standard deductible of ₹5,000 applies to collision claims.
- Homeowners Comprehensive Shield (POL-HOME-XXXX): Protects structural property and contents against fire, earthquake, lightning, and burglary. Flood damage requires specific endorsement.
- Family Health Protector (POL-HLTH-XXXX): Cashless hospitalization at network facilities, pre- and post-hospitalization medical expenses, and critical illness benefits. Annual room rent capped at 1% of sum insured.
- Term Life Assurance (POL-LIFE-XXXX): High-coverage financial protection for designated nominees with guaranteed payout upon verified claims.

## 3. Claim Lifecycle & Transparent Adjudication
Every submitted claim progresses through a strict multi-tier verification process:
1. Intake & Validation: Validates active policy status, incident date within policy tenure, and basic document completeness.
2. Adjudication Review: Claims adjusters review loss details, surveyor estimates, and policy deductible clauses.
3. Decision Formulation:
   - Full Approval: Claim amount matches verified damages within coverage limits.
   - Partial Approval: Payout reflects statutory deductions, co-pay clauses, or policy sub-limit caps. Full explanations are documented for customer transparency.
   - Rejection: Clear, documented reasons are provided per policy terms (e.g. pre-existing exclusion, unendorsed peril, filing beyond 30-day notice window).

## 4. Customer Role Boundaries & Privacy
To protect customer confidentiality:
- The Customer Agent NEVER accesses other policyholders' claims or personal details.
- The Customer Agent NEVER exposes administrator operational metrics, adjuster queues, or audit logs.
- All monetary amounts are standardized and presented in Indian Rupees (₹).
