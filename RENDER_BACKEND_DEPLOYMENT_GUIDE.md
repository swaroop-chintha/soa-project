# AEGIS — Render Backend Deployment Guide

**Version**: 1.0 — November 29, 2026  
**Status**: READY FOR DEPLOYMENT  
**Target Platform**: Render.com Web Services + Aiven PostgreSQL  

---

## Architecture Overview

```
                     [Internet]
                         │
              ┌──────────▼──────────┐
              │   aegis-api-gateway  │  PUBLIC (Render Web Service)
              │   Port 8080          │  → Starter plan, HTTPS auto-provisioned
              └──────────┬──────────┘
                         │  lb://service-name  (Eureka)
              ┌──────────▼──────────┐
              │ aegis-eureka-server  │  INTERNAL (Render Private Service)
              │   Port 9000          │  → http://aegis-eureka-server:9000
              └──────────┬──────────┘
       ┌──────┬──────────┼──────────┬──────┐
       ▼      ▼          ▼          ▼      ▼
  auth  otp  policy   claim    approval   (all INTERNAL)
  8084  8089  8081    8082      8083

              [Aiven Cloud PostgreSQL]
   authdb ← auth-service, otp-service
   policy_db ← policy-service
   claim_db ← claim-service
   approval_db ← approval-service
   Host: aegis-production-vaibhavswaroop700-269b.c.aivencloud.com:15694
   SSL: TLSv1.3 (sslmode=require) ✅ VERIFIED
```

---

## Critical: Eureka on Render

The API Gateway routes all requests using `lb://service-name` (Eureka discovery). The claim-service also calls `http://policy-service` and `http://approval-service` via `@LoadBalanced RestClient`.

**This requires Eureka to be running and all services registered before the gateway accepts traffic.**

Render's private networking resolves `http://aegis-eureka-server:9000` **across all services in the same Render account/region** using the service name as hostname. This is compatible with our Eureka setup.

> [!IMPORTANT]
> Set `EUREKA_SERVER_URL=http://aegis-eureka-server:9000/eureka/` on **every backend service**. This is the Render private hostname, not `localhost`.

---

## Pre-Deployment Checklist

- [x] Aiven PostgreSQL: 4 databases provisioned and verified (authdb, policy_db, claim_db, approval_db)
- [x] Aiven SSL: TLSv1.3 enforced (`sslmode=require`)
- [x] Spring Boot prod profiles: Reconciled with Aiven connection params
- [x] Multi-stage Dockerfiles: Updated for Render source builds (target/ is gitignored)
- [x] `render.yaml` Blueprint: Generated
- [x] `otp-service/application-prod.yml`: Created
- [x] `api-gateway/application-prod.yml`: Created
- [ ] GitHub push: Push all changes to `main` branch
- [ ] Render secrets: Set `sync: false` env vars manually in Render dashboard

---

## Step-by-Step Deployment

### STEP 0 — Push to GitHub (do this first)

```bash
cd "/Users/vybhavswaroop/Desktop/SOA project"
git add \
  render.yaml \
  RENDER_ENVIRONMENT_VARIABLES.md \
  RENDER_BACKEND_DEPLOYMENT_GUIDE.md \
  .env.production.example \
  AEGIS_AIVEN_DATABASE_MIGRATION_REPORT.md \
  eureka-server/Dockerfile \
  auth-service/Dockerfile \
  otp-service/Dockerfile \
  policy-service/Dockerfile \
  claim-service/Dockerfile \
  approval-service/Dockerfile \
  api-gateway/Dockerfile \
  auth-service/src/main/resources/application.yml \
  auth-service/src/main/resources/application-prod.yml \
  otp-service/src/main/resources/application.yml \
  otp-service/src/main/resources/application-prod.yml \
  api-gateway/src/main/resources/application-prod.yml \
  policy-service/src/main/resources/application-prod.yml \
  claim-service/src/main/resources/application-prod.yml \
  approval-service/src/main/resources/application-prod.yml

git commit -m "feat: Add Render deployment config, multi-stage Dockerfiles, Aiven prod profiles"
git push origin main
```

