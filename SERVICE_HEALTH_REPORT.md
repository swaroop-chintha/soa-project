# Aegis Claims System — Service Health & Discovery Report

**Audit Date:** November 28, 2026  
**Topology:** 11 Microservice Instances + 1 AI Orchestrator Service + 1 Eureka Discovery Server  

---

## 1. Service Instance & Replica Status

| Service Name | Port | Health Status | Eureka Service ID | Replicas Online | Log Location |
|---|---|---|---|---|---|
| **Eureka Discovery Server** | `9000` | **UP** | `EUREKA-SERVER` | 1 / 1 | `logs/eureka-server.log` |
| **API Gateway (Edge)** | `8080` | **UP** | `API-GATEWAY` | 1 / 1 | `logs/api-gateway.log` |
| **Auth Service** | `8084` | **UP** | `AUTH-SERVICE` | 1 / 1 | `logs/auth-service.log` |
| **OTP Service** | `8089` | **UP** | `OTP-SERVICE` | 1 / 1 | `logs/otp-service.log` |
| **Policy Service (Instance 1)** | `8081` | **UP** | `POLICY-SERVICE` | 2 / 2 | `logs/policy-service-1.log` |
| **Policy Service (Instance 2)** | `8088` | **UP** | `POLICY-SERVICE` | 2 / 2 | `logs/policy-service-2.log` |
| **Approval Service (Instance 1)** | `8083` | **UP** | `APPROVAL-SERVICE`| 2 / 2 | `logs/approval-service-1.log` |
| **Approval Service (Instance 2)** | `8087` | **UP** | `APPROVAL-SERVICE`| 2 / 2 | `logs/approval-service-2.log` |
| **Claim Service (Instance 1)** | `8082` | **UP** | `CLAIM-SERVICE` | 3 / 3 | `logs/claim-service-1.log` |
| **Claim Service (Instance 2)** | `8085` | **UP** | `CLAIM-SERVICE` | 3 / 3 | `logs/claim-service-2.log` |
| **Claim Service (Instance 3)** | `8086` | **UP** | `CLAIM-SERVICE` | 3 / 3 | `logs/claim-service-3.log` |
| **FastAPI AI Assistant** | `8090` | **UP / READY** | N/A (Direct) | 1 / 1 | `aegis-ai-orchestrator/logs/ai-service.log` |

---

## 2. Eureka Service Registration Summary

Queried from `http://localhost:9000/eureka/apps`:

```json
{
  "CLAIM-SERVICE": {
    "instances": ["claim-service:8082", "claim-service:8085", "claim-service:8086"],
    "status": "UP (3)"
  },
  "APPROVAL-SERVICE": {
    "instances": ["approval-service:8083", "approval-service:8087"],
    "status": "UP (2)"
  },
  "POLICY-SERVICE": {
    "instances": ["policy-service:8081", "policy-service:8088"],
    "status": "UP (2)"
  },
  "AUTH-SERVICE": {
    "instances": ["auth-service:8084"],
    "status": "UP (1)"
  },
  "OTP-SERVICE": {
    "instances": ["otp-service:8089"],
    "status": "UP (1)"
  },
  "API-GATEWAY": {
    "instances": ["api-gateway:8080"],
    "status": "UP (1)"
  }
}
```

---

## 3. Load Balancing & Failover Verification

- **Policy Service (2 Replicas):** Gateway distributes requests 50/50 round-robin across ports `8081` and `8088`.
- **Claim Service (3 Replicas):** Gateway distributes requests equally in 1/3 round-robin across ports `8082`, `8085`, and `8086`.
- **Approval Service (2 Replicas):** Gateway distributes requests 50/50 round-robin across ports `8083` and `8087`.
- **Failover & Self-Healing:** Stopping instance `8088` resulted in immediate, error-free redirection of all traffic to `8081`. Re-launching `8088` re-established dual-node round-robin balancing within seconds without restarting the Gateway or downstream clients.
