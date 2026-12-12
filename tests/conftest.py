import os
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

os.environ.setdefault("ALPHAVANTAGE_API_KEY", "test-key")
os.environ.setdefault("API_KEY", "")


@pytest.fixture
def ohlcv_df():
    """Synthetic OHLCV DataFrame with a DatetimeIndex, ~200 rows."""
    import numpy as np
    import pandas as pd

    rng = np.random.default_rng(42)
    n = 200
    dates = pd.bdate_range("2024-01-01", periods=n)
    close = 100 + np.cumsum(rng.normal(0.05, 1.0, n))
    open_ = close + rng.normal(0, 0.5, n)
    high = np.maximum(open_, close) + np.abs(rng.normal(0, 0.8, n))
    low = np.minimum(open_, close) - np.abs(rng.normal(0, 0.8, n))
    volume = rng.integers(1_000_000, 5_000_000, n)
    return pd.DataFrame(
        {"Open": open_, "High": high, "Low": low, "Close": close, "Volume": volume},
        index=dates,
    )


@pytest.fixture
def feature_df():
    """Synthetic feature DataFrame matching EXPECTED_FEATURE_COLUMNS."""
    import numpy as np
    import pandas as pd

    from src.features.feature_utils import EXPECTED_FEATURE_COLUMNS

    rng = np.random.default_rng(7)
    n = 150
    data = {col: rng.uniform(1, 200, n) for col in EXPECTED_FEATURE_COLUMNS}
    data["Close"] = 100 + np.cumsum(rng.normal(0, 1, n))
    return pd.DataFrame(data)
