import logging
import httpx
from typing import Dict, Any, Optional, List
from app.config import settings

logger = logging.getLogger(__name__)

class AegisApiClient:
    def __init__(self, token: str):
        self.base_url = settings.AEGIS_API_BASE_URL.rstrip("/")
        self.token = token.strip('"').strip("'")
        self.headers = {
            "Authorization": f"Bearer {self.token}",
            "Content-Type": "application/json",
            "Accept": "application/json"
        }
        self.timeout = 10.0

    async def _get(self, endpoint: str, params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        url = f"{self.base_url}{endpoint}"
        try:
            async with httpx.AsyncClient(timeout=self.timeout) as client:
                res = await client.get(url, headers=self.headers, params=params)
                if res.status_code == 200:
                    return {"success": True, "data": res.json()}
                elif res.status_code == 403:
                    return {"success": False, "error": "Access Denied: Insufficient permissions for this resource."}
                elif res.status_code == 404:
                    return {"success": False, "error": f"Resource not found at {endpoint}."}
                else:
                    return {"success": False, "error": f"API returned status {res.status_code}: {res.text}"}
        except httpx.ConnectError:
            logger.error(f"Failed to connect to Aegis API Gateway at {url}")
            return {"success": False, "error": "Aegis API Gateway is currently unreachable."}
        except httpx.TimeoutException:
            logger.error(f"Timeout while calling Aegis API Gateway at {url}")
            return {"success": False, "error": "Request to Aegis API timed out."}
        except Exception as e:
            logger.error(f"Unexpected error calling Aegis API Gateway: {e}")
            return {"success": False, "error": f"Unexpected error: {str(e)}"}

    # --- Customer Endpoints ---
    async def get_my_claims(self) -> Dict[str, Any]:
        return await self._get("/claims/my")

    async def get_claim_by_id(self, claim_id: int) -> Dict[str, Any]:
        return await self._get(f"/claims/{claim_id}")

    async def get_claim_history(self, claim_id: int) -> Dict[str, Any]:
        return await self._get(f"/claims/{claim_id}/history")

    async def get_claim_decision(self, claim_id: int) -> Dict[str, Any]:
        return await self._get(f"/claims/{claim_id}/decision")

    async def get_my_policies(self) -> Dict[str, Any]:
        return await self._get("/policies/my")

    async def get_available_policies(self) -> Dict[str, Any]:
        return await self._get("/policies")

    async def get_policy_by_id(self, policy_id: int) -> Dict[str, Any]:
        return await self._get(f"/policies/{policy_id}")

    # --- Administrator Endpoints ---
    async def get_all_claims(self, status: Optional[str] = None, page: int = 0, size: int = 50) -> Dict[str, Any]:
        params = {"page": page, "size": size}
        if status:
            params["status"] = status
        return await self._get("/claims", params=params)

    async def get_claim_decision_history(self, claim_id: int) -> Dict[str, Any]:
        return await self._get(f"/claims/{claim_id}/decision-history")

    async def get_admin_analytics_overview(self) -> Dict[str, Any]:
        return await self._get("/claims/analytics/overview")

    async def get_status_distribution(self) -> Dict[str, Any]:
        return await self._get("/claims/analytics/status-distribution")

    async def get_claim_trends(self) -> Dict[str, Any]:
        return await self._get("/claims/analytics/trends")

    async def get_processing_time(self) -> Dict[str, Any]:
        return await self._get("/claims/analytics/processing-time")

    async def get_processing_delays(self) -> Dict[str, Any]:
        return await self._get("/claims/analytics/processing-time")

    async def get_financial_summary(self) -> Dict[str, Any]:
        return await self._get("/claims/analytics/financial-summary")

    async def get_decision_outcomes(self) -> Dict[str, Any]:
        return await self._get("/claims/analytics/decision-outcomes")

    async def get_policy_analytics(self) -> Dict[str, Any]:
        return await self._get("/claims/analytics/policy-analytics")

    async def get_policy_distribution(self) -> Dict[str, Any]:
        return await self._get("/claims/analytics/policy-analytics")

    # --- DBA Governance Endpoints ---
    async def get_dba_overview(self) -> Dict[str, Any]:
        return await self._get("/dba/analytics/overview")

    async def get_admins(self) -> Dict[str, Any]:
        return await self._get("/dba/admins")

    async def get_admin_by_id(self, admin_id: int) -> Dict[str, Any]:
        return await self._get(f"/dba/admins/{admin_id}")

    async def get_admin_activity(self, admin_id: int) -> Dict[str, Any]:
        return await self._get(f"/dba/admins/{admin_id}/activity")

    async def get_admin_performance(self) -> Dict[str, Any]:
        return await self._get("/dba/analytics/admin-performance")

    async def get_admin_workload(self) -> Dict[str, Any]:
        return await self._get("/dba/analytics/admin-performance")

    async def get_audit_logs(self, limit: int = 50) -> Dict[str, Any]:
        return await self._get("/dba/audit-logs", params={"size": limit})

    async def get_security_events(self) -> Dict[str, Any]:
        return await self._get("/dba/security/events")

    async def get_platform_health(self) -> Dict[str, Any]:
        return await self._get("/actuator/health")
