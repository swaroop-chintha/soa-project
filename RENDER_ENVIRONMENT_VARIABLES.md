# AEGIS Insurance Claims Management System — Render Production Environment Variables Guide

This guide details all environment variables, connection settings, and architectural guidelines required to configure and run the AEGIS microservices on **Render** connected to **Aiven Managed PostgreSQL**.

---

## 1. Cloud Architecture Overview

| Layer | Service / Technology | Provider / Location | Details |
|---|---|---|---|
| **Cloud Database** | PostgreSQL 18.7 (Logical Isolation) | **Aiven** (`aegis-production`) | Host: `aegis-production-vaibhavswaroop700-269b.c.aivencloud.com`<br>Port: `15694`<br>SSL: `TLSv1.3` enforced (`sslmode=require`) |
| **Backend Microservices** | Spring Boot 3.3.4 (Java 17/21) | **Render Web Services** | Dockerized containers running under `prod` profile |
| **Service Discovery** | Spring Cloud Netflix Eureka | **Render Web Service** (Internal) | Port: `9000` (`eureka-server`) |
| **API Gateway** | Spring Cloud Gateway | **Render Web Service** (Public/Edge) | Port: `8080` (`api-gateway`) |
| **AI Orchestrator** | FastAPI / Python 3.11 | **Render Web Service** | Port: `8090` (`aegis-ai-orchestrator`) |
| **Frontend** | React 18 / TypeScript / Vite / Nginx | **Render Web Service / Static Site** | Port: `3000` / `80` (`frontend`) |

### Database Mappings (Aiven PostgreSQL)

| Microservice | Target Database | Schema Management | Hibernate Strategy |
|---|---|---|---|
| `auth-service` | `authdb` | Flyway baselined (`V0`) | `ddl-auto: validate` |
| `otp-service` | `authdb` | JPA read / OTP challenge write | `ddl-auto: update` / validated |
| `policy-service` | `policy_db` | Flyway migrations `V1`, `V2` | `ddl-auto: validate` |
| `claim-service` | `claim_db` | Flyway migrations `V1`, `V2` | `ddl-auto: validate` |
| `approval-service` | `approval_db` | Flyway migration `V1` | `ddl-auto: validate` |

> [!IMPORTANT]
> In production (`SPRING_PROFILES_ACTIVE=prod`), Hibernate is set to `validate` across all core database microservices. Hibernate **never alters, creates, or drops tables** automatically in production. All schema evolution is governed strictly by Flyway.

---

## 2. Shared Environment Group (Render Environment Group)

Render allows creating an **Environment Group** (e.g., named `aegis-production-shared`) that can be linked to all backend web services to avoid duplicating common credentials.

| Variable Name | Recommended Production Value | Description |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `prod` | Activates production configuration with SSL and validation |
| `DB_HOST` | `aegis-production-vaibhavswaroop700-269b.c.aivencloud.com` | Aiven PostgreSQL host |
| `DB_PORT` | `15694` | Aiven PostgreSQL port |
| `DATABASE_USERNAME` | `avnadmin` | Aiven service administrator username |
| `DATABASE_PASSWORD` | `<AIVEN_POSTGRES_PASSWORD>` | Aiven service password |
| `DATABASE_SSLMODE` | `require` | Enforces TLSv1.3 connection to Aiven |
| `DB_POOL_MAX_SIZE` | `5` | Maximum HikariCP pool size (keeps total connections $\le 20$) |
| `DB_POOL_MIN_IDLE` | `1` | Minimum idle connections per service |
| `DB_POOL_CONN_TIMEOUT` | `10000` | Connection timeout in milliseconds (10s) |
| `JWT_SECRET` | `<256_BIT_SECRET_KEY>` | Shared secret for signing & verifying JWT tokens |
| `JWT_EXPIRATION_MS` | `86400000` | 24-hour token validity (in milliseconds) |
| `EUREKA_SERVER_URL` | `http://aegis-eureka-server:9000/eureka/` | Internal URL for Eureka service discovery |

> [!TIP]
> Aiven's starter plan provides a connection limit of **20 connections**. Setting `DB_POOL_MAX_SIZE=5` per service ensures the four Spring Boot services stay safely within connection limits.

---

## 3. Microservice-Specific Environment Variables

### A. Auth Service (`auth-service`)
- **Render Service Type**: Web Service (Docker)
- **Port**: `8084`
- **Health Check Path**: `/actuator/health`

