from typing import Set, Dict

CUSTOMER_TOOLS: Set[str] = {
    "get_my_claims",
    "get_claim_status",
    "get_claim_decision",
    "get_my_policies",
    "get_available_policies",
    "get_policy_details",
    "compare_policies",
    "get_required_documents",
    "get_platform_help",
    "search_documentation"
}

ADMIN_TOOLS: Set[str] = {
    "get_new_claims",
    "get_pending_claims",
    "get_claim_details",
    "get_claim_decision_history",
    "get_claim_analytics",
    "get_claim_status_distribution",
    "get_claim_trends",
    "get_processing_delays",
    "get_processing_time",
    "get_financial_summary",
    "get_decision_outcomes",
    "get_policy_distribution",
    "get_policy_analytics",
    "prepare_claim_report",
    "search_documentation"
}

DBA_TOOLS: Set[str] = {
    "get_dba_overview",
    "get_admins",
    "get_admin_details",
    "get_admin_activity",
    "get_admin_performance",
    "get_admin_workload",
    "get_audit_logs",
    "get_security_events",
    "get_platform_health",
    "get_workload_recommendations",
    "search_documentation"
}

ROLE_TOOL_MAP: Dict[str, Set[str]] = {
    "ROLE_USER": CUSTOMER_TOOLS,
    "ROLE_ADMIN": ADMIN_TOOLS,
    "ROLE_DBA_ADMIN": DBA_TOOLS
}

ROLE_COLLECTION_MAP: Dict[str, Set[str]] = {
    "ROLE_USER": {"aegis_public", "aegis_customer"},
    "ROLE_ADMIN": {"aegis_public", "aegis_admin"},
    "ROLE_DBA_ADMIN": {"aegis_public", "aegis_dba"}
}

def is_tool_allowed(role: str, tool_name: str) -> bool:
    allowed_tools = ROLE_TOOL_MAP.get(role, set())
    return tool_name in allowed_tools

def is_collection_allowed(role: str, collection_name: str) -> bool:
    allowed_collections = ROLE_COLLECTION_MAP.get(role, set())
    return collection_name in allowed_collections
