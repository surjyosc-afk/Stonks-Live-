import numpy as np
import pandas as pd
import pytest

from src.ingestion.data_loader import get_mock_data, _filter_by_period
from src.utils.helpers import validate_ohlcv_columns


def test_get_mock_data_shape_and_columns():
    df = get_mock_data("TEST", n_rows=100)
    assert len(df) == 100
    assert validate_ohlcv_columns(df.columns)
    assert df.index.is_monotonic_increasing
    assert (df["Close"] > 0).all()


def test_get_mock_data_deterministic():
    a = get_mock_data("AAA", n_rows=50)
    b = get_mock_data("AAA", n_rows=50)
    pd.testing.assert_frame_equal(a, b)


def test_filter_by_period():
    df = get_mock_data("TEST", n_rows=300)
    out = _filter_by_period(df, "6mo")
    assert len(out) <= 300
    assert len(out) > 0
