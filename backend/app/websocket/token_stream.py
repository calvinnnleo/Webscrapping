"""
WebSocket manager for real-time token streaming.
"""

from __future__ import annotations

import json
import asyncio
import logging
from typing import List, Dict, Any
from dataclasses import dataclass

from fastapi import WebSocket, WebSocketDisconnect

logger = logging.getLogger(__name__)


class TokenStreamManager:
    """
    Manage WebSocket connections for token usage streaming.
    
    Usage in FastAPI:
        manager = TokenStreamManager()
        
        @app.websocket("/ws/tokens")
        async def websocket_tokens(websocket: WebSocket):
            await manager.connect(websocket)
            try:
                while True:
                    await websocket.receive_text()
            except WebSocketDisconnect:
                manager.disconnect(websocket)
    """
    
    def __init__(self):
        self.active_connections: List[WebSocket] = []
        self._lock = asyncio.Lock()
    
    async def connect(self, websocket: WebSocket) -> None:
        """Accept and register a new WebSocket connection."""
        await websocket.accept()
        async with self._lock:
            self.active_connections.append(websocket)
        logger.info(f"WebSocket connected. Total: {len(self.active_connections)}")
    
    def disconnect(self, websocket: WebSocket) -> None:
        """Remove a WebSocket connection."""
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        logger.info(f"WebSocket disconnected. Total: {len(self.active_connections)}")
    
    async def broadcast(self, data: Dict[str, Any]) -> None:
        """Broadcast data to all connected clients."""
        if not self.active_connections:
            return
        
        message = json.dumps(data)
        disconnected = []
        
        for connection in self.active_connections:
            try:
                await connection.send_text(message)
            except Exception as e:
                logger.warning(f"Failed to send to WebSocket: {e}")
                disconnected.append(connection)
        
        # Clean up disconnected clients
        for conn in disconnected:
            self.disconnect(conn)
    
    async def send_personal(self, websocket: WebSocket, data: Dict[str, Any]) -> None:
        """Send data to a specific client."""
        try:
            await websocket.send_text(json.dumps(data))
        except Exception as e:
            logger.warning(f"Failed to send personal message: {e}")
    
    def get_connection_count(self) -> int:
        """Get number of active connections."""
        return len(self.active_connections)
    
    async def broadcast_token_usage(
        self,
        article_id: int,
        prompt_tokens: int,
        completion_tokens: int,
        model: str,
        totals: Dict[str, Any],
    ) -> None:
        """Broadcast token usage update."""
        data = {
            "type": "token_usage",
            "article_id": article_id,
            "prompt_tokens": prompt_tokens,
            "completion_tokens": completion_tokens,
            "total_tokens": prompt_tokens + completion_tokens,
            "model": model,
            "totals": totals,
        }
        await self.broadcast(data)
    
    async def broadcast_scrape_progress(
        self,
        run_id: str,
        source_id: str,
        stage: str,
        progress: float,
        message: str,
    ) -> None:
        """Broadcast scraping progress update."""
        data = {
            "type": "scrape_progress",
            "run_id": run_id,
            "source_id": source_id,
            "stage": stage,
            "progress": progress,
            "message": message,
        }
        await self.broadcast(data)
    
    async def broadcast_summary_progress(
        self,
        article_id: int,
        status: str,
        message: str,
    ) -> None:
        """Broadcast summarization progress."""
        data = {
            "type": "summary_progress",
            "article_id": article_id,
            "status": status,
            "message": message,
        }
        await self.broadcast(data)


# Singleton instance
_token_stream_manager: TokenStreamManager | None = None


def get_token_stream_manager() -> TokenStreamManager:
    """Get or create token stream manager instance."""
    global _token_stream_manager
    if _token_stream_manager is None:
        _token_stream_manager = TokenStreamManager()
    return _token_stream_manager
