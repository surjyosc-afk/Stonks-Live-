"""Compatibility wrapper — canonical implementation lives in src.nlp.finbert_sentiment."""

from src.nlp.finbert_sentiment import (
    LABEL_MAP,
    SCORE_MAP,
    analyse_news_dataframe,
    load_finbert,
    load_sentiment_output,
    predict_sentiment,
    sentiment_to_signal,
)

__all__ = [
    "LABEL_MAP",
    "SCORE_MAP",
    "analyse_news_dataframe",
    "load_finbert",
    "load_sentiment_output",
    "predict_sentiment",
    "sentiment_to_signal",
]
