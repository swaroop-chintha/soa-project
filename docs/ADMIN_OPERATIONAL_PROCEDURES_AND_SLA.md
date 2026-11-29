# Aegis Claims Operations, Underwriting & SLA Guidelines
Collection: aegis_admin
Visibility: ROLE_ADMIN, ROLE_DBA_ADMIN

## 1. Administrator AI Copilot Overview
The Administrator AI Copilot assists claims handlers, underwriters, and operations leads (`ROLE_ADMIN`) in managing platform workflows, triaging backlogs, and evaluating approval metrics.

Key Operational Capabilities:
- Workload Triage: Identify newly submitted claims awaiting verification, prioritized by submission timestamp and claimed amount.
- Aging & SLA Tracking: Flag claims pending adjudication beyond the standard 5-business-day SLA window.
- Status Distributions: Real-time platform breakdowns of claims across all lifecycle stages (`SUBMITTED`, `POLICY_VALIDATED`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`).
- Longitudinal Intake Trends: Time-series analytics tracking monthly claim intake volume vs sanction velocity.
- Financial Payout Analysis: Total sanctioned payouts, financial exposure, loss ratios, and average settlement per category in Indian Rupees (₹).
- Sanctioning Outcomes: Approval, partial approval, and rejection ratios across insurance portfolios.

## 2. Service Level Agreements (SLAs) & Review Workflows
Adjudication procedures must adhere to established enterprise benchmarks:
- Intake Verification SLA: Initial policy validation and document checklist verification within 24 hours of submission.
- Priority Triage: Claims exceeding ₹100,000 or involving total loss scenarios require expedited senior adjuster assignment within 48 hours.
- Adjudication SLA: Final decision (Approval, Partial Approval, Rejection) formulated within 5 business days of complete document submission.
- Transparency Mandate: Any partial approval or rejection MUST contain detailed explanatory remarks citing the specific policy terms, deductibles, or exclusion clauses.

## 3. Conversational Analytics & Live Visualizations
When administrators inquire about platform performance, the AI Copilot returns structured JSON metrics feeding dynamic Recharts components:
- Bar Charts: Claims status distributions, category-wise loss distributions, and adjuster throughput.
- Line Charts: 6-month and 12-month rolling trends of submitted claims vs approved disbursements.

## 4. Operational Boundaries & Separation of Duties
- The Admin Agent operates within read-only analytics and operational triage.
- Administrative authentication configuration and raw DBA database logs are restricted to `ROLE_DBA_ADMIN`.
- Decisions and policy modifications require human underwriter execution through official portal forms; the AI does not perform silent write operations.
