import pytest
import jwt
from fastapi.testclient import TestClient
from app.main import app
from app.config import settings

client = TestClient(app)

def create_test_jwt(username: str, role: str) -> str:
    payload = {
        "sub": username,
        "role": role,
        "iat": 1700000000,
        "exp": 1900000000
    }
    return jwt.encode(payload, settings.JWT_SECRET.encode("utf-8"), algorithm="HS512")

def test_health_endpoint():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "UP"
    assert data["service"] == "aegis-ai-orchestrator"

def test_chat_unauthenticated():
    response = client.post("/api/v1/chat", json={"message": "Hello"})
    assert response.status_code == 401
    assert "token is missing" in response.json()["detail"]

def test_chat_invalid_role():
    token = create_test_jwt("intruder", "ROLE_HACKER")
    response = client.post(
        "/api/v1/chat",
        headers={"Authorization": f"Bearer {token}"},
        json={"message": "Hello"}
    )
    assert response.status_code == 403
    assert "Invalid user role" in response.json()["detail"]

def test_chat_authenticated_user():
    token = create_test_jwt("test_customer", "ROLE_USER")
    response = client.post(
        "/api/v1/chat",
        headers={"Authorization": f"Bearer {token}"},
        json={"message": "What is the claim approval process?"}
    )
    assert response.status_code == 200
    data = response.json()
    assert data["role"] == "ROLE_USER"
    assert data["agent_name"] == "AEGIS ASSISTANT"
    assert len(data["content"]) > 0
    assert "conversation_id" in data

def test_conversation_endpoints():
    token = create_test_jwt("test_customer", "ROLE_USER")
    
    # 1. Initiate chat to create conversation
    chat_resp = client.post(
        "/api/v1/chat",
        headers={"Authorization": f"Bearer {token}"},
        json={"message": "Explain claim timeline"}
    )
    assert chat_resp.status_code == 200
    conv_id = chat_resp.json()["conversation_id"]

    # 2. List conversations
    list_resp = client.get(
        "/api/v1/chat/conversations",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert list_resp.status_code == 200
    convs = list_resp.json()
    assert any(c["id"] == conv_id for c in convs)

    # 3. Retrieve conversation history
    hist_resp = client.get(
        f"/api/v1/chat/conversations/{conv_id}",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert hist_resp.status_code == 200
    history = hist_resp.json()
    assert len(history["messages"]) >= 2

    # 4. Delete conversation
    del_resp = client.delete(
        f"/api/v1/chat/conversations/{conv_id}",
        headers={"Authorization": f"Bearer {token}"}
    )
    assert del_resp.status_code == 200
    assert del_resp.json()["status"] == "DELETED"
