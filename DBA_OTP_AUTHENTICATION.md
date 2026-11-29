# Aegis Claims System — Exclusive DBA Email OTP Authentication

## 1. Overview & Identity Constraint

To eliminate credential stuffing and single-factor compromise for system governance, the DBA identity is pre-registered and constrained exclusively to:
- **Email**: `maheshpavan811@gmail.com`
- **Role**: `ROLE_DBA_ADMIN`
- **MFA Method**: Email One-Time Password (OTP)

No other user, email address, or customer account may trigger this OTP authentication flow.

---

## 2. Authentication State Machine

```mermaid
sequenceDiagram
    autonumber
    actor DBA as Database Administrator
    participant UI as Aegis Frontend (Port 3000)
    participant GW as API Gateway (Port 8080)
    participant Auth as Auth Service (Port 8084)
    participant OTP as OTP Service (Port 8089)
    participant SMTP as SMTP Mail Server
    participant DB as PostgreSQL (authdb)

    DBA->>UI: Enters maheshpavan811@gmail.com + Password
    UI->>GW: POST /auth/login
    GW->>Auth: Forward Credentials
    Auth->>DB: Query User & Verify BCrypt Password
    DB-->>Auth: Verified (ROLE_DBA_ADMIN)
    Auth->>OTP: POST /otp/generate (maheshpavan811@gmail.com)
    OTP->>OTP: SecureRandom 6-digit code + BCrypt hash
    OTP->>DB: Save OtpChallenge (used=false, attempts=0, exp=+5m)
    OTP->>SMTP: Send Branded HTML OTP Email
    OTP-->>Auth: Challenge ID + Masked Email
    Auth-->>UI: 200 OK (status: MFA_REQUIRED, challengeId, NO JWT)
    UI->>DBA: Displays 6-digit OTP entry screen
    DBA->>UI: Enters 6-digit code
    UI->>GW: POST /auth/mfa/verify (challengeId, otpCode)
    GW->>Auth: Forward Verification
    Auth->>OTP: POST /otp/verify
    OTP->>DB: Query Challenge, Validate Expiry & Attempts
    OTP->>OTP: BCrypt matches code against hash
    OTP->>DB: Mark used=true
    OTP-->>Auth: Validated
    Auth->>Auth: Generate Privileged JWT (ROLE_DBA_ADMIN)
    Auth-->>UI: 200 OK (JWT Token)
    UI->>UI: Stores JWT & Redirects to /dba/dashboard
```

---

## 3. Security Rules & Constraints

1. **Short-lived Challenge**: Expiration enforced at exactly 5 minutes (300 seconds).
2. **Attempt Limits**: Maximum 5 attempts allowed per challenge. Subsequent attempts permanently invalidate the challenge.
3. **Resend Cooldown**: 60-second cooldown period strictly enforced between OTP resends.
4. **Single-Use Replay Protection**: Each OTP challenge is invalidated (`used = true`) immediately upon first verification. Replay attempts receive HTTP 401 Unauthorized.
5. **No Intermediate Token**: No full or partial JWT is issued prior to successful OTP verification.