| Variable Name | Value / Placeholder | Description |
|---|---|---|
| `PORT` | `8084` | Service HTTP port |
| `DB_NAME` | `authdb` | Target database name |
| `AUTH_DATABASE_URL` | *(Optional override)* `jdbc:postgresql://<DB_HOST>:<DB_PORT>/authdb?sslmode=require` | Explicit JDBC URL |
| `AUTH_ADMIN_PASSWORD` | `<SECURE_ADMIN_SEED_PASSWORD>` | Initial admin account seed password |
| `AUTH_USER_PASSWORD` | `<SECURE_USER_SEED_PASSWORD>` | Initial test user seed password |
| `MAIL_USERNAME` | `<GMAIL_SMTP_EMAIL>` | SMTP notification sender email |
| `MAIL_APP_PASSWORD` | `<GMAIL_APP_SPECIFIC_PASSWORD>` | Google 16-character App Password |
| `DBA_EMAIL` | `<DBA_NOTIFICATION_EMAIL>` | DBA alert recipient email |
| `GOOGLE_CLIENT_ID` | `<GOOGLE_OAUTH_CLIENT_ID>` | Google OAuth2 Client ID |
| `GOOGLE_CLIENT_SECRET` | `<GOOGLE_OAUTH_CLIENT_SECRET>` | Google OAuth2 Client Secret |
| `GOOGLE_REDIRECT_URI` | `https://<FRONTEND_DOMAIN>/oauth2/callback` | OAuth2 redirect URL for frontend |
| `FRONTEND_URL` | `https://<FRONTEND_DOMAIN>` | Origin for CORS and redirects |

---

### B. OTP Service (`otp-service`)
- **Render Service Type**: Web Service (Docker)
- **Port**: `8089`
- **Health Check Path**: `/actuator/health`

| Variable Name | Value / Placeholder | Description |
|---|---|---|
| `PORT` | `8089` | Service HTTP port |
| `DB_NAME` | `authdb` | Shares `authdb` for OTP challenge tracking |
| `OTP_DATABASE_URL` | *(Optional override)* `jdbc:postgresql://<DB_HOST>:<DB_PORT>/authdb?sslmode=require` | Explicit JDBC URL |
| `MAIL_USERNAME` | `<GMAIL_SMTP_EMAIL>` | SMTP sender for 6-digit OTP delivery |
| `MAIL_APP_PASSWORD` | `<GMAIL_APP_SPECIFIC_PASSWORD>` | Google App Password |
| `DBA_EMAIL` | `<DBA_NOTIFICATION_EMAIL>` | Recipient for DBA privilege challenge OTPs |

---

### C. Policy Service (`policy-service`)
- **Render Service Type**: Web Service (Docker)
- **Port**: `8081`
- **Health Check Path**: `/actuator/health`

| Variable Name | Value / Placeholder | Description |
|---|---|---|
| `PORT` | `8081` | Service HTTP port |
| `DB_NAME` | `policy_db` | Target database name |
| `POLICY_DATABASE_URL` | *(Optional override)* `jdbc:postgresql://<DB_HOST>:<DB_PORT>/policy_db?sslmode=require` | Explicit JDBC URL |
| `OPENVERSE_API_URL` | `https://api.openverse.org/v1` | Openverse API endpoint |
| `OPENVERSE_CLIENT_ID` | `LPxjWGp7Y3XMewn4q941kWrBqM953KRn9CpNky9T` | Openverse Application Client ID |
| `OPENVERSE_CLIENT_SECRET` | `<OPENVERSE_CLIENT_SECRET>` | Openverse Application Secret |
| `OPENVERSE_ACCESS_TOKEN` | `<OPENVERSE_BEARER_TOKEN>` | Openverse OAuth2 Bearer Access Token |

---

### D. Claim Service (`claim-service`)
- **Render Service Type**: Web Service (Docker)
- **Port**: `8082`
- **Health Check Path**: `/actuator/health`

| Variable Name | Value / Placeholder | Description |
|---|---|---|
| `PORT` | `8082` | Service HTTP port |
| `DB_NAME` | `claim_db` | Target database name |
| `CLAIM_DATABASE_URL` | *(Optional override)* `jdbc:postgresql://<DB_HOST>:<DB_PORT>/claim_db?sslmode=require` | Explicit JDBC URL |
| `CB_POLICY_WINDOW_SIZE` | `10` | Resilience4j Circuit Breaker window size |
| `CB_POLICY_MIN_CALLS` | `5` | Minimum calls before evaluating failure rate |
| `CB_POLICY_FAIL_RATE` | `50` | Failure rate percentage threshold |
| `CB_POLICY_WAIT_OPEN` | `5s` | Circuit open wait duration |

---

### E. Approval Service (`approval-service`)
- **Render Service Type**: Web Service (Docker)
- **Port**: `8083`
- **Health Check Path**: `/actuator/health`

| Variable Name | Value / Placeholder | Description |
|---|---|---|
| `PORT` | `8083` | Service HTTP port |
| `DB_NAME` | `approval_db` | Target database name |
| `APPROVAL_DATABASE_URL` | *(Optional override)* `jdbc:postgresql://<DB_HOST>:<DB_PORT>/approval_db?sslmode=require` | Explicit JDBC URL |

---

### F. Service Discovery (`eureka-server`)
- **Render Service Type**: Web Service (Docker)
- **Port**: `9000`
- **Health Check Path**: `/actuator/health`

