from pathlib import Path

import numpy as np
import pytest
import torch

from src.features.feature_utils import (
    EXPECTED_FEATURE_COLUMNS,
    prepare_latest_sequence,
    load_scaler,
)
from src.inference.predictor import LSTMModel, get_model_info, predict_next_price
from src.utils.helpers import get_config, resolve_path


def test_model_forward_shape():
    cfg = get_config()["model"]
    model = LSTMModel(
        input_size=cfg["input_size"],
        hidden_size=cfg["hidden_size"],
        num_layers=cfg["num_layers"],
        output_size=cfg["output_size"],
        dropout=cfg["dropout"],
    )
    x = torch.randn(2, 10, cfg["input_size"])
    out = model(x)
    assert out.shape == (2, cfg["output_size"])


def test_get_model_info():
    info = get_model_info()
    assert info["framework"] == "PyTorch"
    assert info["input_size"] > 0


@pytest.mark.skipif(
    not resolve_path(get_config()["model"]["scaler_path"]).exists()
    or not resolve_path(get_config()["model"]["lstm_path"]).exists(),
    reason="Trained model/scaler artefacts not present; run the notebook first.",
)
def test_predict_next_price_on_processed_data():
    processed = resolve_path("data/processed/processed_stock_data.csv")
    if not processed.exists():
        pytest.skip("processed_stock_data.csv not present")
    import pandas as pd

    df = pd.read_csv(processed)
    df = df.dropna()
    result = predict_next_price(df)
    assert result["predicted_price"] > 0
    assert 0 <= result["scaled_output"] <= 1
    assert result["window_size"] == get_config()["data"]["window_size"]
