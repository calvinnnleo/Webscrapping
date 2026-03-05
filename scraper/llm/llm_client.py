"""
Multi-provider LLM client with Groq, Gemini, rate limiting, quota management,
and model routing.
"""

import os
import time
import re
import logging
from pathlib import Path
from datetime import datetime, timedelta
from typing import Optional, Tuple
from dataclasses import dataclass, field
from dotenv import load_dotenv

# Load environment variables
BASE_DIR = Path(__file__).resolve().parents[2]
ENV_PATH = BASE_DIR / "backend" / ".env"
load_dotenv(dotenv_path=ENV_PATH)

# API Keys
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

# Quota config
LLM_TOKEN_LIMIT = int(os.getenv("LLM_TOKEN_LIMIT", "8000"))
LLM_CYCLE_DAYS = int(os.getenv("LLM_CYCLE_DAYS", "2"))

logger = logging.getLogger(__name__)


class RateLimitError(Exception):
    """Raised when an API returns a rate limit error."""
    def __init__(self, message: str, retry_after: int = 60):
        super().__init__(message)
        self.retry_after = retry_after


class QuotaExhaustedError(Exception):
    """Raised when token quota for the current cycle is exhausted."""
    pass


# ==================== Quota Manager ====================


class QuotaManager:
    """
    Tracks LLM token usage against a configurable budget per cycle.

    Default: 8 000 tokens every 2 days.  An article that is already
    in-flight when the limit is hit will be allowed to finish, but no
    *new* article should be started afterwards.

    Usage:
        quota = QuotaManager()          # reads DB on first call
        if quota.can_start_article():
            ...call LLM...
            quota.record_usage(prompt_tokens, completion_tokens, model, article_id)
    """

    def __init__(
        self,
        token_limit: int = LLM_TOKEN_LIMIT,
        cycle_days: int = LLM_CYCLE_DAYS,
        database_url: Optional[str] = None,
    ):
        self.token_limit = token_limit
        self.cycle_days = cycle_days
        self._database_url = database_url or os.getenv("DATABASE_URL")

        # In-memory running total for the current cycle
        self._tokens_used: int = 0
        self._cycle_start: Optional[datetime] = None
        self._initialised = False

    # ---------- public API ----------

    def can_start_article(self) -> bool:
        """Return True if a *new* article may be started."""
        self._ensure_initialised()
        self._maybe_reset_cycle()
        return self._tokens_used < self.token_limit

    def record_usage(
        self,
        prompt_tokens: int,
        completion_tokens: int,
        model_name: str,
        article_id: Optional[int] = None,
    ) -> None:
        """Record token usage and persist to DB."""
        total = prompt_tokens + completion_tokens
        self._tokens_used += total
        logger.info(
            f"[Quota] +{total} tokens (total {self._tokens_used}/{self.token_limit})"
        )
        self._persist_usage(prompt_tokens, completion_tokens, model_name, article_id)

    def get_status(self) -> dict:
        """Return current quota status."""
        self._ensure_initialised()
        self._maybe_reset_cycle()
        remaining = max(0, self.token_limit - self._tokens_used)
        reset_at = (
            (self._cycle_start + timedelta(days=self.cycle_days)).isoformat()
            if self._cycle_start
            else None
        )
        return {
            "used": self._tokens_used,
            "limit": self.token_limit,
            "remaining": remaining,
            "cycle_days": self.cycle_days,
            "cycle_start": self._cycle_start.isoformat() if self._cycle_start else None,
            "reset_at": reset_at,
        }

    # ---------- internals ----------

    def _ensure_initialised(self) -> None:
        if self._initialised:
            return
        self._initialised = True
        try:
            self._load_from_db()
        except Exception as e:
            logger.warning(f"[Quota] Could not load from DB, using in-memory: {e}")
            self._cycle_start = datetime.utcnow()

    def _maybe_reset_cycle(self) -> None:
        if self._cycle_start is None:
            self._cycle_start = datetime.utcnow()
            return
        elapsed = datetime.utcnow() - self._cycle_start
        if elapsed >= timedelta(days=self.cycle_days):
            logger.info("[Quota] Cycle reset — new period started")
            self._tokens_used = 0
            self._cycle_start = datetime.utcnow()

    def _load_from_db(self) -> None:
        """Load token usage for the current cycle from the llm_usage table."""
        if not self._database_url:
            self._cycle_start = datetime.utcnow()
            return

        from sqlalchemy import create_engine, text

        engine = create_engine(self._database_url, pool_pre_ping=True)
        cycle_start = datetime.utcnow() - timedelta(days=self.cycle_days)

        with engine.connect() as conn:
            # Ensure llm_usage table exists
            conn.execute(text("""
                CREATE TABLE IF NOT EXISTS llm_usage (
                    id SERIAL PRIMARY KEY,
                    article_id INTEGER,
                    prompt_tokens INTEGER NOT NULL DEFAULT 0,
                    completion_tokens INTEGER NOT NULL DEFAULT 0,
                    total_tokens INTEGER NOT NULL DEFAULT 0,
                    model_name VARCHAR(100),
                    created_at TIMESTAMP DEFAULT NOW()
                )
            """))
            conn.commit()

            row = conn.execute(
                text("""
                    SELECT COALESCE(SUM(total_tokens), 0)
                    FROM llm_usage
                    WHERE created_at >= :cycle_start
                """),
                {"cycle_start": cycle_start},
            ).fetchone()

        self._tokens_used = row[0] if row else 0
        self._cycle_start = cycle_start
        engine.dispose()
        logger.info(
            f"[Quota] Loaded from DB: {self._tokens_used}/{self.token_limit} tokens used this cycle"
        )

    def _persist_usage(
        self,
        prompt_tokens: int,
        completion_tokens: int,
        model_name: str,
        article_id: Optional[int],
    ) -> None:
        if not self._database_url:
            return
        try:
            from sqlalchemy import create_engine, text

            engine = create_engine(self._database_url, pool_pre_ping=True)
            with engine.connect() as conn:
                conn.execute(
                    text("""
                        INSERT INTO llm_usage
                            (article_id, prompt_tokens, completion_tokens, total_tokens, model_name, created_at)
                        VALUES
                            (:aid, :pt, :ct, :tt, :model, :ts)
                    """),
                    {
                        "aid": article_id,
                        "pt": prompt_tokens,
                        "ct": completion_tokens,
                        "tt": prompt_tokens + completion_tokens,
                        "model": model_name,
                        "ts": datetime.utcnow(),
                    },
                )
                conn.commit()
            engine.dispose()
        except Exception as e:
            logger.error(f"[Quota] Failed to persist usage: {e}")


