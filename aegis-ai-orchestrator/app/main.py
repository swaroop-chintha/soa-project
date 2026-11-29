import os
import json
import logging
from datetime import datetime
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from app.config import settings
from app.models.schemas import (
    AuthenticatedUser,
    ChatRequest,
    ChatResponse,
    HealthResponse,
    ConversationSummary,
    ConversationDetail
)
from app.security.jwt_validator import validate_jwt_token
from app.orchestrator.router import orchestrator
from app.services.conversation_service import conversation_service
from app.rag.indexer import index_all_documentation

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s"
)
logger = logging.getLogger("aegis.ai")

app = FastAPI(
    title="Aegis Claims AI Orchestrator",
    description="Multi-Agent Role-Aware AI Orchestration Service with RAG and Live Microservice Integration",
    version="1.0.0"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    logger.info("Initializing Aegis AI Orchestrator...")
    # Trigger initial documentation indexing if not already present
    try:
        res = index_all_documentation(docs_dir="../")
        logger.info(f"Documentation indexing completed on startup: {res}")
    except Exception as e:
        logger.warning(f"Could not index documentation on startup: {e}")

@app.get("/health", response_model=HealthResponse)
async def health_check():
    return HealthResponse(
        status="UP",
        service="aegis-ai-orchestrator",
        timestamp=datetime.utcnow(),
        llm_provider=settings.LLM_PROVIDER,
        model=settings.OPENROUTER_MODEL,
        aegis_gateway=settings.AEGIS_API_BASE_URL
    )

@app.get("/ready")
async def readiness_check():
    return {"status": "READY", "timestamp": datetime.utcnow().isoformat()}

@app.post("/api/v1/rag/reindex")
async def trigger_reindex(user: AuthenticatedUser = Depends(validate_jwt_token)):
    # Reindexing can only be triggered by DBA or Admin
    if user.role not in {"ROLE_ADMIN", "ROLE_DBA_ADMIN"}:
        raise HTTPException(status_code=403, detail="Only administrators or DBAs can trigger documentation re-indexing.")
    res = index_all_documentation(docs_dir="../")
    return res

@app.post("/api/v1/chat", response_model=ChatResponse)
async def chat_endpoint(
    request: ChatRequest,
    user: AuthenticatedUser = Depends(validate_jwt_token)
):
    try:
        response = await orchestrator.handle_chat(request, user)
        return response
    except Exception as e:
        logger.error(f"Chat error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/v1/chat/stream")
async def chat_stream_endpoint(
    request: ChatRequest,
    user: AuthenticatedUser = Depends(validate_jwt_token)
):
    async def event_generator():
        async for event in orchestrator.stream_chat(request, user):
            event_name = event.get("event", "message")
            data_str = json.dumps(event.get("data", {}))
            yield f"event: {event_name}\ndata: {data_str}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

@app.get("/api/v1/chat/conversations")
@app.get("/api/v1/conversations")
async def list_conversations(user: AuthenticatedUser = Depends(validate_jwt_token)):
    return conversation_service.list_user_conversations(user.username)

@app.get("/api/v1/chat/conversations/{conversation_id}")
@app.get("/api/v1/conversations/{conversation_id}")
async def get_conversation(
    conversation_id: str,
    user: AuthenticatedUser = Depends(validate_jwt_token)
):
    conv = conversation_service.get_conversation_history(conversation_id, user.username)
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found or access denied.")
    return conv

@app.delete("/api/v1/chat/conversations/{conversation_id}")
@app.delete("/api/v1/conversations/{conversation_id}")
async def delete_conversation(
    conversation_id: str,
    user: AuthenticatedUser = Depends(validate_jwt_token)
):
    success = conversation_service.delete_conversation(conversation_id, user.username)
    if not success:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return {"status": "DELETED", "conversation_id": conversation_id}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.AI_SERVICE_HOST, port=settings.AI_SERVICE_PORT, reload=False)