---

### STEP 1 — Create Render Web Services

Go to [https://dashboard.render.com](https://dashboard.render.com) → **New → Blueprint** and connect your GitHub repo `swaroop-chintha/soa-project`. Render will detect `render.yaml` and auto-create all 7 services.

**OR** create manually in this exact order:

#### Service 1: Eureka Server
| Setting | Value |
|---|---|
| **Name** | `aegis-eureka-server` |
| **Runtime** | Docker |
| **Dockerfile Path** | `./eureka-server/Dockerfile` |
| **Docker Context** | `./eureka-server` |
| **Plan** | Starter (\$7/mo) |
| **Region** | Oregon (us-west-2) |
| **Port** | 9000 |
| **Health Check Path** | `/actuator/health` |

Environment Variables:
```
PORT=9000
LOG_LEVEL_ROOT=WARN
```

---

#### Service 2: Auth Service
| Setting | Value |
|---|---|
| **Name** | `aegis-auth-service` |
| **Dockerfile Path** | `./auth-service/Dockerfile` |
| **Docker Context** | `./auth-service` |
| **Plan** | Starter |
| **Port** | 8084 |
| **Health Check Path** | `/actuator/health` |

Environment Variables (**🔒 = set as Secret**):
```
PORT=8084
SPRING_PROFILES_ACTIVE=prod
EUREKA_SERVER_URL=http://aegis-eureka-server:9000/eureka/
DB_HOST=aegis-production-vaibhavswaroop700-269b.c.aivencloud.com
DB_PORT=15694
DB_NAME=authdb
DATABASE_USERNAME=avnadmin
DATABASE_PASSWORD=🔒 <Aiven password>
DATABASE_SSLMODE=require
DB_POOL_MAX_SIZE=5
DB_POOL_MIN_IDLE=1
JWT_SECRET=🔒 <256-bit secret>
JWT_EXPIRATION_MS=86400000
MAIL_USERNAME=aegis.system.notification@gmail.com
MAIL_APP_PASSWORD=🔒 <Gmail App Password>
DBA_EMAIL=maheshpavan811@gmail.com
AUTH_ADMIN_PASSWORD=🔒 <secure admin password>
AUTH_USER_PASSWORD=🔒 <secure user password>
GOOGLE_CLIENT_ID=88599269343-ogjb7qjcnvomjk5qtmk894bc2o2piubm.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=🔒 <Google OAuth secret>
GOOGLE_REDIRECT_URI=https://aegis-api-gateway.onrender.com/login/oauth2/code/google
FRONTEND_URL=https://aegis-frontend.onrender.com
LOG_LEVEL_ROOT=WARN
LOG_LEVEL_APP=INFO
```

---

#### Service 3: OTP Service
| Setting | Value |
|---|---|
| **Name** | `aegis-otp-service` |
| **Dockerfile Path** | `./otp-service/Dockerfile` |
| **Docker Context** | `./otp-service` |
| **Port** | 8089 |

Environment Variables:
```
PORT=8089
SPRING_PROFILES_ACTIVE=prod
EUREKA_SERVER_URL=http://aegis-eureka-server:9000/eureka/
DB_HOST=aegis-production-vaibhavswaroop700-269b.c.aivencloud.com
DB_PORT=15694
DB_NAME=authdb
DATABASE_USERNAME=avnadmin
DATABASE_PASSWORD=🔒 <same Aiven password>
DATABASE_SSLMODE=require
DB_POOL_MAX_SIZE=3
JWT_SECRET=🔒 <MUST be identical to auth-service JWT_SECRET>
MAIL_USERNAME=aegis.system.notification@gmail.com
MAIL_APP_PASSWORD=🔒 <Gmail App Password>
DBA_EMAIL=maheshpavan811@gmail.com
LOG_LEVEL_ROOT=WARN
```

---

#### Service 4: Policy Service
| Setting | Value |
|---|---|
| **Name** | `aegis-policy-service` |
| **Dockerfile Path** | `./policy-service/Dockerfile` |
| **Docker Context** | `./policy-service` |
| **Port** | 8081 |

Environment Variables:
```
PORT=8081
SPRING_PROFILES_ACTIVE=prod
EUREKA_SERVER_URL=http://aegis-eureka-server:9000/eureka/
DB_HOST=aegis-production-vaibhavswaroop700-269b.c.aivencloud.com
DB_PORT=15694
DB_NAME=policy_db
DATABASE_USERNAME=avnadmin
DATABASE_PASSWORD=🔒 <Aiven password>
DATABASE_SSLMODE=require
DB_POOL_MAX_SIZE=5
OPENVERSE_API_URL=https://api.openverse.org/v1
OPENVERSE_CLIENT_ID=LPxjWGp7Y3XMewn4q941kWrBqM953KRn9CpNky9T
OPENVERSE_CLIENT_SECRET=🔒 <Openverse client secret>
OPENVERSE_ACCESS_TOKEN=🔒 <Openverse bearer token>
LOG_LEVEL_ROOT=WARN
```

---

#### Service 5: Claim Service
| Setting | Value |
|---|---|
| **Name** | `aegis-claim-service` |
| **Dockerfile Path** | `./claim-service/Dockerfile` |
| **Docker Context** | `./claim-service` |
| **Port** | 8082 |

Environment Variables:
```
PORT=8082
SPRING_PROFILES_ACTIVE=prod
EUREKA_SERVER_URL=http://aegis-eureka-server:9000/eureka/
DB_HOST=aegis-production-vaibhavswaroop700-269b.c.aivencloud.com
DB_PORT=15694
DB_NAME=claim_db
DATABASE_USERNAME=avnadmin
DATABASE_PASSWORD=🔒 <Aiven password>
DATABASE_SSLMODE=require
DB_POOL_MAX_SIZE=5
LOG_LEVEL_ROOT=WARN
```

---

#### Service 6: Approval Service
| Setting | Value |
|---|---|
| **Name** | `aegis-approval-service` |
| **Dockerfile Path** | `./approval-service/Dockerfile` |
| **Docker Context** | `./approval-service` |
| **Port** | 8083 |

Environment Variables:
```
PORT=8083
SPRING_PROFILES_ACTIVE=prod
EUREKA_SERVER_URL=http://aegis-eureka-server:9000/eureka/
DB_HOST=aegis-production-vaibhavswaroop700-269b.c.aivencloud.com
DB_PORT=15694
DB_NAME=approval_db
DATABASE_USERNAME=avnadmin
DATABASE_PASSWORD=🔒 <Aiven password>
DATABASE_SSLMODE=require
DB_POOL_MAX_SIZE=5
LOG_LEVEL_ROOT=WARN
```

---

#### Service 7: API Gateway (PUBLIC)
| Setting | Value |
|---|---|
| **Name** | `aegis-api-gateway` |
| **Dockerfile Path** | `./api-gateway/Dockerfile` |
| **Docker Context** | `./api-gateway` |
| **Port** | 8080 |
| **Health Check Path** | `/actuator/health` |

Environment Variables:
```
PORT=8080
SPRING_PROFILES_ACTIVE=prod
EUREKA_SERVER_URL=http://aegis-eureka-server:9000/eureka/
JWT_SECRET=🔒 <MUST be identical to auth-service JWT_SECRET>
CORS_ALLOWED_ORIGINS=https://aegis-frontend.onrender.com,http://localhost:3000
AUTH_RATE_LIMIT_MAX=30
AUTH_RATE_LIMIT_WINDOW=60
LOG_LEVEL_ROOT=WARN
LOG_LEVEL_APP=INFO
```

---

## Secrets You Must Set Manually in Render

> [!CAUTION]
> Never commit these values to Git. Set them exclusively via the Render dashboard.

| Secret Variable | Description | Required By |
|---|---|---|
| `DATABASE_PASSWORD` | Aiven `avnadmin` password | All 5 database services |
| `JWT_SECRET` | 256-bit JWT signing key | auth-service, otp-service, api-gateway |
| `MAIL_APP_PASSWORD` | Gmail 16-char App Password | auth-service, otp-service |
| `AUTH_ADMIN_PASSWORD` | Seed password for admin account | auth-service |
| `AUTH_USER_PASSWORD` | Seed password for test user | auth-service |
| `GOOGLE_CLIENT_SECRET` | Google OAuth2 client secret | auth-service |
| `OPENVERSE_CLIENT_SECRET` | Openverse API client secret | policy-service |
| `OPENVERSE_ACCESS_TOKEN` | Openverse bearer access token | policy-service |

> [!TIP]
> Use Render's **Environment Groups** feature to share `DATABASE_PASSWORD`, `JWT_SECRET`, and `MAIL_APP_PASSWORD` across services without duplicating them. Create a group named `aegis-secrets` and link it to all 7 services.

---

## Expected Startup Order & Health Checks

Render does not enforce startup ordering. However, services that cannot reach Eureka will retry until it's available. Plan for this:

1. **Eureka** starts first (60s startup). Health: `GET /actuator/health`
2. **Auth** starts and registers with Eureka (~90s). Health: `GET /actuator/health`
3. **OTP** registers with Eureka (~90s). Health: `GET /actuator/health`
4. **Policy**, **Claim**, **Approval** register (~90s each). Health: `GET /actuator/health`
5. **Gateway** fetches registry from Eureka (~90s). Health: `GET /actuator/health`

**Allow 5–10 minutes for the entire stack to stabilize** after all services turn green.

---

## Post-Deployment Verification Endpoints

Replace `<GATEWAY_URL>` with your actual Render gateway public URL.

```bash
# 1. Gateway health
curl https://<GATEWAY_URL>/actuator/health

# 2. Auth login (verify JWT + database)
curl -X POST https://<GATEWAY_URL>/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"<AUTH_ADMIN_PASSWORD>"}'

# 3. Policies endpoint (verify policy-service + Aiven)
curl https://<GATEWAY_URL>/policies \
  -H "Authorization: Bearer <JWT_FROM_STEP_2>"

# 4. Claims endpoint (verify claim-service + Aiven)
curl https://<GATEWAY_URL>/claims \
  -H "Authorization: Bearer <JWT_FROM_STEP_2>"

# 5. Approvals endpoint (verify approval-service + Aiven)
curl https://<GATEWAY_URL>/approvals \
  -H "Authorization: Bearer <JWT_FROM_STEP_2>"
```

---

## Troubleshooting

| Symptom | Likely Cause | Fix |
|---|---|---|
| Service fails with `Connection refused: eureka-server:9000` | Eureka not ready yet | Wait 2 min, services auto-retry |
| `password authentication failed for user avnadmin` | Wrong `DATABASE_PASSWORD` env var | Re-check the secret in Render dashboard |
| `Schema-validation: missing table` | Flyway migration not run | Ensure `SPRING_PROFILES_ACTIVE=prod` and Flyway `baseline-on-migrate=true` |
| Gateway returns 503 for `/policies/**` | policy-service not registered in Eureka | Check policy-service logs for Eureka registration |
| `JWT signature does not match` | `JWT_SECRET` mismatch between auth/gateway | Ensure exact same value across all 3 services |
| Docker build fails: `target/*.jar: No such file or directory` | Old single-stage Dockerfile used | Use the new multi-stage Dockerfiles from this PR |

---

## Local Dev — No Changes Required

Your local Docker Compose stack on port `5434` (container `aegis-postgres`, volume `pgdata`) is **completely unaffected** by this deployment. All Render configuration is in separate `application-prod.yml` profiles and environment variables.

To run locally: `docker compose up -d` (unchanged)
