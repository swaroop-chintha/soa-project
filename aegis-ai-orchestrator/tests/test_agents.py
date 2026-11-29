import pytest
import anyio
from app.agents.customer_agent import customer_agent
from app.agents.admin_agent import admin_agent
from app.agents.dba_agent import dba_agent
from app.models.schemas import AuthenticatedUser
from app.services.conversation_service import conversation_service

def test_customer_agent_structure():
    user = AuthenticatedUser(
        username="john_doe",
        role="ROLE_USER",
        roles=["ROLE_USER"],
        token="test_token"
    )
    result = anyio.run(customer_agent.process_query, "What is my policy coverage?", user, None)
    assert result["role"] == "ROLE_USER"
    assert result["agent_name"] == "AEGIS ASSISTANT"
    assert "content" in result
    assert isinstance(result["content"], str)

def test_admin_agent_structure():
    user = AuthenticatedUser(
        username="admin",
        role="ROLE_ADMIN",
        roles=["ROLE_ADMIN"],
        token="test_token"
    )
    result = anyio.run(admin_agent.process_query, "What are the underwriting guidelines?", user, None)
    assert result["role"] == "ROLE_ADMIN"
    assert result["agent_name"] == "AEGIS ADMIN ASSISTANT"
    assert "content" in result
    assert isinstance(result["content"], str)

def test_dba_agent_structure():
    user = AuthenticatedUser(
        username="dba_pavan",
        role="ROLE_DBA_ADMIN",
        roles=["ROLE_DBA_ADMIN"],
        token="test_token"
    )
    result = anyio.run(dba_agent.process_query, "Show security policy references", user, None)
    assert result["role"] == "ROLE_DBA_ADMIN"
    assert result["agent_name"] == "AEGIS GOVERNANCE ASSISTANT"
    assert "content" in result
    assert isinstance(result["content"], str)

def test_conversation_persistence():
    conv_id = conversation_service.get_or_create_conversation(None, "john_doe", "ROLE_USER", "Test Topic")
    conversation_service.add_message(conv_id, "user", "Hello Aegis")
    conversation_service.add_message(conv_id, "assistant", "Hello! How can I assist you?")

    history = conversation_service.get_conversation_history(conv_id, "john_doe")
    assert history is not None
    assert len(history["messages"]) == 2
    assert history["messages"][0]["sender"] == "user"
    assert history["messages"][0]["content"] == "Hello Aegis"
    assert history["messages"][1]["sender"] == "assistant"

    # Cleanup
    deleted = conversation_service.delete_conversation(conv_id, "john_doe")
    assert deleted is True
    history_after = conversation_service.get_conversation_history(conv_id, "john_doe")
    assert history_after is None
