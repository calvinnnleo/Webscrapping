"""
JavaScript renderer fallback using Playwright for dynamic pages.
"""
from __future__ import annotations

import asyncio
import logging
from dataclasses import dataclass
from typing import Optional

logger = logging.getLogger(__name__)


@dataclass
class RenderResult:
    """Result of JS rendering."""
    success: bool
    content: Optional[str] = None
    error: Optional[str] = None
    elapsed_ms: float = 0.0
    final_url: Optional[str] = None


class PlaywrightRenderer:
    """
    Render JavaScript-heavy pages using Playwright.
    
    Usage:
        async with PlaywrightRenderer() as renderer:
            result = await renderer.render("https://example.com")
            if result.success:
                html = result.content
    """
    
    def __init__(
        self,
        headless: bool = True,
        timeout_ms: int = 30000,
        wait_for_selector: Optional[str] = None,
        wait_for_timeout: int = 2000,
        user_agent: Optional[str] = None,
    ):
        """
        Args:
            headless: Run browser in headless mode
            timeout_ms: Page load timeout in milliseconds
            wait_for_selector: CSS selector to wait for before extracting content
            wait_for_timeout: Additional wait time after page load (ms)
            user_agent: Custom user agent string
        """
        self.headless = headless
        self.timeout_ms = timeout_ms
        self.wait_for_selector = wait_for_selector
        self.wait_for_timeout = wait_for_timeout
        self.user_agent = user_agent or (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            "(KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
        )
        
        self._playwright = None
        self._browser = None
    
    async def __aenter__(self) -> "PlaywrightRenderer":
        await self.start()
        return self
    
    async def __aexit__(self, exc_type, exc_val, exc_tb) -> None:
        await self.stop()
    
    async def start(self) -> None:
        """Start the browser."""
        try:
            from playwright.async_api import async_playwright
            
            self._playwright = await async_playwright().start()
            self._browser = await self._playwright.chromium.launch(
                headless=self.headless,
            )
            logger.info("Playwright browser started")
        except ImportError:
            raise RuntimeError(
                "Playwright not installed. Run: pip install playwright && playwright install chromium"
            )
        except Exception as e:
            logger.error(f"Failed to start Playwright: {e}")
            raise
    
    async def stop(self) -> None:
        """Stop the browser."""
        if self._browser:
            await self._browser.close()
            self._browser = None
        if self._playwright:
            await self._playwright.stop()
            self._playwright = None
        logger.info("Playwright browser stopped")
    
    async def render(
        self,
        url: str,
        wait_for_selector: Optional[str] = None,
    ) -> RenderResult:
        """
        Render a page and return the HTML content.
        
        Args:
            url: URL to render
            wait_for_selector: Override the default selector to wait for
            
        Returns:
            RenderResult with HTML content or error
        """
        import time
        start_time = time.time()
        
        if not self._browser:
            return RenderResult(
                success=False,
                error="Browser not started. Call start() first.",
            )
        
        try:
            # Create new page with custom user agent
            context = await self._browser.new_context(
                user_agent=self.user_agent,
                viewport={"width": 1920, "height": 1080},
            )
            page = await context.new_page()
            
            try:
                # Navigate to page
                response = await page.goto(
                    url,
                    timeout=self.timeout_ms,
                    wait_until="domcontentloaded",
                )
                
                if not response:
                    return RenderResult(
                        success=False,
                        error="No response received",
                        elapsed_ms=(time.time() - start_time) * 1000,
                    )
                
                # Wait for specific selector if provided
                selector = wait_for_selector or self.wait_for_selector
                if selector:
                    try:
                        await page.wait_for_selector(selector, timeout=10000)
                    except Exception:
                        logger.debug(f"Selector {selector} not found, continuing anyway")
                
                # Additional wait for dynamic content
                if self.wait_for_timeout > 0:
                    await page.wait_for_timeout(self.wait_for_timeout)
                
                # Get page content
                content = await page.content()
                final_url = page.url
                
                elapsed_ms = (time.time() - start_time) * 1000
                
                return RenderResult(
                    success=True,
                    content=content,
                    elapsed_ms=elapsed_ms,
                    final_url=final_url,
                )
                
            finally:
                await page.close()
                await context.close()
                
        except Exception as e:
            elapsed_ms = (time.time() - start_time) * 1000
            logger.error(f"Render error for {url}: {e}")
            return RenderResult(
                success=False,
                error=str(e),
                elapsed_ms=elapsed_ms,
            )


class JSRenderer:
    """
    Synchronous wrapper for JS rendering.
    Manages the async Playwright renderer.
    """
    
    def __init__(
        self,
        headless: bool = True,
        timeout_ms: int = 30000,
        wait_for_timeout: int = 2000,
    ):
        self.headless = headless
        self.timeout_ms = timeout_ms
        self.wait_for_timeout = wait_for_timeout
        self._renderer: Optional[PlaywrightRenderer] = None
        self._loop: Optional[asyncio.AbstractEventLoop] = None
    
    def _ensure_loop(self) -> asyncio.AbstractEventLoop:
        """Get or create event loop."""
        try:
            loop = asyncio.get_event_loop()
            if loop.is_closed():
                loop = asyncio.new_event_loop()
                asyncio.set_event_loop(loop)
            return loop
        except RuntimeError:
            loop = asyncio.new_event_loop()
            asyncio.set_event_loop(loop)
            return loop
    
    def start(self) -> None:
        """Start the renderer."""
        if self._renderer is not None:
            return
        
        self._loop = self._ensure_loop()
        self._renderer = PlaywrightRenderer(
            headless=self.headless,
            timeout_ms=self.timeout_ms,
            wait_for_timeout=self.wait_for_timeout,
        )
        self._loop.run_until_complete(self._renderer.start())
    
    def stop(self) -> None:
        """Stop the renderer."""
        if self._renderer and self._loop:
            self._loop.run_until_complete(self._renderer.stop())
            self._renderer = None
    
    def render(
        self,
        url: str,
        wait_for_selector: Optional[str] = None,
    ) -> RenderResult:
        """
        Render a page and return HTML content.
        
        Args:
            url: URL to render
            wait_for_selector: CSS selector to wait for
            
        Returns:
            RenderResult with content or error
        """
        if not self._renderer:
            self.start()
        
        if not self._loop or not self._renderer:
            return RenderResult(success=False, error="Renderer not initialized")
        
        return self._loop.run_until_complete(
            self._renderer.render(url, wait_for_selector)
        )
    
    def __enter__(self) -> "JSRenderer":
        self.start()
        return self
    
    def __exit__(self, exc_type, exc_val, exc_tb) -> None:
        self.stop()


def render_with_js(
    url: str,
    timeout_ms: int = 30000,
    wait_for_selector: Optional[str] = None,
) -> RenderResult:
    """
    Convenience function to render a single page with JS.
    
    Args:
        url: URL to render
        timeout_ms: Page load timeout
        wait_for_selector: CSS selector to wait for
        
    Returns:
        RenderResult with HTML content or error
    """
    with JSRenderer(timeout_ms=timeout_ms) as renderer:
        return renderer.render(url, wait_for_selector)


def check_playwright_available() -> bool:
    """Check if Playwright is installed and available."""
    try:
        from playwright.async_api import async_playwright
        return True
    except ImportError:
        return False