# Singleton
_quota_manager: Optional[QuotaManager] = None


def get_quota_manager() -> QuotaManager:
    global _quota_manager
    if _quota_manager is None:
        _quota_manager = QuotaManager()
    return _quota_manager


@dataclass
class RateLimiter:
    """Simple rate limiter with token bucket."""
    
    rpm_limit: int = 30  # requests per minute
    _request_times: list = field(default_factory=list)
    
    def wait_if_needed(self):
        """Wait if we're approaching rate limit."""
        now = time.time()
        
        # Clean old requests (older than 1 minute)
        self._request_times = [t for t in self._request_times if now - t < 60]
        
        # If we're at limit, wait
        if len(self._request_times) >= self.rpm_limit:
            oldest = min(self._request_times)
            wait_time = 60 - (now - oldest) + 1
            if wait_time > 0:
                print(f"    [Rate limit] Waiting {wait_time:.1f}s...")
                time.sleep(wait_time)
        
        # Record this request
        self._request_times.append(time.time())
    
    def record_limit_hit(self, retry_after: int = 60):
        """Called when we hit a 429 - clear recent requests and pause."""
        self._request_times = []
        print(f"    [Rate limit] Hit limit, marking exhausted for {retry_after}s...")


class LLMProvider:
    """Base class for LLM providers."""
    
    def __init__(self, name: str, rpm_limit: int = 30):
        self.name = name
        self.rate_limiter = RateLimiter(rpm_limit=rpm_limit)
        self.is_exhausted = False
        self.exhausted_until: Optional[float] = None
    
    def call(self, prompt: str) -> str:
        raise NotImplementedError
    
    def is_available(self) -> bool:
        if not self.is_exhausted:
            return True
        if self.exhausted_until and time.time() > self.exhausted_until:
            self.is_exhausted = False
            self.exhausted_until = None
            return True
        return False
    
    def mark_exhausted(self, cooldown: int = 60):
        """Mark provider as rate-limited."""
        self.is_exhausted = True
        self.exhausted_until = time.time() + cooldown
        print(f"  [{self.name}] Rate limited for {cooldown}s")


