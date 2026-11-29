from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime

class AuthenticatedUser(BaseModel):
    username: str
    role: str
    token: str

class SourceReference(BaseModel):
    document_id: str
    title: str
    source_path: str
    section: Optional[str] = None
    role_visibility: str
    relevance_score: Optional[float] = None
    snippet: Optional[str] = None

class ChartData(BaseModel):
    chart_type: str  # bar, line, pie, etc.
    title: str
    data: List[Dict[str, Any]]
    x_key: str
    y_keys: List[str]
    description: Optional[str] = None

class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000)
    conversation_id: Optional[str] = None
    current_page: Optional[str] = None  # Non-authoritative UI hint (e.g. "/claims/12")
    stream: bool = False

class ChatResponse(BaseModel):
    conversation_id: str
    message_id: str
    agent_name: str
    role: str
    content: str
    sources: List[SourceReference] = []
    chart: Optional[ChartData] = None
    tool_calls: List[Dict[str, Any]] = []
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class ConversationSummary(BaseModel):
    conversation_id: str
    title: str
    created_at: datetime
    updated_at: datetime
    message_count: int
    role: str

class ConversationDetail(BaseModel):
    conversation_id: str
    title: str
    created_at: datetime
    updated_at: datetime
    role: str
    messages: List[Dict[str, Any]]

class HealthResponse(BaseModel):
    status: str
    service: str
    timestamp: datetime
    llm_provider: str
    model: str
    aegis_gateway: str
