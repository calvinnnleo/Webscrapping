"""
LLM Service for article summarization and classification.
Supports Gemini and Groq (GroqCloud) APIs with quota management.
"""

from __future__ import annotations

import os
import json
import logging
from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Optional, List
from datetime import datetime

import httpx

logger = logging.getLogger(__name__)


@dataclass
class LLMResponse:
    """Response from LLM."""
    content: str
    prompt_tokens: int
    completion_tokens: int
    total_tokens: int
    model: str


@dataclass
class SummaryResult:
    """Result of article summarization."""
    summary: str
    tags: List[str]
    tokens_used: dict
    model: str


class BaseLLMProvider(ABC):
    """Abstract base class for LLM providers."""
    
    @abstractmethod
    async def generate(self, prompt: str, max_tokens: int = 500) -> LLMResponse:
        """Generate text from prompt."""
        pass


class GeminiProvider(BaseLLMProvider):
    """Google Gemini API provider."""
    
    BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"
    
    def __init__(self, api_key: str, model: str = "gemini-1.5-flash"):
        self.api_key = api_key
        self.model = model
        self.client = httpx.AsyncClient(timeout=60.0)
    
    async def generate(self, prompt: str, max_tokens: int = 500) -> LLMResponse:
        """Generate text using Gemini API."""
        url = f"{self.BASE_URL}/{self.model}:generateContent?key={self.api_key}"
        
        payload = {
            "contents": [
                {
                    "parts": [{"text": prompt}]
                }
            ],
            "generationConfig": {
                "maxOutputTokens": max_tokens,
                "temperature": 0.3,
            }
        }
        
        try:
            response = await self.client.post(url, json=payload)
            response.raise_for_status()
            data = response.json()
            
            # Extract content
            content = data["candidates"][0]["content"]["parts"][0]["text"]
            
            # Get token usage from usageMetadata
            usage = data.get("usageMetadata", {})
            prompt_tokens = usage.get("promptTokenCount", 0)
            completion_tokens = usage.get("candidatesTokenCount", 0)
            
            return LLMResponse(
                content=content,
                prompt_tokens=prompt_tokens,
                completion_tokens=completion_tokens,
                total_tokens=prompt_tokens + completion_tokens,
                model=self.model,
            )
        except Exception as e:
            logger.error(f"Gemini API error: {e}")
            raise


class GroqProvider(BaseLLMProvider):
    """GroqCloud API provider (OpenAI-compatible endpoint with Llama models)."""
    
    BASE_URL = "https://api.groq.com/openai/v1/chat/completions"
    
    def __init__(self, api_key: str, model: str = "llama-3.1-8b-instant"):
        self.api_key = api_key
        self.model = model
        self.client = httpx.AsyncClient(timeout=60.0)
    
    async def generate(self, prompt: str, max_tokens: int = 500) -> LLMResponse:
        """Generate text using Groq API."""
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        
        payload = {
            "model": self.model,
            "messages": [
                {"role": "user", "content": prompt}
            ],
            "max_tokens": max_tokens,
            "temperature": 0.3,
        }
        
        try:
            response = await self.client.post(
                self.BASE_URL,
                headers=headers,
                json=payload,
            )
            response.raise_for_status()
            data = response.json()
            
            content = data["choices"][0]["message"]["content"]
            usage = data.get("usage", {})
            
            return LLMResponse(
                content=content,
                prompt_tokens=usage.get("prompt_tokens", 0),
                completion_tokens=usage.get("completion_tokens", 0),
                total_tokens=usage.get("total_tokens", 0),
                model=self.model,
            )
        except Exception as e:
            logger.error(f"Groq API error: {e}")
            raise


class DummyProvider(BaseLLMProvider):
    """Fallback provider when no API keys are configured."""
    
    async def generate(self, prompt: str, max_tokens: int = 500) -> LLMResponse:
        """Return a dummy response."""
        return LLMResponse(
            content='{\n  "summary": "Ringkasan otomatis (Dummy Mode - Tidak ada API Key LLM yang dikonfigurasi). Silakan tambahkan GEMINI_API_KEY atau GROQ_API_KEY di .env untuk menggunakan fitur AI.",\n  "key_points": ["Poin dummy 1", "Poin dummy 2"],\n  "tags": ["General"]\n}',
            prompt_tokens=0,
            completion_tokens=0,
            total_tokens=0,
            model="dummy-model",
        )


