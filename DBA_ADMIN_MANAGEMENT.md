# Aegis Claims System — Administrator Lifecycle Management

## 1. Directory & Oversight Capabilities

The DBA Management Console provides complete administrative oversight:
- **Listing**: Comprehensive directory of all system administrators (`GET /dba/admins`).
- **Filtering**: Real-time filtering by status (`ALL`, `ACTIVE`, `DEACTIVATED`).
- **Search**: Case-insensitive substring matching over name, username, and email.
- **Detailed Profiles**: Full view of an administrator's credentials, assignment dates, last login timestamps, and activity history (`GET /dba/admins/{id}`).

---

## 2. Deactivation and Deletion Safeguards

### Mandatory Safeguard Policies
1. **Permanent Audit Retention**: Deactivating or deleting an administrator never deletes associated historical audit records, claim decisions, or policy records.
2. **Designated DBA Immunity**: Attempting to deactivate, delete, or modify the pre-registered DBA account (`maheshpavan811@gmail.com`) is rejected with HTTP 400 Bad Request.
3. **Self-Termination Prevention**: The authenticated DBA cannot deactivate or delete their own active identity.
4. **Immediate Session Termination**: When an administrator is set to `DEACTIVATED`, any subsequent authentication attempt is blocked with HTTP 403 Forbidden ("Account is deactivated. Please contact the Database Administrator.").

---

## 3. Endpoints Contract

| Method | Endpoint | Authorization | Description |
|---|---|---|---|
| `GET` | `/dba/admins` | `ROLE_DBA_ADMIN` | List all administrators with search & filter |
| `GET` | `/dba/admins/{id}` | `ROLE_DBA_ADMIN` | Detailed profile, actions count & last activity |
| `POST` | `/dba/admins` | `ROLE_DBA_ADMIN` | Provision new administrator |
| `PATCH` | `/dba/admins/{id}/status` | `ROLE_DBA_ADMIN` | Update account status (`ACTIVE` / `DEACTIVATED`) |
| `DELETE` | `/dba/admins/{id}` | `ROLE_DBA_ADMIN` | Safe soft-deletion with audit trail preservation |
| `GET` | `/dba/admins/{id}/activity` | `ROLE_DBA_ADMIN` | Chronological activity log for administrator |
