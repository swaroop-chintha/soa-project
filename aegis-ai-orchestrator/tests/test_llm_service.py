import pytest
import httpx
from unittest.mock import MagicMock
from app.services.llm_service import LLMService

@pytest.mark.anyio
async def test_llm_service_success(monkeypatch):
    service = LLMService()
    service.api_key = "test-key"

    mock_resp = MagicMock(spec=httpx.Response)
    mock_resp.status_code = 200
    mock_resp.json.return_value = {
        "choices": [
            {
                "message": {
                    "role": "assistant",
                    "content": "Verified policy details for customer.",
                    "tool_calls": [{"id": "call_1", "function": {"name": "test_tool", "arguments": "{}"}}]
                }
            }
        ]
    }

    async def mock_post(*args, **kwargs):
        return mock_resp

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)

    result = await service.generate_chat_completion([{"role": "user", "content": "Hello"}])
    assert result["fallback"] is False
    assert result["content"] == "Verified policy details for customer."
    assert len(result["tool_calls"]) == 1
    assert result["tool_calls"][0]["function"]["name"] == "test_tool"

@pytest.mark.anyio
async def test_llm_service_malformed_response(monkeypatch):
    service = LLMService()
    service.api_key = "test-key"

    mock_resp = MagicMock(spec=httpx.Response)
    mock_resp.status_code = 200
    mock_resp.json.return_value = {"unexpected_key": "no_choices"}

    async def mock_post(*args, **kwargs):
        return mock_resp

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)

    result = await service.generate_chat_completion([{"role": "user", "content": "Hello"}])
    assert result["fallback"] is True
    assert "error" in result

@pytest.mark.anyio
async def test_llm_service_timeout(monkeypatch):
    service = LLMService()
    service.api_key = "test-key"

    async def mock_timeout(*args, **kwargs):
        raise httpx.TimeoutException("Connection timed out after 30 seconds")

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_timeout)

    result = await service.generate_chat_completion([{"role": "user", "content": "Hello"}])
    assert result["fallback"] is True
    assert "Connection timed out" in result["error"]

@pytest.mark.anyio
async def test_llm_service_http_500_error(monkeypatch):
    service = LLMService()
    service.api_key = "test-key"

    mock_resp = MagicMock(spec=httpx.Response)
    mock_resp.status_code = 500
    mock_resp.text = "Internal Server Error from upstream provider"

    async def mock_post(*args, **kwargs):
        return mock_resp

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)

    result = await service.generate_chat_completion([{"role": "user", "content": "Hello"}])
    assert result["fallback"] is True
    assert "status 500" in result["error"]

@pytest.mark.anyio
async def test_llm_service_budget_exhaustion_402(monkeypatch):
    service = LLMService()
    service.api_key = "test-key"

    mock_resp = MagicMock(spec=httpx.Response)
    mock_resp.status_code = 402
    mock_resp.text = '{"error":{"message":"This request requires more credits, or fewer max_tokens.","code":402}}'

    async def mock_post(*args, **kwargs):
        return mock_resp

    monkeypatch.setattr(httpx.AsyncClient, "post", mock_post)

    result = await service.generate_chat_completion([{"role": "user", "content": "Hello"}])
    assert result["fallback"] is True
    assert "status 402" in result["error"]

@pytest.mark.anyio
async def test_llm_service_not_configured():
    service = LLMService()
    service.api_key = ""
    assert service.is_configured is False

    result = await service.generate_chat_completion([{"role": "user", "content": "Hello"}])
    assert result["fallback"] is True
    assert "LLM API Key not yet configured" in result["message"]
