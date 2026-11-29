# Aegis Claims System — Database Administrator (DBA) Security Architecture

## 1. Executive Overview

The **Aegis Claims System** implements an enterprise-grade, multi-tiered security architecture establishing strict privilege isolation among three distinct access levels:
1. **Customer (`ROLE_USER`)**: Self-registered policyholders managing personal insurance assets.
2. **Administrator (`ROLE_ADMIN`)**: Privileged insurance adjudicators processing claims and configuring policies.
3. **Database Administrator (`ROLE_DBA_ADMIN`)**: Single designated governance authority controlling administrator lifecycles, auditing operations, and monitoring platform security.

---

## 2. Microservice Topology

```mermaid
flowchart TD
    Client["Browser / REST Client"] --> Gateway["API Gateway (Port 8080)"]
    Gateway --> Eureka["Eureka Discovery (Port 9000)"]
    
    subgraph Core Security & Identity
      Gateway --> Auth["Auth Service (Port 8084)"]
      Gateway --> OTP["OTP Service (Port 8089)"]
      Auth <--> DB[("PostgreSQL authdb")]
      OTP <--> DB
    end
    
    subgraph Insurance Adjudication
      Gateway --> Policy1["Policy Service Replicas (8081, 8088)"]
      Gateway --> Claim1["Claim Service Replicas (8082, 8085, 8086)"]
      Gateway --> Appr1["Approval Service Replicas (8083, 8087)"]
    end
```

---

## 3. Three-Tier Privilege Separation Matrix

| Privilege / Capability | Customer (`ROLE_USER`) | Administrator (`ROLE_ADMIN`) | Database Administrator (`ROLE_DBA_ADMIN`) |
|---|:---:|:---:|:---:|
| Public Self-Registration | ✅ Yes (`/auth/register`) | ❌ Blocked | ❌ Blocked |
| Authentication Workflow | Direct Password | Direct Password | Password + Mandatory Email OTP |
| Adjudicate & Sanction Claims | ❌ Blocked | ✅ Authorized | ❌ Governance Only |
| Create Insurance Policies | ❌ Blocked | ✅ Authorized | ❌ Governance Only |
| Access Admin Portal (`/admin/*`) | ❌ Blocked (403) | ✅ Authorized | ❌ Blocked (Separation of duties) |
| Create Administrator Accounts | ❌ Blocked (403) | ❌ Blocked (403) | ✅ Authorized (`/dba/admins`) |
| Deactivate / Delete Administrators | ❌ Blocked (403) | ❌ Blocked (403) | ✅ Authorized (With Safeguards) |
| Access DBA Console (`/dba/*`) | ❌ Blocked (403) | ❌ Blocked (403) | ✅ Authorized |
| View System Audit Trail | ❌ Blocked (403) | ❌ Blocked (403) | ✅ Immutable Log Access |

---

## 4. Cryptographic Security Standards

1. **Password Hashing**: BCrypt (`$2a$10$...`) with cost factor 10. Passwords and hashes are never exposed in audit logs, API responses, or error messages.
2. **OTP Generation**: Cryptographically secure 6-digit random codes generated using `java.security.SecureRandom`.
3. **OTP Storage**: Stored exclusively as BCrypt hashes in PostgreSQL `otp_challenges`. Plaintext OTP values are never stored.
4. **Token Issuance**: Compact HS512 JWT signed with 256-bit secret key, carrying claims `sub`, `role`, `iat`, and `exp`.
5. **Session Interception**: API Gateway intercepts all incoming requests, scrubs untrusted headers (`X-User-Name`, `X-User-Roles`), and injects verified cryptographic claims from validated JWT tokens.
