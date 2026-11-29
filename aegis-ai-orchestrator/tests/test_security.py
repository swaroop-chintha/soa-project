import anyio
from app.security.permissions import is_tool_allowed, is_collection_allowed
from app.security.sanitizer import sanitize_text, sanitize_data
from app.mcp.server import mcp_server

def test_customer_cannot_call_dba_tools():
    assert is_tool_allowed("ROLE_USER", "get_my_claims") is True
    assert is_tool_allowed("ROLE_USER", "get_dba_overview") is False
    assert is_tool_allowed("ROLE_USER", "get_admins") is False
    assert is_tool_allowed("ROLE_USER", "get_audit_logs") is False

def test_admin_cannot_call_dba_tools():
    assert is_tool_allowed("ROLE_ADMIN", "get_new_claims") is True
    assert is_tool_allowed("ROLE_ADMIN", "get_dba_overview") is False
    assert is_tool_allowed("ROLE_ADMIN", "get_admins") is False

def test_role_collection_isolation():
    assert is_collection_allowed("ROLE_USER", "aegis_customer") is True
    assert is_collection_allowed("ROLE_USER", "aegis_dba") is False
    assert is_collection_allowed("ROLE_ADMIN", "aegis_admin") is True
    assert is_collection_allowed("ROLE_ADMIN", "aegis_dba") is False
    assert is_collection_allowed("ROLE_DBA_ADMIN", "aegis_dba") is True

def test_mcp_enforces_server_side_permission():
    async def run_check():
        return await mcp_server.execute_tool(
            tool_name="get_dba_overview",
            arguments={},
            user_role="ROLE_USER",
            user_token="dummy"
        )
    result = anyio.run(run_check)
    assert result["success"] is False
    assert "Permission Denied" in result["error"]

def test_sanitizer():
    raw = "The user password is 'Secret123!' and token is Bearer eyJhbGciOiJIUzUxMiJ9.abc.def"
    sanitized = sanitize_text(raw)
    assert "Secret123" not in sanitized
    assert "[REDACTED_CREDENTIAL]" in sanitized
