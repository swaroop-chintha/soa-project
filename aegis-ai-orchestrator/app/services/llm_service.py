import logging
import json
import httpx
from typing import List, Dict, Any, Optional
from app.config import settings

logger = logging.getLogger(__name__)

class LLMService:
    def __init__(self):
        self.api_key = settings.OPENROUTER_API_KEY
        self.model = settings.OPENROUTER_MODEL
        self.base_url = settings.OPENROUTER_BASE_URL.rstrip("/")

    @property
    def is_configured(self) -> bool:
        return bool(self.api_key and self.api_key != "YOUR_API_KEY_HERE" and not self.api_key.startswith("YOUR_"))

    async def generate_chat_completion(
        self,
        messages: List[Dict[str, str]],
        tools: Optional[List[Dict[str, Any]]] = None,
        temperature: float = 0.2,
        max_tokens: int = 450
    ) -> Dict[str, Any]:
        """Calls OpenRouter Chat Completions API with tool definitions if configured."""
        if not self.is_configured:
            return {"fallback": True, "message": "LLM API Key not yet configured. Using deterministic agent execution."}

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "HTTP-Referer": "http://localhost:8080",
            "X-Title": "Aegis Claims AI Orchestrator",
            "Content-Type": "application/json"
        }

        payload: Dict[str, Any] = {
            "model": self.model,
            "messages": messages,
            "temperature": temperature,
            "max_tokens": max_tokens
        }

        if tools:
            payload["tools"] = [{"type": "function", "function": t} for t in tools]

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                res = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers=headers,
                    json=payload
                )

                if res.status_code == 200:
                    data = res.json()
                    choice = data["choices"][0]
                    msg = choice["message"]
                    return {
                        "fallback": False,
                        "content": msg.get("content") or "",
                        "tool_calls": msg.get("tool_calls") or []
                    }
                else:
                    logger.warning(f"OpenRouter API error {res.status_code}: {res.text}")
                    return {
                        "fallback": True,
                        "error": f"OpenRouter API responded with status {res.status_code}"
                    }
        except Exception as e:
            logger.error(f"Error connecting to OpenRouter: {e}")
            return {
                "fallback": True,
                "error": str(e)
            }

llm_service = LLMService()
