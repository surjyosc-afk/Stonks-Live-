"""Compatibility wrapper — canonical implementation lives in src.technicals.pattern_detection."""

from src.technicals.pattern_detection import (
    detect_breakouts,
    detect_head_and_shoulders,
    detect_trend_reversals,
    find_support_resistance,
    get_all_patterns,
)

__all__ = [
    "detect_breakouts",
    "detect_head_and_shoulders",
    "detect_trend_reversals",
    "find_support_resistance",
    "get_all_patterns",
]
