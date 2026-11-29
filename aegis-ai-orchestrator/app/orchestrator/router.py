import logging
import uuid
from typing import Dict, Any, AsyncGenerator
from app.models.schemas import AuthenticatedUser, ChatRequest, ChatResponse, SourceReference, ChartData
from app.agents.customer_agent import customer_agent
from app.agents.admin_agent import admin_agent
from app.agents.dba_agent import dba_agent
from app.services.conversation_service import conversation_service

logger = logging.getLogger(__name__)

class AIOrchestrator:
    def __init__(self):
        self.agents = {
            "ROLE_USER": customer_agent,
            "ROLE_ADMIN": admin_agent,
            "ROLE_DBA_ADMIN": dba_agent
        }

    async def handle_chat(
        self,
        request: ChatRequest,
        user: AuthenticatedUser
    ) -> ChatResponse:
        # 1. Resolve or create conversation
        conv_id = conversation_service.get_or_create_conversation(
            request.conversation_id,
            user.username,
            user.role,
            title=request.message[:40] + "..." if len(request.message) > 40 else request.message
        )

        # 2. Record User message in database
        conversation_service.add_message(
            conversation_id=conv_id,
            sender=user.username,
            content=request.message
        )

        # 3. Route to designated role agent
        agent = self.agents.get(user.role)
        if not agent:
            logger.error(f"Unrecognized role in orchestrator: {user.role}")
            raise ValueError(f"No agent configured for role: {user.role}")

        logger.info(f"Routing request from {user.username} ({user.role}) to {agent.agent_name}")
        result = await agent.process_query(
            query=request.message,
            user=user,
            current_page=request.current_page
        )

        # 4. Save Assistant response in database
        sources_dicts = [s.dict() for s in result.get("sources", [])]
        chart_dict = result["chart"].dict() if result.get("chart") else None
        
        msg_id = conversation_service.add_message(
            conversation_id=conv_id,
            sender=agent.agent_name,
            content=result["content"],
            sources=sources_dicts,
            chart=chart_dict,
            tool_calls=result.get("tool_calls", [])
        )

        return ChatResponse(
            conversation_id=conv_id,
            message_id=msg_id,
            agent_name=agent.agent_name,
            role=user.role,
            content=result["content"],
            sources=result.get("sources", []),
            chart=result.get("chart"),
            tool_calls=result.get("tool_calls", [])
        )

    async def stream_chat(
        self,
        request: ChatRequest,
        user: AuthenticatedUser
    ) -> AsyncGenerator[Dict[str, Any], None]:
        # 1. Start event
        conv_id = conversation_service.get_or_create_conversation(
            request.conversation_id,
            user.username,
            user.role,
            title=request.message[:40] + "..." if len(request.message) > 40 else request.message
        )

        agent = self.agents.get(user.role)
        if not agent:
            yield {"event": "error", "data": {"message": f"Invalid role: {user.role}"}}
            return

        yield {
            "event": "conversation_started",
            "data": {
                "conversation_id": conv_id,
                "role": user.role,
                "agent_name": agent.agent_name
            }
        }

        # 2. Agent selection event
        yield {
            "event": "agent_selected",
            "data": {"agent_name": agent.agent_name, "role": user.role}
        }

        # 3. Inform tool activity
        yield {
            "event": "tool_started",
            "data": {"message": f"Querying Aegis {user.role.replace('ROLE_', '')} records & knowledge base..."}
        }

        # 4. Run agent logic
        result = await agent.process_query(
            query=request.message,
            user=user,
            current_page=request.current_page
        )

        yield {
            "event": "tool_completed",
            "data": {"tool_calls": result.get("tool_calls", [])}
        }

        # 5. Stream response content chunks (support both content_delta and response_chunk)
        content = result.get("content") or ""
        chunk_size = 60
        for i in range(0, len(content), chunk_size):
            chunk_slice = content[i:i + chunk_size]
            yield {
                "event": "content_delta",
                "data": {
                    "delta": chunk_slice,
                    "chunk": chunk_slice
                }
            }

        # 6. Emit source references and chart data
        if result.get("sources"):
            sources_payload = [s.dict() for s in result["sources"]]
            yield {
                "event": "sources",
                "data": {"sources": sources_payload}
            }

        if result.get("chart"):
            yield {
                "event": "chart",
                "data": {"chart": result["chart"].dict()}
            }

        # 7. Persist to DB and send completed
        sources_dicts = [s.dict() for s in result.get("sources", [])]
        chart_dict = result["chart"].dict() if result.get("chart") else None

        conversation_service.add_message(
            conversation_id=conv_id,
            sender=user.username,
            content=request.message
        )
        msg_id = conversation_service.add_message(
            conversation_id=conv_id,
            sender=agent.agent_name,
            content=content,
            sources=sources_dicts,
            chart=chart_dict,
            tool_calls=result.get("tool_calls", [])
        )

        yield {
            "event": "stream_completed",
            "data": {
                "message_id": msg_id,
                "conversation_id": conv_id,
                "content": content,
                "agent_name": agent.agent_name
            }
        }

orchestrator = AIOrchestrator()