class LLMService:
    """
    LLM Service for article summarization and classification.
    
    Usage:
        service = LLMService()
        result = await service.summarize_article(
            title="Article Title",
            content="Article content..."
        )
    """
    
    SUMMARY_PROMPT = """Kamu adalah asisten AI yang bertugas meringkas artikel berita.

Ringkas artikel berita berikut dalam bahasa Indonesia dengan format:
1. Ringkasan singkat (maksimal 3 kalimat)
2. Poin-poin utama (maksimal 3 poin)

Judul: {title}

Konten:
{content}

---

Berikan respons dalam format JSON:
{{
    "summary": "ringkasan singkat dalam 2-3 kalimat",
    "key_points": ["poin 1", "poin 2", "poin 3"],
    "tags": ["Weather", "Industry", "Policy", "Economy"]
}}

Hanya sertakan tags yang relevan dari pilihan: Weather, Industry, Policy, Economy.
"""
    
    def __init__(
        self,
        gemini_api_key: Optional[str] = None,
        groq_api_key: Optional[str] = None,
        default_provider: str = "groq",
    ):
        """
        Initialize LLM Service.
        
        Args:
            gemini_api_key: Google Gemini API key
            groq_api_key: GroqCloud API key
            default_provider: Default provider to use ("gemini" or "groq")
        """
        self.gemini_key = gemini_api_key or os.getenv("GEMINI_API_KEY")
        self.groq_key = groq_api_key or os.getenv("GROQ_API_KEY")
        self.default_provider = default_provider
        
        self.providers = {}
        
        if self.gemini_key:
            self.providers["gemini"] = GeminiProvider(self.gemini_key)
        if self.groq_key:
            self.providers["groq"] = GroqProvider(self.groq_key)
        
        if not self.providers:
            logger.warning("No LLM API keys configured")
    
    def get_provider(self, provider_name: Optional[str] = None) -> BaseLLMProvider:
        """Get LLM provider by name."""
        name = provider_name or self.default_provider
        
        if name not in self.providers:
            available = list(self.providers.keys())
            if available:
                name = available[0]
            else:
                logger.warning("No LLM providers available, using DummyProvider")
                return DummyProvider()
        
        return self.providers[name]
    
    async def summarize_article(
        self,
        title: str,
        content: str,
        provider: Optional[str] = None,
    ) -> SummaryResult:
        """
        Summarize an article using LLM.
        
        Args:
            title: Article title
            content: Article content
            provider: LLM provider to use (gemini or groq)
        
        Returns:
            SummaryResult with summary, tags, and token usage
        """
        llm = self.get_provider(provider)
        
        # Truncate content if too long (to save tokens)
        max_content_length = 4000
        if len(content) > max_content_length:
            content = content[:max_content_length] + "..."
        
        prompt = self.SUMMARY_PROMPT.format(title=title, content=content)
        
        try:
            response = await llm.generate(prompt, max_tokens=500)
            
            # Parse JSON response
            try:
                # Try to extract JSON from response
                content_text = response.content
                # Find JSON in response
                start = content_text.find("{")
                end = content_text.rfind("}") + 1
                if start >= 0 and end > start:
                    json_str = content_text[start:end]
                    data = json.loads(json_str)
                else:
                    data = {"summary": content_text, "tags": []}
            except json.JSONDecodeError:
                data = {"summary": response.content, "tags": []}
            
            return SummaryResult(
                summary=data.get("summary", response.content),
                tags=data.get("tags", []),
                tokens_used={
                    "prompt": response.prompt_tokens,
                    "completion": response.completion_tokens,
                    "total": response.total_tokens,
                },
                model=response.model,
            )
        except Exception as e:
            logger.error(f"Error summarizing article: {e}")
            raise
    
    async def classify_article(
        self,
        title: str,
        content: str,
        provider: Optional[str] = None,
    ) -> List[str]:
        """
        Classify article into tags using LLM.
        
        Returns list of tags: Weather, Industry, Policy, Economy
        """
        result = await self.summarize_article(title, content, provider)
        return result.tags


# Singleton instance
_llm_service: Optional[LLMService] = None


def get_llm_service() -> LLMService:
    """Get or create LLM service instance."""
    global _llm_service
    if _llm_service is None:
        _llm_service = LLMService()
    return _llm_service
