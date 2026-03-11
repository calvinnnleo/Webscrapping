"""
LLM Provider abstraction - supports Gemini and Grok (xAI) APIs.

Design:
- Uses httpx for async-capable HTTP (but sync interface for pipeline simplicity)
- Automatic retry with exponential backoff
- Rate limiting to stay within free/paid tier limits
- JSON output mode for structured responses
"""

from __future__ import annotations

import json
import logging
import os
import re
import time
from abc import ABC, abstractmethod
from typing import Any, Dict, Optional

import httpx
from tenacity import (
    retry,
    stop_after_attempt,
    wait_exponential,
    retry_if_exception_type,
)

logger = logging.getLogger(__name__)


class LLMError(Exception):
    """Base exception for LLM errors."""
    pass


class LLMRateLimitError(LLMError):
    """Rate limit exceeded."""
    pass


class LLMProvider(ABC):
    """Abstract base class for LLM providers."""

    def __init__(
        self,
        api_key: str,
        model: str,
        max_tokens: int = 1500,
        temperature: float = 0.3,
        requests_per_minute: int = 15,
    ):
        self.api_key = api_key
        self.model = model
        self.max_tokens = max_tokens
        self.temperature = temperature
        self.requests_per_minute = requests_per_minute

        # Rate limiting
        self._request_times: list[float] = []
        self._min_interval = 60.0 / requests_per_minute

    def _rate_limit_wait(self) -> None:
        """Simple rate limiter - waits if needed."""
        now = time.time()
        # Clean old entries
        self._request_times = [t for t in self._request_times if now - t < 60]

        if len(self._request_times) >= self.requests_per_minute:
            wait_time = 60 - (now - self._request_times[0]) + 0.5
            if wait_time > 0:
                logger.info(f"Rate limit: waiting {wait_time:.1f}s")
                time.sleep(wait_time)

        # Minimum interval between requests
        if self._request_times:
            elapsed = now - self._request_times[-1]
            if elapsed < self._min_interval:
                time.sleep(self._min_interval - elapsed)

        self._request_times.append(time.time())

    @abstractmethod
    def generate(self, prompt: str, system_prompt: Optional[str] = None) -> str:
        """Generate text from prompt. Returns raw text response."""
        pass

    def generate_json(self, prompt: str, system_prompt: Optional[str] = None) -> Dict[str, Any]:
        """Generate structured JSON response from prompt."""
        raw = self.generate(prompt, system_prompt)
        return self._parse_json_response(raw)

    def _parse_json_response(self, raw: str) -> Dict[str, Any]:
        """Parse JSON from LLM response, handling markdown code blocks."""
        text = raw.strip()

        # Try to extract JSON from markdown code blocks
        json_match = re.search(r'```(?:json)?\s*\n?(.*?)\n?\s*```', text, re.DOTALL)
        if json_match:
            text = json_match.group(1).strip()

        # Try direct parse
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            pass

        # Try to find JSON object in text
        brace_start = text.find('{')
        brace_end = text.rfind('}')
        if brace_start != -1 and brace_end != -1:
            try:
                return json.loads(text[brace_start:brace_end + 1])
            except json.JSONDecodeError:
                pass

        logger.error(f"Failed to parse JSON from LLM response: {text[:200]}...")
        raise LLMError("Could not parse JSON from LLM response")

    @property
    def provider_name(self) -> str:
        return self.__class__.__name__

    @property
    def model_name(self) -> str:
        return f"{self.provider_name}:{self.model}"


class GeminiProvider(LLMProvider):
    """Google Gemini API provider."""

    BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"

    def __init__(
        self,
        api_key: Optional[str] = None,
        model: str = "gemini-2.0-flash",
        max_tokens: int = 1500,
        temperature: float = 0.3,
        requests_per_minute: int = 10,  # Free tier safe: 10 RPM
    ):
        api_key = api_key or os.getenv("GEMINI_API_KEY", "")
        if not api_key:
            raise LLMError("GEMINI_API_KEY not set")
        super().__init__(api_key, model, max_tokens, temperature, requests_per_minute)
        self.client = httpx.Client(timeout=60.0)
        # Track token usage from the last API call (same as GroqProvider)
        self.last_usage: Dict[str, int] = {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0}

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=2, min=4, max=60),
        retry=retry_if_exception_type((LLMRateLimitError, httpx.TimeoutException)),
    )
    def generate(self, prompt: str, system_prompt: Optional[str] = None) -> str:
        """Generate text using Gemini API."""
        self._rate_limit_wait()

        url = f"{self.BASE_URL}/{self.model}:generateContent?key={self.api_key}"

        contents = []
        if system_prompt:
            contents.append({"role": "user", "parts": [{"text": system_prompt}]})
            contents.append({"role": "model", "parts": [{"text": "Understood. I will follow these instructions."}]})
        contents.append({"role": "user", "parts": [{"text": prompt}]})

        payload = {
            "contents": contents,
            "generationConfig": {
                "temperature": self.temperature,
                "maxOutputTokens": self.max_tokens,
                "responseMimeType": "application/json",
            },
        }

        try:
            resp = self.client.post(url, json=payload)

            if resp.status_code == 429:
                logger.warning("Gemini rate limit hit, will retry")
                raise LLMRateLimitError("Rate limit exceeded")
            if resp.status_code != 200:
                raise LLMError(f"Gemini API error {resp.status_code}: {resp.text[:300]}")

            data = resp.json()
            candidates = data.get("candidates", [])
            if not candidates:
                raise LLMError(f"No candidates in Gemini response: {data}")

            text = candidates[0]["content"]["parts"][0]["text"]

            # Capture token usage from Gemini response
            usage_meta = data.get("usageMetadata", {})
            self.last_usage = {
                "prompt_tokens": usage_meta.get("promptTokenCount", 0),
                "completion_tokens": usage_meta.get("candidatesTokenCount", 0),
                "total_tokens": usage_meta.get("totalTokenCount", 0),
            }

            return text

        except httpx.TimeoutException:
            logger.warning("Gemini request timed out, will retry")
            raise

    def __del__(self):
        if hasattr(self, 'client'):
            self.client.close()