class GeminiProvider(LLMProvider):
    """Google Gemini API provider."""
    
    def __init__(self):
        super().__init__("Gemini", rpm_limit=15)  # Gemini free tier limit
        if not GEMINI_API_KEY:
            raise RuntimeError("GEMINI_API_KEY not found")
        
        from google import genai
        self.client = genai.Client(api_key=GEMINI_API_KEY)
        self.model = "gemini-2.0-flash"
    
    def call(self, prompt: str) -> str:
        self.rate_limiter.wait_if_needed()
        
        try:
            response = self.client.models.generate_content(
                model=self.model,
                contents=prompt,
            )
            # Log usage if available
            if response and hasattr(response, 'usage_metadata') and response.usage_metadata:
                usage = response.usage_metadata
                print(f"    [Usage] Prompt: {usage.prompt_token_count}, Completion: {usage.candidates_token_count}, Total: {usage.total_token_count}")
            return response.text
        except Exception as e:
            error_str = str(e)
            if "429" in error_str or "RESOURCE_EXHAUSTED" in error_str:
                # Parse retry delay
                cooldown = 60
                match = re.search(r"retryDelay.*?(\d+)s", error_str)
                if match:
                    cooldown = int(match.group(1))
                self.rate_limiter.record_limit_hit(cooldown)
                self.mark_exhausted(cooldown)
                raise RateLimitError(f"Gemini rate limited", cooldown)
            raise


class GroqProvider(LLMProvider):
    """
    Groq (GroqCloud) provider with Llama models.
    Uses OpenAI-compatible API.
    
    Models:
    - llama-3.1-8b-instant: Fast, cheap (default)
    - llama-3.3-70b-versatile: Higher quality (fallback)
    """
    
    def __init__(self, model: str = "llama-3.1-8b-instant"):
        super().__init__(f"Groq/{model}", rpm_limit=30)
        if not GROQ_API_KEY:
            raise RuntimeError("GROQ_API_KEY not found")
        
        from openai import OpenAI
        self.client = OpenAI(
            api_key=GROQ_API_KEY,
            base_url="https://api.groq.com/openai/v1",
            max_retries=0  # Disable internal retries to allow fast failover
        )
        self.model = model
    
    def call(self, prompt: str) -> str:
        self.rate_limiter.wait_if_needed()
        
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "user", "content": prompt}
                ],
                temperature=0.2,  # Low temp for consistent summarization
                max_tokens=1000,   # Limit output tokens
            )
            # Log usage if available
            if hasattr(response, 'usage') and response.usage:
                u = response.usage
                print(f"    [Usage] Prompt: {u.prompt_tokens}, Completion: {u.completion_tokens}, Total: {u.total_tokens}")
                
            return response.choices[0].message.content
        except Exception as e:
            error_str = str(e)
            if "429" in error_str or "rate" in error_str.lower():
                # Try to parse Retry-After
                cooldown = 60
                match = re.search(r"retry.after.*?(\d+)", error_str.lower())
                if match:
                    cooldown = int(match.group(1))
                self.rate_limiter.record_limit_hit(cooldown)
                self.mark_exhausted(cooldown)
                raise RateLimitError(f"Groq rate limited", cooldown)
            raise



