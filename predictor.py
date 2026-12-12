"""Compatibility wrapper — canonical implementation lives in src.inference.predictor."""

from src.inference.predictor import (
    LSTMModel,
    get_model_info,
    load_model,
    predict_next_price,
    predict_sequence,
)

__all__ = [
    "LSTMModel",
    "get_model_info",
    "load_model",
    "predict_next_price",
    "predict_sequence",
]
