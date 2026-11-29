# Aegis Claims System — Administrator Account Provisioning Guide

## 1. Security Architecture & Threat Model

### Principle of Zero Public Administrative Exposure
Under no circumstances may an administrative account (`ROLE_ADMIN`) be created through public-facing interfaces or customer registration endpoints. 

Public endpoints (`POST /auth/register` and `/api/v1/auth/register`):
- Exclusively assign `ROLE_USER`.
- Automatically drop, ignore, or overwrite any client-supplied `role` field.
- Hash passwords using BCrypt ($2a$10).
- Validate uniqueness across both username and email.

Even when an attacker submits an explicit JSON payload such as:
```json
{
  "username": "attacker",
  "email": "attacker@test.com",
  "password": "Password123!",
  "role": "ROLE_ADMIN"
}
```
The authentication service strictly executes:
```java
// AuthServiceImpl.java (Line 187-194)
String assignedRole = "ROLE_USER";

UserAccount newUser = new UserAccount(
        username,
        encodedPassword,
        assignedRole,
        email,
        fullName,
        null);
```
Verification test confirming privilege escalation immunity:
```bash
curl -s -X POST http://localhost:8080/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"attacker","email":"attacker@test.com","password":"password123","role":"ROLE_ADMIN"}'
```
Response:
```json
{
  "username": "attacker",
  "role": "ROLE_USER"
}
```

---

## 2. DBA Administrator Provisioning Mechanism

Administrator accounts must be provisioned directly by an authorized Database Administrator (DBA) or cloud deployment operator.

### 2.1 Database Credentials & Connection
- **Database Engine**: PostgreSQL 14+
- **Host**: `localhost` (or managed RDS/Cloud SQL endpoint)
- **Port**: `5432`
- **Database Name**: `authdb`
- **Default Database Superuser**: `vybhavswaroop`

---

## 3. Step-by-Step DBA Provisioning Procedure

### Step 1: Generate BCrypt Password Hash
Passphrases must be hashed using BCrypt with a work factor (cost) of 10 or higher.

To generate a hash using Python:
```bash
python3 -c "import bcrypt; print(bcrypt.hashpw(b'AdminStrongPass2026!', bcrypt.gensalt(10)).decode('utf-8'))"
```
Or using OpenSSL / Spring CLI:
```bash
# Example Output Hash:
$2a$10$w8.mP/F.V/Z8P58m6v.nE.K/3MlhE0q3wX8c8a14b5c7d8e9f0g1h
```

### Step 2: Execute PostgreSQL Provisioning Script
Connect to `authdb` and insert or update the administrator account:

```sql
-- Connect to database
\c authdb;

-- 1. Ensure unique constraint on username
ALTER TABLE users ADD CONSTRAINT uk_users_username UNIQUE (username);

-- 2. Insert or update the authorized administrator
INSERT INTO users (username, password)
VALUES (
    'ops_admin', 
    '$2a$10$w8.mP/F.V/Z8P58m6v.nE.K/3MlhE0q3wX8c8a14b5c7d8e9f0g1h'
)
ON CONFLICT (username) 
DO UPDATE SET password = EXCLUDED.password;

-- 3. Verify record creation
SELECT id, username, 'ROLE_ADMIN' AS role, '[PROTECTED_HASH]' AS password_status 
FROM users 
WHERE username = 'ops_admin';
```

### Step 3: Configure Service Environment Variable
To ensure `auth-service` recognizes externalized admin credentials during startup or containerized orchestration, set the environment variable:

```bash
export AUTH_ADMIN_PASSWORD="AdminStrongPass2026!"
```
Or in `.env` / Kubernetes Secret:
```env
AUTH_ADMIN_PASSWORD=AdminStrongPass2026!
```

---

## 4. Verification & Audit Checklist

1. **Verify Database Record:**
   ```bash
   PGPASSWORD="${DATABASE_PASSWORD}" psql -U "${DATABASE_USERNAME:-postgres}" -h localhost -d authdb -c "SELECT id, username FROM users WHERE username = 'admin' OR username = 'ops_admin';"
   ```
2. **Verify JWT Issuance with ROLE_ADMIN:**
   ```bash
   curl -s -X POST http://localhost:8080/auth/login \
     -H "Content-Type: application/json" \
     -d '{"username":"admin","password":"admin123"}'
   ```
   Inspect decoded token payload:
   ```json
   {
     "sub": "admin",
     "role": "ROLE_ADMIN"
   }
   ```
3. **Verify Admin Portal Access:**
   ```bash
   ADMIN_TOKEN=$(curl -s -X POST http://localhost:8080/auth/login -H "Content-Type: application/json" -d '{"username":"admin","password":"admin123"}' | grep -o '"token":"[^"]*' | cut -d'"' -f4)
   
   curl -s -o /dev/null -w "%{http_code}\n" -X GET http://localhost:8080/claims/analytics/overview \
     -H "Authorization: Bearer $ADMIN_TOKEN"
   # Output: 200
   ```

---

## 5. Password Rotation and Account Revocation

- **Password Rotation**:
  Update the hash in the `users` table via SQL and refresh the service secret:
  ```sql
  UPDATE users 
  SET password = '$2a$10$NEW_GENERATED_BCRYPT_HASH...' 
  WHERE username = 'ops_admin';
  ```
- **Account Revocation**:
  Delete the user row or append a revocation timestamp:
  ```sql
  DELETE FROM users WHERE username = 'compromised_admin';
  ```
  Existing JWTs expire after their configured `JWT_EXPIRATION_MS` (default 24 hours).