class KoboldProvider(LLMProvider):
    """
    Kobold/vLLM provider at specific endpoint.
    Uses OpenAI-compatible API.
    """
    
    def __init__(self, base_url: str = "http://pe.spil.co.id/kobold/v1"):
        super().__init__("Kobold", rpm_limit=60)
        
        from openai import OpenAI
        self.client = OpenAI(
            api_key="kobold",  # Dummy key usually sufficient
            base_url=base_url,
            max_retries=0
        )
        self.model = "model"  # Placeholder model name
    
    def call(self, prompt: str) -> str:
        self.rate_limiter.wait_if_needed()
        
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {"role": "user", "content": prompt}
                ],
                temperature=0.2,
                max_tokens=500,
            )
            # Log usage if available
            if hasattr(response, 'usage') and response.usage:
                u = response.usage
                print(f"    [Usage] Prompt: {u.prompt_tokens}, Completion: {u.completion_tokens}, Total: {u.total_tokens}")

            return response.choices[0].message.content
        except Exception as e:
            error_str = str(e)
            # Check for common rate limit errors even on internal APIs
            if "429" in error_str:
                self.rate_limiter.record_limit_hit(60)
                self.mark_exhausted(60)
                raise RateLimitError(f"Kobold rate limited", 60)
            raise


class MultiProviderLLM:
    """
    Multi-provider LLM client with automatic fallback and model routing.
    
    Provider order (configurable):
    1. Groq 8B (fast, cheap)
    2. Gemini (backup)
    3. Groq 70B (quality fallback)
    """
    
    def __init__(self, providers: list[str] = None):
        self.providers: list[LLMProvider] = []
        self.last_used_provider: Optional[str] = None
        
        # Default provider order
        provider_names = providers or ["kobold", "groq-8b", "gemini", "groq-70b"]
        
        for name in provider_names:
            try:
                if name.lower() == "groq-8b":
                    self.providers.append(GroqProvider("llama-3.1-8b-instant"))
                    print(f"  [LLM] Groq 8B initialized")
                elif name.lower() == "groq-70b":
                    self.providers.append(GroqProvider("llama-3.3-70b-versatile"))
                    print(f"  [LLM] Groq 70B initialized")
                elif name.lower() == "gemini":
                    self.providers.append(GeminiProvider())
                    print(f"  [LLM] Gemini initialized")
                elif name.lower() == "kobold":
                    self.providers.append(KoboldProvider())
                    print(f"  [LLM] Kobold initialized")
            except Exception as e:
                print(f"  [LLM] Failed to init {name}: {e}")
        
        if not self.providers:
            raise RuntimeError("No LLM providers available")
    
    def call(self, prompt: str) -> str:
        """Call LLM with automatic fallback."""
        errors = []
        
        for provider in self.providers:
            if not provider.is_available():
                continue
            
            try:
                result = provider.call(prompt)
                self.last_used_provider = provider.name
                return result
            except RateLimitError as e:
                errors.append(f"{provider.name}: rate limited")
                continue
            except Exception as e:
                errors.append(f"{provider.name}: {e}")
                continue
        
        # If we exhausted all providers (or none were available)
        if all(not p.is_available() for p in self.providers):
             print("  [LLM] All providers exhausted. Stopping as requested.")
             raise QuotaExhaustedError("All providers are rate limited.")

        raise RuntimeError(f"All providers failed: {'; '.join(errors)}")
    
    def get_last_provider(self) -> Optional[str]:
        return self.last_used_provider


# Quality gate for model routing
def passes_quality_gate(result: dict, summary: str) -> bool:
    """
    Check if LLM output passes quality requirements.
    If not, should retry with larger model.
    """
    if not summary or len(summary) < 20:
        return False
    
    # Check for refusal patterns
    refusal_patterns = [
        "i can't", "i cannot", "tidak bisa", "tidak dapat",
        "as an ai", "sebagai ai", "sorry", "maaf"
    ]
    summary_lower = summary.lower()
    if any(p in summary_lower for p in refusal_patterns):
        return False
    
    return True


# Global instance
_llm_client: Optional[MultiProviderLLM] = None


def get_llm_client() -> MultiProviderLLM:
    """Get or create global LLM client."""
    global _llm_client
    if _llm_client is None:
        _llm_client = MultiProviderLLM()
    return _llm_client


def call_llm(prompt: str) -> str:
    """Main function to call LLM with fallback."""
    client = get_llm_client()
    return client.call(prompt)


def get_last_model_used() -> Optional[str]:
    """Get name of last provider used."""
    if _llm_client:
        return _llm_client.get_last_provider()
    return None
