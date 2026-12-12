"""Compatibility wrapper — canonical implementation lives in src.signals.opportunity_radar."""

from src.signals.opportunity_radar import (
    compute_opportunity_score,
    compute_price_momentum,
    detect_volume_spikes,
    run_opportunity_radar,
    scan_watchlist,
)

__all__ = [
    "compute_opportunity_score",
    "compute_price_momentum",
    "detect_volume_spikes",
    "run_opportunity_radar",
    "scan_watchlist",
]
