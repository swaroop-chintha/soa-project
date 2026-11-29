import logging
from typing import Dict, Any, Callable, List, Optional
from app.tools.api_client import AegisApiClient
from app.rag.retriever import rag_retriever
from app.security.permissions import is_tool_allowed
from app.security.sanitizer import sanitize_data

logger = logging.getLogger(__name__)

class ToolDefinition:
    def __init__(
        self,
        name: str,
        description: str,
        required_role: str,
        parameters: Dict[str, Any],
        handler: Callable
    ):
        self.name = name
        self.description = description
        self.required_role = required_role
        self.parameters = parameters
        self.handler = handler

    def to_mcp_schema(self) -> Dict[str, Any]:
        return {
            "name": self.name,
            "description": self.description,
            "inputSchema": {
                "type": "object",
                "properties": self.parameters.get("properties", {}),
                "required": self.parameters.get("required", [])
            }
        }

class MCPRegistry:
    def __init__(self):
        self._tools: Dict[str, ToolDefinition] = {}
        self._register_all_tools()

    def register(self, tool: ToolDefinition):
        self._tools[tool.name] = tool

    def get_tool(self, name: str) -> Optional[ToolDefinition]:
        return self._tools.get(name)

    def get_tools_for_role(self, role: str) -> List[Dict[str, Any]]:
        return [
            tool.to_mcp_schema()
            for tool in self._tools.values()
            if is_tool_allowed(role, tool.name)
        ]

    def _register_all_tools(self):
        # ---------------- CUSTOMER TOOLS ----------------
        self.register(ToolDefinition(
            name="get_my_claims",
            description="Retrieve all insurance claims submitted by the current authenticated customer.",
            required_role="ROLE_USER",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_my_claims()
        ))

        self.register(ToolDefinition(
            name="get_claim_status",
            description="Retrieve the current status and history of a specific claim owned by the customer.",
            required_role="ROLE_USER",
            parameters={
                "properties": {"claim_id": {"type": "integer", "description": "The ID of the claim"}},
                "required": ["claim_id"]
            },
            handler=lambda client, claim_id, **kwargs: client.get_claim_by_id(int(claim_id))
        ))

        self.register(ToolDefinition(
            name="get_claim_decision",
            description="Retrieve transparency explanation for an approved, partially approved, or rejected claim.",
            required_role="ROLE_USER",
            parameters={
                "properties": {"claim_id": {"type": "integer", "description": "The ID of the claim"}},
                "required": ["claim_id"]
            },
            handler=lambda client, claim_id, **kwargs: client.get_claim_decision(int(claim_id))
        ))

        self.register(ToolDefinition(
            name="get_my_policies",
            description="Retrieve all active insurance policies belonging to the current customer.",
            required_role="ROLE_USER",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_my_policies()
        ))

        self.register(ToolDefinition(
            name="get_available_policies",
            description="Browse all available insurance policy offerings on the Aegis platform.",
            required_role="ROLE_USER",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_available_policies()
        ))

        self.register(ToolDefinition(
            name="get_policy_details",
            description="Retrieve specific coverage terms, limits, and details for a policy ID.",
            required_role="ROLE_USER",
            parameters={
                "properties": {"policy_id": {"type": "integer", "description": "The ID of the policy"}},
                "required": ["policy_id"]
            },
            handler=lambda client, policy_id, **kwargs: client.get_policy_by_id(int(policy_id))
        ))

        # ---------------- ADMINISTRATOR TOOLS ----------------
        self.register(ToolDefinition(
            name="get_new_claims",
            description="Retrieve recent or newly submitted claims awaiting review.",
            required_role="ROLE_ADMIN",
            parameters={
                "properties": {"status": {"type": "string", "enum": ["SUBMITTED", "UNDER_REVIEW", "PENDING_DOCUMENTS"]}},
                "required": []
            },
            handler=lambda client, status="SUBMITTED", **kwargs: client.get_all_claims(status=status)
        ))

        self.register(ToolDefinition(
            name="get_pending_claims",
            description="Retrieve all claims currently pending review or approval across the platform.",
            required_role="ROLE_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_all_claims(status="UNDER_REVIEW")
        ))

        self.register(ToolDefinition(
            name="get_claim_details",
            description="Retrieve comprehensive details for any claim for review and decision.",
            required_role="ROLE_ADMIN",
            parameters={
                "properties": {"claim_id": {"type": "integer", "description": "The claim ID"}},
                "required": ["claim_id"]
            },
            handler=lambda client, claim_id, **kwargs: client.get_claim_by_id(int(claim_id))
        ))

        self.register(ToolDefinition(
            name="get_claim_analytics",
            description="Retrieve high-level claim operations KPIs (total, approval rate, active policies).",
            required_role="ROLE_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_admin_analytics_overview()
        ))

        self.register(ToolDefinition(
            name="get_claim_status_distribution",
            description="Retrieve counts of claims grouped by status (SUBMITTED, APPROVED, REJECTED, etc.).",
            required_role="ROLE_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_status_distribution()
        ))

        self.register(ToolDefinition(
            name="get_claim_trends",
            description="Retrieve monthly historical claim submission and approval volume trends.",
            required_role="ROLE_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_claim_trends()
        ))

        self.register(ToolDefinition(
            name="get_financial_summary",
            description="Retrieve financial metrics: total claim amounts, approved payouts, and loss ratios in INR.",
            required_role="ROLE_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_financial_summary()
        ))

        self.register(ToolDefinition(
            name="get_decision_outcomes",
            description="Retrieve statistical breakdown of approved, rejected, and partially approved claims.",
            required_role="ROLE_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_decision_outcomes()
        ))

        self.register(ToolDefinition(
            name="get_processing_delays",
            description="Retrieve claim processing durations, stage transition times, and potential SLA delays.",
            required_role="ROLE_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_processing_delays()
        ))

        self.register(ToolDefinition(
            name="get_processing_time",
            description="Alias for get_processing_delays: retrieve average claim processing times across stages.",
            required_role="ROLE_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_processing_time()
        ))

        self.register(ToolDefinition(
            name="get_policy_distribution",
            description="Retrieve summary of active policies, distributions by policy type, and risk metrics.",
            required_role="ROLE_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_policy_distribution()
        ))

        self.register(ToolDefinition(
            name="get_policy_analytics",
            description="Alias for get_policy_distribution: retrieve operational policy metrics and type distributions.",
            required_role="ROLE_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_policy_analytics()
        ))

        # ---------------- DBA GOVERNANCE TOOLS ----------------
        self.register(ToolDefinition(
            name="get_dba_overview",
            description="Retrieve platform governance metrics (total administrators, active accounts, security alerts).",
            required_role="ROLE_DBA_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_dba_overview()
        ))

        self.register(ToolDefinition(
            name="get_admins",
            description="Retrieve the roster of insurance administrators, their status, and last login dates.",
            required_role="ROLE_DBA_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_admins()
        ))

        self.register(ToolDefinition(
            name="get_admin_activity",
            description="Retrieve audit history and operational actions performed by a specific administrator.",
            required_role="ROLE_DBA_ADMIN",
            parameters={
                "properties": {"admin_id": {"type": "integer", "description": "Administrator user ID"}},
                "required": ["admin_id"]
            },
            handler=lambda client, admin_id, **kwargs: client.get_admin_activity(int(admin_id))
        ))

        self.register(ToolDefinition(
            name="get_admin_performance",
            description="Analyze administrator workloads, claims sanctioned, processing velocity, and pending queues.",
            required_role="ROLE_DBA_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_admin_performance()
        ))

        self.register(ToolDefinition(
            name="get_admin_workload",
            description="Analyze administrator workload queues and identify administrators with highest pending claims.",
            required_role="ROLE_DBA_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_admin_workload()
        ))

        self.register(ToolDefinition(
            name="get_audit_logs",
            description="Retrieve security and operational audit trail logs across all system domains.",
            required_role="ROLE_DBA_ADMIN",
            parameters={
                "properties": {"limit": {"type": "integer", "description": "Max entries to retrieve"}},
                "required": []
            },
            handler=lambda client, limit=25, **kwargs: client.get_audit_logs(limit=limit)
        ))

        self.register(ToolDefinition(
            name="get_security_events",
            description="Retrieve security alerts including MFA challenges, failed logins, and escalation attempts.",
            required_role="ROLE_DBA_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_security_events()
        ))

        self.register(ToolDefinition(
            name="get_platform_health",
            description="Retrieve health status of backend microservices and infrastructure components.",
            required_role="ROLE_DBA_ADMIN",
            parameters={"properties": {}, "required": []},
            handler=lambda client, **kwargs: client.get_platform_health()
        ))

mcp_registry = MCPRegistry()
