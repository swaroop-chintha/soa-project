# Aegis Database Administrator (DBA) Governance, Security & Runbooks
Collection: aegis_dba
Visibility: ROLE_DBA_ADMIN only

## 1. DBA Governance Assistant Overview
The DBA Governance AI Assistant serves the designated Database Administrator (`ROLE_DBA_ADMIN`). It provides privileged oversight over platform operations, identity governance, administrator workload balance, database audit trails, and security events.

Key Governance Capabilities:
- Administrator Performance Analysis: Comparative workload metrics (claims processed, pending queues, average turnaround velocity) across all provisioned insurance administrators.
- Identity & Role Governance: Roster management of provisioned administrator accounts (`ACTIVE`, `DEACTIVATED`, `LOCKED`), last login timestamps, and creation audits.
- Multi-Factor Authentication (MFA): Enforcement of email OTP authentication via dedicated `otp-service` on port 8089 for all DBA console sessions.
- Security Anomaly Detection: Rapid identification of failed authentication spikes, unauthorized role elevation attempts, and unexpected access patterns.
- Comprehensive Audit Trails: Tamper-evident immutable audit logs capturing actor, action, target, timestamp, and client IP address.

## 2. Administrator Workload Balancing & Velocity Standards
To ensure unbiased and timely adjudication:
- Workload Thresholds: Administrators should maintain balanced queues. Backlogs exceeding 10 claims or aging over 5 days are flagged for rebalancing.
- Productivity Comparison: Lower volume by an adjuster must be analyzed in context of case complexity rather than assuming underperformance.
- Self-Action Prohibitions: Administrators cannot approve their own submitted claims or adjust policies where they are listed as beneficiaries.

## 3. Database Security Runbooks & Incident Protocols
- Privilege Separation: Application services connect via restricted schema permissions. DDL migrations are strictly managed via Flyway.
- Account Lockout Protocol: 5 consecutive failed login attempts trigger temporary account lock.
- DBA MFA Protocol: Single-use 6-digit OTP codes expire in 5 minutes with a mandatory 60-second cooldown between resend requests.
- Breach Containment Runbook: If suspicious administrative activity is detected:
  1. Inspect the immutable audit log for the actor's session.
  2. Immediately set the compromised account status to `DEACTIVATED` using the DBA console.
  3. Terminate active JWT tokens and invalidate corresponding session caches.
  4. Review affected claims and approval records for unauthorized status mutations.

## 4. Strict Human-in-the-Loop Safeguards
The DBA Governance Assistant operates under strict safeguards:
- The AI never executes silent or unconfirmed destructive database operations (`DROP`, `TRUNCATE`, `DELETE`).
- Reversals and status changes require explicit confirmation and execute solely through authenticated Spring Boot endpoints with full audit trail logging.
