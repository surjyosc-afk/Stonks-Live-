import numpy as np
import pandas as pd
import pytest
from sklearn.preprocessing import MinMaxScaler

from src.features.feature_utils import (
    EXPECTED_FEATURE_COLUMNS,
    make_sequences,
    prepare_latest_sequence,
    scale_features,
    validate_feature_columns,
)


def test_validate_feature_columns_ok(feature_df):
    assert validate_feature_columns(feature_df) is True


def test_validate_feature_columns_missing(feature_df):
    df = feature_df.drop(columns=["RSI"])
    with pytest.raises(ValueError, match="Missing feature columns"):
        validate_feature_columns(df)


def test_make_sequences_shapes():
    data = np.random.rand(50, 10)
    X, y = make_sequences(data, window_size=10)
    assert X.shape == (40, 10, 10)
    assert y.shape == (40,)


def test_prepare_latest_sequence(feature_df):
    scaler = MinMaxScaler()
    scaler.fit(feature_df[EXPECTED_FEATURE_COLUMNS].to_numpy(dtype=float))
    seq = prepare_latest_sequence(feature_df, scaler=scaler, window_size=20)
    assert seq.shape == (1, 20, len(EXPECTED_FEATURE_COLUMNS))


def test_prepare_latest_sequence_too_short(feature_df):
    scaler = MinMaxScaler()
    scaler.fit(feature_df[EXPECTED_FEATURE_COLUMNS].to_numpy(dtype=float))
    with pytest.raises(ValueError, match="window_size"):
        prepare_latest_sequence(
            feature_df.head(5), scaler=scaler, window_size=20
        )


def test_scale_features_nan_rejected(feature_df):
    scaler = MinMaxScaler()
    scaler.fit(feature_df[EXPECTED_FEATURE_COLUMNS].to_numpy(dtype=float))
    df = feature_df.copy()
    df.iloc[0, 0] = np.nan
    with pytest.raises(ValueError, match="NaN"):
        scale_features(df, scaler=scaler)