| Variable Name | Value | Description |
|---|---|---|
| `PORT` | `9000` | Eureka registry port |

---

### G. API Gateway (`api-gateway`)
- **Render Service Type**: Web Service (Docker)
- **Port**: `8080`
- **Health Check Path**: `/actuator/health`

| Variable Name | Value / Placeholder | Description |
|---|---|---|
| `PORT` | `8080` | Gateway HTTP port |
| `CORS_ALLOWED_ORIGINS` | `https://<FRONTEND_DOMAIN>,http://localhost:3000` | Allowed origins for CORS |
| `AUTH_RATE_LIMIT_MAX` | `30` | Maximum requests per rate-limiting window |
| `AUTH_RATE_LIMIT_WINDOW` | `60` | Rate limiting window in seconds |

---

### H. AI Orchestrator (`aegis-ai-orchestrator`)
- **Render Service Type**: Web Service (Docker)
- **Port**: `8090`
- **Health Check Path**: `/health`

| Variable Name | Value / Placeholder | Description |
|---|---|---|
| `AI_SERVICE_PORT` | `8090` | FastAPI HTTP port |
| `AEGIS_API_BASE_URL` | `http://aegis-api-gateway:8080` | Internal route to API gateway |
| `JWT_SECRET` | `<256_BIT_SECRET_KEY>` | Must match `JWT_SECRET` used by `auth-service` |
| `OPENROUTER_API_KEY` | `<OPENROUTER_API_KEY>` | OpenRouter Claude Sonnet API Key |
| `OPENROUTER_MODEL` | `~anthropic/claude-sonnet-latest` | LLM model identifier |
| `CORS_ORIGINS` | `https://<FRONTEND_DOMAIN>,http://localhost:3000` | CORS allowed origins |

---

### I. Frontend (`frontend`)
- **Render Service Type**: Web Service (Docker / Nginx) or Static Site
- **Port**: `80` (or `3000` if using development container)

| Variable Name | Value | Description |
|---|---|---|
| `VITE_API_GATEWAY_URL` | `https://<GATEWAY_RENDER_DOMAIN>` | Public URL of deployed API gateway |
| `VITE_AI_SERVICE_URL` | `https://<AI_ORCHESTRATOR_RENDER_DOMAIN>` | Public URL of AI Orchestrator |

---

## 4. Render Step-by-Step Deployment Procedure

```mermaid
flowchart TD
    A["1. Create Render Shared Environment Group<br>(aegis-production-shared)"] --> B["2. Deploy Internal Eureka Discovery Server<br>(aegis-eureka-server:9000)"]
    B --> C["3. Deploy Database Microservices<br>(auth, otp, policy, claim, approval)"]
    C --> D["4. Deploy Edge API Gateway<br>(aegis-api-gateway:8080)"]
    D --> E["5. Deploy AI Orchestrator<br>(aegis-ai-orchestrator:8090)"]
    E --> F["6. Deploy React Frontend<br>(aegis-frontend)"]
    
    subgraph AivenCloud ["Aiven Cloud (Live & Verified)"]
        DB1[("authdb")]
        DB2[("policy_db")]
        DB3[("claim_db")]
        DB4[("approval_db")]
    end
    
    C -.->|"Enforced TLSv1.3 (Port 15694)"| AivenCloud
```

### Steps:
1. **Create Environment Group**:
   - In Render Dashboard, click **New > Environment Group**.
   - Name it `aegis-production-shared`.
   - Add the shared variables: `DB_HOST`, `DB_PORT`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `DATABASE_SSLMODE`, `JWT_SECRET`, etc.
2. **Deploy Eureka Server**:
   - Create Web Service from GitHub repo (`/eureka-server`).
   - Link `aegis-production-shared`.
3. **Deploy Core Microservices**:
   - Create Web Services for `auth-service`, `otp-service`, `policy-service`, `claim-service`, `approval-service`.
   - Link `aegis-production-shared` and set service-specific `DB_NAME` or URL variables.
4. **Deploy Gateway & AI Orchestrator**:
   - Set routing to internal service hostnames.
5. **Deploy Frontend**:
   - Set `VITE_API_GATEWAY_URL` pointing to the public Render domain of `api-gateway`.

---

## 5. Security & Verification Checklist

- [x] **No Plaintext Passwords in Git**: All YAML configuration files use parameterized fallbacks (`${VARIABLE_NAME:fallback}`).
- [x] **SSL Enforcement**: All JDBC connections require `sslmode=require` (`TLSv1.3` verified).
- [x] **Safe Schema Mode**: Hibernate set to `validate` (never modifies or drops production tables).
- [x] **Flyway Migration Alignment**: Baselining enabled (`baseline-on-migrate: true`) to preserve migrated table history.
- [x] **Local Docker Stack Preserved**: Local testing stack operates on mapped port `5434` with `pgdata` intact.
