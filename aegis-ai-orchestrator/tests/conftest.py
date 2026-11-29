import pytest
from unittest.mock import MagicMock
import httpx

@pytest.fixture
def anyio_backend():
    return 'asyncio'

@pytest.fixture(autouse=True)
def mock_openrouter_http(monkeypatch):
    """
    Autouse fixture to intercept all outbound HTTP calls to OpenRouter
    and prevent any real network requests or 402 quota errors during testing.
    """
    mock_response = MagicMock(spec=httpx.Response)
    mock_response.status_code = 200
    mock_response.json.return_value = {
        "id": "gen-mock-12345",
        "choices": [
            {
                "message": {
                    "role": "assistant",
                    "content": "AEGIS Assistant response: Underwriting guidelines and standard coverage procedures apply.",
                    "tool_calls": []
                }
            }
        ]
    }
    mock_response.text = '{"mock": "response"}'

    async def mock_post(*args, **kwargs):
        return mock_response

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)
    return mock_response