class GroqProvider(LLMProvider):
    """GroqCloud API provider (OpenAI-compatible endpoint with Llama models)."""

    BASE_URL = "https://api.groq.com/openai/v1/chat/completions"

    def __init__(
        self,
        api_key: Optional[str] = None,
        model: str = "openai/gpt-oss-20b",
        max_tokens: int = 1500,
        temperature: float = 0.3,
        requests_per_minute: int = 15, # Lowered from 30 for stability
    ):
        api_key = api_key or os.getenv("GROQ_API_KEY", "")
        if not api_key:
            raise LLMError("GROQ_API_KEY not set")
        super().__init__(api_key, model, max_tokens, temperature, requests_per_minute)
        self.client = httpx.Client(timeout=60.0)
        # Track token usage from the last API call
        self.last_usage: Dict[str, int] = {"prompt_tokens": 0, "completion_tokens": 0, "total_tokens": 0}

    @retry(
        stop=stop_after_attempt(3),
        wait=wait_exponential(multiplier=2, min=4, max=60),
        retry=retry_if_exception_type((LLMRateLimitError, httpx.TimeoutException)),
    )
    def generate(self, prompt: str, system_prompt: Optional[str] = None) -> str:
        """Generate text using Groq API (OpenAI-compatible)."""
        self._rate_limit_wait()

        messages = []
        if system_prompt:
            messages.append({"role": "system", "content": system_prompt})
        messages.append({"role": "user", "content": prompt})

        payload = {
            "model": self.model,
            "messages": messages,
            "max_tokens": self.max_tokens,
            "temperature": self.temperature,
            "response_format": {"type": "json_object"},
        }

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

        try:
            resp = self.client.post(self.BASE_URL, json=payload, headers=headers)

            if resp.status_code == 429:
                logger.warning("Groq rate limit hit, will retry")
                raise LLMRateLimitError("Rate limit exceeded")
            if resp.status_code != 200:
                raise LLMError(f"Groq API error {resp.status_code}: {resp.text[:300]}")

            data = resp.json()
            # Capture token usage from API response
            usage = data.get("usage", {})
            self.last_usage = {
                "prompt_tokens": usage.get("prompt_tokens", 0),
                "completion_tokens": usage.get("completion_tokens", 0),
                "total_tokens": usage.get("total_tokens", 0),
            }
            return data["choices"][0]["message"]["content"]

        except httpx.TimeoutException:
            logger.warning("Groq request timed out, will retry")
            raise

    def __del__(self):
        if hasattr(self, 'client'):
            self.client.close()


# ==================== Factory ====================

PROVIDERS = {
    "gemini": GeminiProvider,
    "groq": GroqProvider,
}


def get_provider(
    provider_name: str = "groq",
    api_key: Optional[str] = None,
    model: Optional[str] = None,
    **kwargs,
) -> LLMProvider:
    """
    Factory function to create an LLM provider.

    Args:
        provider_name: "gemini" or "groq"
        api_key: API key (or reads from env)
        model: Model name override
        **kwargs: Additional provider-specific args

    Returns:
        LLMProvider instance
    """
    provider_cls = PROVIDERS.get(provider_name.lower())
    if not provider_cls:
        raise ValueError(f"Unknown provider: {provider_name}. Choose from: {list(PROVIDERS.keys())}")

    init_kwargs = {**kwargs}
    if api_key:
        init_kwargs["api_key"] = api_key
    if model:
        init_kwargs["model"] = model

    return provider_cls(**init_kwargs)
