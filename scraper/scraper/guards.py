"""
RAM and resource guards for safe scraping operations.
"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import Optional

import psutil

logger = logging.getLogger(__name__)


@dataclass
class RAMStatus:
    """Current RAM usage status."""
    total_mb: float
    available_mb: float
    used_mb: float
    percent_used: float
    is_critical: bool
    is_warning: bool


class RAMGuard:
    """
    Monitor RAM usage and prevent operations when memory is low.
    
    Usage:
        guard = RAMGuard(warning_threshold=70, critical_threshold=85)
        
        if not guard.can_proceed():
            logger.warning("RAM too high, skipping source")
            return
    """
    
    def __init__(
        self,
        warning_threshold: float = 70.0,
        critical_threshold: float = 85.0,
    ):
        """
        Args:
            warning_threshold: RAM % at which to log warnings (default 70%)
            critical_threshold: RAM % at which to stop operations (default 85%)
        """
        if not 0 < warning_threshold < critical_threshold <= 100:
            raise ValueError("Thresholds must satisfy: 0 < warning < critical <= 100")
            
        self.warning_threshold = warning_threshold
        self.critical_threshold = critical_threshold
        
    
    def get_status(self) -> RAMStatus:
        """Get current RAM usage status."""
        mem = psutil.virtual_memory()
        
        total_mb = mem.total / (1024 * 1024)
        available_mb = mem.available / (1024 * 1024)
        used_mb = mem.used / (1024 * 1024)
        percent_used = mem.percent
        
        return RAMStatus(
            total_mb=total_mb,
            available_mb=available_mb,
            used_mb=used_mb,
            percent_used=percent_used,
            is_critical=percent_used >= self.critical_threshold,
            is_warning=percent_used >= self.warning_threshold,
        )
    
    def can_proceed(self, log_status: bool = True) -> bool:
        """
        Check if RAM usage allows proceeding with operation.
        
        Args:
            log_status: Whether to log current status
            
        Returns:
            True if RAM is below critical threshold, False otherwise
        """
        status = self.get_status()
        
        if log_status:
            if status.is_critical:
                logger.error(
                    f"RAM CRITICAL: {status.percent_used:.1f}% used "
                    f"({status.used_mb:.0f}MB / {status.total_mb:.0f}MB). "
                    f"Available: {status.available_mb:.0f}MB. Operation blocked."
                )
            elif status.is_warning:
                logger.warning(
                    f"RAM WARNING: {status.percent_used:.1f}% used "
                    f"({status.used_mb:.0f}MB / {status.total_mb:.0f}MB). "
                    f"Available: {status.available_mb:.0f}MB."
                )
            else:
                logger.debug(
                    f"RAM OK: {status.percent_used:.1f}% used, "
                    f"{status.available_mb:.0f}MB available."
                )
        
        return not status.is_critical
    
    def wait_until_safe(
        self,
        check_interval_sec: float = 5.0,
        max_wait_sec: float = 60.0,
    ) -> bool:
        """
        Wait until RAM usage drops below critical threshold.
        
        Args:
            check_interval_sec: Seconds between checks
            max_wait_sec: Maximum time to wait
            
        Returns:
            True if RAM became safe, False if timeout reached
        """
        import time
        
        waited = 0.0
        while waited < max_wait_sec:
            if self.can_proceed(log_status=False):
                logger.info(f"RAM safe after {waited:.1f}s cooldown")
                return True
            
            logger.info(
                f"RAM still high, waiting... ({waited:.0f}s / {max_wait_sec:.0f}s)"
            )
            time.sleep(check_interval_sec)
            waited += check_interval_sec
        
        logger.error(f"RAM cooldown timeout after {max_wait_sec}s")
        return False


# Default guard instance
default_ram_guard = RAMGuard()


def check_ram(
    warning_threshold: Optional[float] = None,
    critical_threshold: Optional[float] = None,
) -> bool:
    """
    Convenience function to check RAM status.
    
    Args:
        warning_threshold: Override default warning threshold
        critical_threshold: Override default critical threshold
        
    Returns:
        True if safe to proceed, False if RAM is critical
    """
    if warning_threshold is not None or critical_threshold is not None:
        guard = RAMGuard(
            warning_threshold=warning_threshold or 70.0,
            critical_threshold=critical_threshold or 85.0,
        )
    else:
        guard = default_ram_guard
    
    return guard.can_proceed()
