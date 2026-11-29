# AEGIS — Production PostgreSQL Database Migration Report to Aiven

**Execution Date**: November 29, 2026  
**Destination Cloud Provider**: Aiven Managed PostgreSQL  
**PostgreSQL Version**: PostgreSQL 18.7 (x86_64-pc-linux-gnu)  
**Overall Migration Status**: **PASS (100% DATA & RELATION INTEGRITY VERIFIED)**

---

## 1. Executive Summary

All four local/Docker AEGIS databases (`authdb`, `policy_db`, `claim_db`, and `approval_db`) were inspected, backed up in custom archive format, safely migrated to the remote Aiven PostgreSQL cluster over enforced SSL (`TLSv1.3`), and validated with complete row-level and constraint parity.

| Database | Tables (Src / Dst) | Rows (Src / Dst) | Sequences Verified | Foreign Keys / Constraints | Migration Status |
|---|:---:|:---:|:---:|:---:|:---:|
| **`authdb`** | 4 / 4 | 265 / 265 | **PASS** (3 sequences) | **PASS** (PKs + UKs) | **PASS** |
| **`policy_db`** | 3 / 3 | 23 / 23 | **PASS** (2 sequences) | **PASS** (PKs, UKs, FKs) | **PASS** |
| **`claim_db`** | 4 / 4 | 172 / 172 | **PASS** (3 sequences) | **PASS** (PKs, UKs, FKs) | **PASS** |
| **`approval_db`** | 2 / 2 | 46 / 46 | **PASS** (1 sequence) | **PASS** (PKs) | **PASS** |

---

## 2. Infrastructure & Connection Details

### Source Database (Local Docker)
- **Container**: `aegis-postgres` (Image: `postgres:15-alpine`)
- **Host / Mapped Port**: `localhost:5434` (Internal: `5432`)
- **Persistent Volume**: `pgdata` (100% preserved)
- **Status**: Running and healthy

### Destination Database (Aiven Managed PostgreSQL)
- **Host**: `aegis-production-vaibhavswaroop700-269b.c.aivencloud.com`
- **Port**: `15694`
- **Service User**: `avnadmin`
- **SSL Mode Enforced**: `require`
- **SSL Protocol & Cipher**: `TLSv1.3` | `TLS_AES_256_GCM_SHA384`
- **Target Databases**: `authdb`, `policy_db`, `claim_db`, `approval_db`

---

## 3. Pre-Migration Backups & Verification

Four custom-format PostgreSQL archives (`.dump`) were created and validated in a secure directory outside the repository (`/tmp/aegis_migration_backups`):

| Database | Backup File Path | File Size | TOC Entries (`pg_restore --list`) | Status |
|---|---|:---:|:---:|:---:|
| `authdb` | `/tmp/aegis_migration_backups/authdb_backup.dump` | 18 KB | 36 | **PASS** |
| `policy_db` | `/tmp/aegis_migration_backups/policy_db_backup.dump` | 11 KB | 39 | **PASS** |
| `claim_db` | `/tmp/aegis_migration_backups/claim_db_backup.dump` | 17 KB | 50 | **PASS** |
| `approval_db` | `/tmp/aegis_migration_backups/approval_db_backup.dump` | 6.2 KB | 28 | **PASS** |

---

## 4. Table-by-Table Data Verification

### A. `authdb` (Authentication, Users, MFA & Audits)
| Table Name | Source Row Count | Aiven Row Count | Parity Match |
|---|:---:|:---:|:---:|
| `users` | 18 | 18 | **PASS** |
| `admin_audit_logs` | 207 | 207 | **PASS** |
| `otp_challenges` | 40 | 40 | **PASS** |
| `flyway_schema_history` | 0 | 0 | **PASS** |

- **Sequences**:
  - `users_id_seq`: Source = 40, Destination = 40 (**PASS**)
  - `admin_audit_logs_id_seq`: Source = 238, Destination = 238 (**PASS**)
  - `otp_challenges_id_seq`: Source = 40, Destination = 40 (**PASS**)
- **Constraints**: Verified primary key `users_pkey`, unique constraint `ukr43af9ap4edm43mmtq01oddj6` (`username`), unique `ukn0iq7iwbj0fil8o8x49si8d64` (`challenge_id`).
- **Core Entities**: Confirmed active presence of `admin` (`ROLE_ADMIN`), `dba_pavan` (`ROLE_DBA_ADMIN`), and `user` (`ROLE_USER`).

### B. `policy_db` (Insurance Policies & Openverse Image Curation)
| Table Name | Source Row Count | Aiven Row Count | Parity Match |
|---|:---:|:---:|:---:|
| `policies` | 13 | 13 | **PASS** |
| `policy_images` | 8 | 8 | **PASS** |
| `flyway_schema_history` | 2 | 2 | **PASS** |

- **Sequences**:
  - `policies_id_seq`: Source = 14, Destination = 14 (**PASS**)
  - `policy_images_id_seq`: Source = 8, Destination = 8 (**PASS**)
- **Foreign Key Integrity**:
  - `policy_images_policy_id_fkey` -> `policies(id)` ON DELETE CASCADE verified.
  - Orphaned image count: **0** (**PASS**).
- **Flyway Migrations**: V1 (baseline policies) and V2 (`V2__policy_images.sql`) recorded with identical checksums.

