# Aegis Claims System — Administrative Audit Trail Documentation

## 1. Audit Trail Schema & Durability

All sensitive platform operations are captured in the append-only `admin_audit_logs` PostgreSQL table:

```sql
CREATE TABLE IF NOT EXISTS admin_audit_logs (
    id BIGSERIAL PRIMARY KEY,
    actor_admin_id BIGINT,
    actor_username VARCHAR(100) NOT NULL,
    actor_role VARCHAR(50) NOT NULL,
    action_type VARCHAR(100) NOT NULL,
    target_type VARCHAR(100),
    target_id VARCHAR(100),
    outcome VARCHAR(50) NOT NULL,
    metadata TEXT,
    ip_address VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_audit_actor ON admin_audit_logs(actor_username);
CREATE INDEX IF NOT EXISTS idx_audit_action_type ON admin_audit_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_audit_created ON admin_audit_logs(created_at);
```

---

## 2. Tracked Operational Event Types

| Action Type | Target Type | Trigger Description |
|---|---|---|
| `ADMIN_CREATED` | `USER` | New administrator account provisioned by DBA |
| `ADMIN_STATUS_CHANGED` | `USER` | Administrator deactivated or reactivated |
| `ADMIN_DELETED` | `USER` | Administrator soft-deleted with audit preservation |
| `DBA_MFA_CHALLENGE_ISSUED` | `CHALLENGE` | 6-digit email OTP generated for DBA login |
| `DBA_LOGIN_SUCCESS` | `SESSION` | DBA successfully verified OTP and acquired JWT |
| `LOGIN_SUCCESS` | `SESSION` | Direct password authentication successful |
| `LOGIN_FAILED` | `USER` | Bad credentials or unknown user login attempt |
| `LOGIN_BLOCKED` | `USER` | Deactivated administrator attempted authentication |
| `CLAIM_APPROVED` | `CLAIM` | Insurance claim sanctioned by administrator |
| `CLAIM_REJECTED` | `CLAIM` | Insurance claim denied by administrator |
| `POLICY_CREATED` | `POLICY` | Insurance policy defined by administrator |

---

## 3. Data Sanitization & Redaction Guarantees

The `AuditService` strictly ensures that sensitive secrets are filtered out prior to persistence:
- Plaintext passwords and confirmation strings are **never** logged.
- BCrypt hashes are **never** logged.
- OTP codes and secrets are **never** logged.
- JWT tokens are **never** logged.
- SMTP passwords and secrets are **never** logged.
