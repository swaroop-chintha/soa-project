import anyio
from app.orchestrator.router import AIOrchestrator
from app.models.schemas import AuthenticatedUser

def test_role_agent_routing():
    orchestrator = AIOrchestrator()
    
    # Customer
    user = AuthenticatedUser(username="test_user", role="ROLE_USER", token="mock")
    agent = orchestrator.agents.get(user.role)
    assert agent.agent_name == "AEGIS ASSISTANT"
    assert agent.role == "ROLE_USER"

    # Admin
    admin = AuthenticatedUser(username="test_admin", role="ROLE_ADMIN", token="mock")
    agent = orchestrator.agents.get(admin.role)
    assert agent.agent_name == "AEGIS ADMIN ASSISTANT"
    assert agent.role == "ROLE_ADMIN"

    # DBA
    dba = AuthenticatedUser(username="test_dba", role="ROLE_DBA_ADMIN", token="mock")
    agent = orchestrator.agents.get(dba.role)
    assert agent.agent_name == "AEGIS GOVERNANCE ASSISTANT"
    assert agent.role == "ROLE_DBA_ADMIN"