### C. `claim_db` (Claims Lifecycle, Adjudication History & Decisions)
| Table Name | Source Row Count | Aiven Row Count | Parity Match |
|---|:---:|:---:|:---:|
| `claims` | 36 | 36 | **PASS** |
| `claim_status_history` | 130 | 130 | **PASS** |
| `claim_decisions` | 4 | 4 | **PASS** |
| `flyway_schema_history` | 2 | 2 | **PASS** |

- **Sequences**:
  - `claims_id_seq`: Source = 36, Destination = 36 (**PASS**)
  - `claim_status_history_id_seq`: Source = 130, Destination = 130 (**PASS**)
  - `claim_decisions_id_seq`: Source = 4, Destination = 4 (**PASS**)
- **Foreign Key Integrity**:
  - `fk_history_claim` (`claim_status_history.claim_id` -> `claims.id`): 0 orphaned rows (**PASS**).
  - `fk_decisions_claim` (`claim_decisions.claim_id` -> `claims.id`): 0 orphaned rows (**PASS**).
- **Flyway Migrations**: V1 (baseline claims) and V2 (`V2__add_claim_decisions.sql`) verified.

### D. `approval_db` (Underwriting Rule Approvals & Decisions)
| Table Name | Source Row Count | Aiven Row Count | Parity Match |
|---|:---:|:---:|:---:|
| `approvals` | 45 | 45 | **PASS** |
| `flyway_schema_history` | 1 | 1 | **PASS** |

- **Sequences**:
  - `approvals_id_seq`: Source = 45, Destination = 45 (**PASS**)
- **Indexes**: `approvals_pkey`, `idx_approvals_claim_id`, `idx_approvals_policy_id` active.

---

## 5. Spring Boot JDBC Driver & SSL Verification

Each destination database was validated using the PostgreSQL JDBC Driver (`org.postgresql.Driver` v42.6.2):

```
=================================================
TESTING SPRING BOOT JDBC CONNECTIONS TO AIVEN
=================================================
[PASS] authdb       -> Connected successfully via JDBC!
       SSL Active: true | Protocol: TLSv1.3 | Cipher: TLS_AES_256_GCM_SHA384
       Query verified: SELECT count(*) FROM users -> count = 18
[PASS] policy_db    -> Connected successfully via JDBC!
       SSL Active: true | Protocol: TLSv1.3 | Cipher: TLS_AES_256_GCM_SHA384
       Query verified: SELECT count(*) FROM policies -> count = 13
[PASS] claim_db     -> Connected successfully via JDBC!
       SSL Active: true | Protocol: TLSv1.3 | Cipher: TLS_AES_256_GCM_SHA384
       Query verified: SELECT count(*) FROM claims -> count = 36
[PASS] approval_db  -> Connected successfully via JDBC!
       SSL Active: true | Protocol: TLSv1.3 | Cipher: TLS_AES_256_GCM_SHA384
       Query verified: SELECT count(*) FROM approvals -> count = 45
```

---

## 6. Cloud Deployment & Environment Preparation

A dedicated template has been created at [`.env.production.example`](file:///Users/vybhavswaroop/Desktop/SOA%20project/.env.production.example) detailing the exact environment variables required for Render / cloud deployment:

```bash
# Service Profile
SPRING_PROFILES_ACTIVE=prod

# Aiven Managed PostgreSQL Configuration
DB_HOST=aegis-production-vaibhavswaroop700-269b.c.aivencloud.com
DB_PORT=15694
DATABASE_USERNAME=avnadmin
DATABASE_PASSWORD=YOUR_AIVEN_DB_PASSWORD
DATABASE_SSLMODE=require

# Service-Specific Database URLs (JDBC format with SSL enabled)
AUTH_DATABASE_URL=jdbc:postgresql://aegis-production-vaibhavswaroop700-269b.c.aivencloud.com:15694/authdb?sslmode=require
POLICY_DATABASE_URL=jdbc:postgresql://aegis-production-vaibhavswaroop700-269b.c.aivencloud.com:15694/policy_db?sslmode=require
CLAIM_DATABASE_URL=jdbc:postgresql://aegis-production-vaibhavswaroop700-269b.c.aivencloud.com:15694/claim_db?sslmode=require
APPROVAL_DATABASE_URL=jdbc:postgresql://aegis-production-vaibhavswaroop700-269b.c.aivencloud.com:15694/approval_db?sslmode=require
```

### Local Development Preservation
- The local Docker PostgreSQL stack (`aegis-postgres` container mapping `5434:5432` with volume `pgdata`) remains running, healthy, and untouched.
- Local configuration in `.env` continues pointing to the local cluster, ensuring local offline development is preserved without Aiven dependency.

---

## 7. Audit Checklist & Verification Status

| Checklist Item | Required Status | Verified Status |
|---|:---:|:---:|
| Source database non-destructive read | Preserved | **PASS** |
| Local backups generated & verified | 4 archives | **PASS** |
| Zero exposure of credentials in Git / logs | Zero leaks | **PASS** |
| Aiven SSL connectivity (`require`) | TLSv1.3 | **PASS** |
| Complete schema and constraint restoration | All 4 DBs | **PASS** |
| Exact row count parity | 100% match | **PASS** |
| Sequence last-value synchronization | All sequences | **PASS** |
| Zero foreign-key orphaned records | 0 orphans | **PASS** |
| Spring Boot PostgreSQL JDBC compatibility | All 4 DBs | **PASS** |
| Local Docker environment preserved | 14 containers up | **PASS** |
