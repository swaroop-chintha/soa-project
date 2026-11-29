import logging
from typing import Dict, Any
from app.mcp.registry import mcp_registry
from app.tools.api_client import AegisApiClient
from app.security.permissions import is_tool_allowed
from app.security.sanitizer import sanitize_data

logger = logging.getLogger(__name__)

class MCPServer:
    def __init__(self):
        self.registry = mcp_registry

    async def execute_tool(
        self,
        tool_name: str,
        arguments: Dict[str, Any],
        user_role: str,
        user_token: str
    ) -> Dict[str, Any]:
        # 1. Permission check
        if not is_tool_allowed(user_role, tool_name):
            logger.warning(f"Unauthorized tool execution attempt: role {user_role} tried to invoke {tool_name}")
            return {
                "success": False,
                "error": f"Permission Denied: Your role ({user_role}) is not authorized to invoke tool '{tool_name}'."
            }

        # 2. Tool existence
        tool = self.registry.get_tool(tool_name)
        if not tool:
            return {
                "success": False,
                "error": f"Tool '{tool_name}' is not registered."
            }

        # 3. Execution
        try:
            client = AegisApiClient(token=user_token)
            logger.info(f"Executing tool {tool_name} for role {user_role}")
            raw_result = await tool.handler(client, **arguments)
            # 4. Sanitize sensitive properties
            sanitized = sanitize_data(raw_result)
            return sanitized
        except Exception as e:
            logger.error(f"Error executing tool {tool_name}: {e}")
            return {
                "success": False,
                "error": f"Tool execution error: {str(e)}"
            }

mcp_server = MCPServer()
