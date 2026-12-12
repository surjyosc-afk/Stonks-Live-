"""
filings.py — Corporate filings, insider trades, and bulk/block deal scraper.

Data sources (all free, no API key required):
- NSE bulk/block deals: https://www.nseindia.com
- BSE corporate announcements: https://www.bseindia.com
- NSE insider trading filings: https://www.nseindia.com

Responsibilities:
- Fetch bulk and block deals from NSE
- Fetch insider trading disclosures
- Fetch corporate announcements (results, dividends, splits)
- Parse and return structured DataFrames
"""

import io
import requests
import pandas as pd
import numpy as np
from datetime import datetime, timedelta
from typing import Optional, List, Dict
from src.utils.helpers import get_config, setup_logger

logger = setup_logger(__name__)
cfg = get_config()

# ── Common headers to bypass NSE/BSE blocks ──
NSE_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "en-US,en;q=0.9",
    "Referer": "https://www.nseindia.com/",
}

BSE_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/124.0.0.0 Safari/537.36"
    ),
    "Accept": "application/json, text/plain, */*",
    "Accept-Language": "en-IN,en-US;q=0.9,en;q=0.8",
    "Referer": "https://www.bseindia.com/markets/Announcments/",
    "Origin": "https://www.bseindia.com",
    "Sec-Fetch-Dest": "empty",
    "Sec-Fetch-Mode": "cors",
    "Sec-Fetch-Site": "same-site",
}

BSE_CATEGORIES = [
    "AGM/EGM",
    "Board Meeting",
    "Company Update",
    "Corp. Action",
    "Insider Trading / SAST",
    "New Listing",
    "Result",
    "Integrated Filing",
    "Others",
]


def _get_nse_session() -> requests.Session:
    """
    Create a requests session with NSE cookies.
    NSE requires a cookie from the homepage before API calls work.
    """
    session = requests.Session()
    session.headers.update(NSE_HEADERS)
    try:
        # Visit homepage first to get cookies
        session.get("https://www.nseindia.com", timeout=10)
    except Exception as exc:
        logger.warning("Could not initialise NSE session: %s", exc)
    return session


def _get_bse_session() -> requests.Session:
    """Create a BSE session; the API rejects requests without browser-like headers."""
    session = requests.Session()
    session.headers.update(BSE_HEADERS)
    try:
        session.get("https://www.bseindia.com/", timeout=10)
    except Exception as exc:
        logger.warning("Could not initialise BSE session: %s", exc)
    return session


# ──────────────────────────────────────────────
# Bulk & Block Deals
# ──────────────────────────────────────────────

def fetch_bulk_deals(date: Optional[str] = None) -> pd.DataFrame:
    """
    Fetch bulk deals from NSE for a given date.

    Bulk deals are trades where quantity > 0.5% of total shares.

    Args:
        date: Date string in 'YYYY-MM-DD' format. Defaults to today.

    Returns:
        DataFrame with columns:
          - 'date', 'symbol', 'name', 'client', 'buy_sell',
            'quantity', 'price'
    """
    if date is None:
        d = datetime.today()
    else:
        d = datetime.strptime(date, "%Y-%m-%d")
    return _fetch_large_deals("bulk_deals", d, d)


def fetch_block_deals(date: Optional[str] = None) -> pd.DataFrame:
    """
    Fetch block deals from NSE for a given date.

    Block deals are large trades executed in the block deal window (8:45-9:00 AM).

    Args:
        date: Date string in 'YYYY-MM-DD' format. Defaults to today.

    Returns:
        DataFrame with columns:
          - 'date', 'symbol', 'name', 'client', 'buy_sell',
            'quantity', 'price'
    """
    if date is None:
        d = datetime.today()
    else:
        d = datetime.strptime(date, "%Y-%m-%d")
    return _fetch_large_deals("block_deals", d, d)


def _fetch_large_deals(option_type: str, from_date: datetime, to_date: datetime) -> pd.DataFrame:
    """Fetch bulk/block deals from NSE's historical large-deal endpoint."""
    url = "https://www.nseindia.com/api/historicalOR/bulk-block-short-deals"
    params = {
        "optionType": option_type,
        "from": from_date.strftime("%d-%m-%Y"),
        "to": to_date.strftime("%d-%m-%Y"),
        "csv": "true",
    }
    session = _get_nse_session()

    try:
        response = session.get(url, params=params, timeout=30)
        response.raise_for_status()
        df = pd.read_csv(io.StringIO(response.content.decode("utf-8-sig")))
        if df.empty:
            return _empty_bulk_df()

        df.columns = [c.strip() for c in df.columns]
        df = df.rename(columns={
            "Date": "date",
            "Symbol": "symbol",
            "Security Name": "name",
            "Client Name": "client",
            "Buy / Sell": "buy_sell",
            "Quantity Traded": "quantity",
            "Trade Price / Wght. Avg. Price": "price",
            "Remarks": "remarks",
        })
        for col in ["quantity", "price"]:
            if col in df.columns:
                df[col] = pd.to_numeric(
                    df[col].astype(str).str.replace(",", "", regex=False),
                    errors="coerce",
                )
        if "date" in df.columns:
            df["date"] = pd.to_datetime(df["date"], format="%d-%b-%Y", errors="coerce")
            df["date"] = df["date"].dt.strftime("%Y-%m-%d")
        keep = ["date", "symbol", "name", "client", "buy_sell", "quantity", "price"]
        df = df[[c for c in keep if c in df.columns]]
        logger.info("Fetched %d %s deals.", len(df), option_type)
        return df
    except Exception as exc:
        logger.warning("%s deals fetch failed: %s", option_type, exc)
        return _empty_bulk_df()


def _empty_bulk_df() -> pd.DataFrame:
    return pd.DataFrame(
        columns=["date", "symbol", "name", "client", "buy_sell", "quantity", "price"]
    )


# ──────────────────────────────────────────────
# Insider Trading
# ──────────────────────────────────────────────

def fetch_insider_trades(
    ticker: Optional[str] = None,
    from_date: Optional[str] = None,
    to_date: Optional[str] = None,
) -> pd.DataFrame:
    """
    Fetch insider trading disclosures from NSE (SAST/PIT regulations).

    Args:
        ticker:    Optional NSE ticker to filter by (e.g. 'RELIANCE').
        from_date: Start date 'YYYY-MM-DD'. Defaults to 30 days ago.
        to_date:   End date 'YYYY-MM-DD'. Defaults to today.

    Returns:
        DataFrame with columns:
          - 'date', 'symbol', 'name', 'person', 'transaction_type',
            'quantity', 'price', 'post_holding_pct'
    """
    if from_date is None:
        from_date = (datetime.today() - timedelta(days=30)).strftime("%d-%m-%Y")
    else:
        from_date = datetime.strptime(from_date, "%Y-%m-%d").strftime("%d-%m-%Y")

    if to_date is None:
        to_date = datetime.today().strftime("%d-%m-%Y")
    else:
        to_date = datetime.strptime(to_date, "%Y-%m-%d").strftime("%d-%m-%Y")

    url = (
        "https://www.nseindia.com/api/corporates-pit?"
        f"index=equities&from_date={from_date}&to_date={to_date}"
    )

    session = _get_nse_session()

    try:
        response = session.get(url, timeout=30)
        response.raise_for_status()
        data = response.json()

        if not data or not data.get("data"):
            logger.info("No insider trades found.")
            return _empty_insider_df()

        df = pd.DataFrame(data["data"])
        if df.empty:
            return _empty_insider_df()

        df = df.rename(columns={
            "intimDt":            "filing_date",
            "date":               "reported_at",
            "symbol":             "symbol",
            "company":            "name",
            "acqName":            "person",
            "tdpTransactionType": "transaction_type",
            "secAcq":             "quantity",
            "secVal":             "trade_value",
            "afterAcqSharesPer":  "post_holding_pct",
        })
        for col in ["quantity", "trade_value", "post_holding_pct"]:
            if col in df.columns:
                df[col] = pd.to_numeric(
                    df[col].astype(str).str.replace(",", "", regex=False),
                    errors="coerce",
                )
        quantity = df.get("quantity", pd.Series(0.0, index=df.index))
        trade_value = df.get("trade_value", pd.Series(np.nan, index=df.index))
        df["price"] = trade_value / quantity.replace(0, np.nan)
        df["date"] = pd.to_datetime(df["filing_date"], format="%d-%b-%Y", errors="coerce")
        df.loc[df["date"].isna(), "date"] = pd.to_datetime(
            df.loc[df["date"].isna(), "reported_at"].astype(str).str[:11],
            format="%d-%b-%Y",
            errors="coerce",
        )
        df["date"] = df["date"].dt.strftime("%Y-%m-%d")

        if ticker:
            df = df[df["symbol"].astype(str).str.upper() == ticker.upper()]

        keep = ["date", "symbol", "name", "person",
                "transaction_type", "quantity", "price", "post_holding_pct"]
        df = df[[c for c in keep if c in df.columns]]
        logger.info("Fetched %d insider trades.", len(df))
        return df.reset_index(drop=True)

    except Exception as exc:
        logger.warning("Insider trades fetch failed: %s", exc)
        return _empty_insider_df()


def _empty_insider_df() -> pd.DataFrame:
    return pd.DataFrame(
        columns=["date", "symbol", "name", "person",
                 "transaction_type", "quantity", "price", "post_holding_pct"]
    )


# ──────────────────────────────────────────────
# Corporate Announcements (BSE)
# ──────────────────────────────────────────────

def fetch_corporate_announcements(
    ticker: Optional[str] = None,
    days: int = 7,
    categories: Optional[List[str]] = None,
) -> pd.DataFrame:
    """
    Fetch recent corporate announcements from BSE.

    Covers: quarterly results, dividends, bonus, splits, AGM, board meetings.

    Args:
        ticker: Optional company/ticker name to filter by company name.
        days:   Number of past days to fetch announcements for.
        categories: Optional subset of BSE_CATEGORIES to query.

    Returns:
        DataFrame with columns:
          - 'date', 'scrip_code', 'company', 'category', 'headline', 'news_id'
    """
    to_date = datetime.today()
    from_date = to_date - timedelta(days=days)
    url = "https://api.bseindia.com/BseIndiaAPI/api/AnnSubCategoryGetData/w"
    session = _get_bse_session()
    frames = []

    try:
        for category in (categories or BSE_CATEGORIES):
            page = 1
            category_rows = 0
            while page <= 10:
                params = {
                    "pageno": page,
                    "strCat": category,
                    "strPrevDate": from_date.strftime("%Y%m%d"),
                    "strScrip": "",
                    "strSearch": "P",
                    "strToDate": to_date.strftime("%Y%m%d"),
                    "strType": "C",
                    "subcategory": "-1",
                }
                response = session.get(url, params=params, timeout=20)
                response.raise_for_status()
                data = response.json()
                rows = data.get("Table", []) if isinstance(data, dict) else []
                if not rows:
                    break
                frames.append(pd.DataFrame(rows))
                category_rows += len(rows)
                total = 0
                if isinstance(data.get("Table1"), list) and data["Table1"]:
                    total = int(data["Table1"][0].get("ROWCNT", 0) or 0)
                if total and category_rows >= total:
                    break
                page += 1

        if not frames:
            logger.info("No announcements found.")
            return _empty_announcement_df()

        df = pd.concat(frames, ignore_index=True).drop_duplicates(subset=["NEWSID"], keep="first")
        df = df.rename(columns={
            "News_submission_dt": "date",
            "SCRIP_CD":           "scrip_code",
            "CATEGORYNAME":       "category",
            "HEADLINE":           "headline",
            "SLONGNAME":          "company",
            "NEWSID":             "news_id",
        })
        keep = ["date", "scrip_code", "company", "category", "headline", "news_id"]
        df = df[[c for c in keep if c in df.columns]]
        df["date"] = pd.to_datetime(df["date"], errors="coerce").dt.strftime("%Y-%m-%d")

        if ticker:
            mask = df["company"].astype(str).str.contains(ticker, case=False, na=False)
            mask |= df["scrip_code"].astype(str) == str(ticker)
            df = df[mask]

        logger.info("Fetched %d corporate announcements.", len(df))
        return df.reset_index(drop=True)

    except Exception as exc:
        logger.warning("Corporate announcements fetch failed: %s", exc)
        return _empty_announcement_df()


def _empty_announcement_df() -> pd.DataFrame:
    return pd.DataFrame(
        columns=["date", "scrip_code", "company", "category", "headline", "news_id"]
    )


# ──────────────────────────────────────────────
# Signal generation from filings
# ──────────────────────────────────────────────

def generate_filing_signals(ticker: str) -> List[Dict]:
    """
    Generate trading signals from corporate filings for a given ticker.

    Combines bulk deals, insider trades, and announcements into
    actionable signals with sentiment scores.

    Args:
        ticker: NSE ticker symbol (e.g. 'RELIANCE').

    Returns:
        List of signal dicts with 'type', 'description', 'score', 'date'.
    """
    signals = []

    # ── Bulk/Block deals (last 7 days) ──
    today = datetime.today()
    week_ago = today - timedelta(days=7)
    bulk = _fetch_large_deals("bulk_deals", week_ago, today)
    block = _fetch_large_deals("block_deals", week_ago, today)
    deals = pd.concat([bulk, block], ignore_index=True)

    if not deals.empty and "symbol" in deals.columns:
        ticker_deals = deals[deals["symbol"].str.upper() == ticker.upper()]
        for _, row in ticker_deals.iterrows():
            is_buy = str(row.get("buy_sell", "")).upper() in ("B", "BUY")
            signals.append({
                "type":        "bulk_block_deal",
                "description": (
                    f"{'BUY' if is_buy else 'SELL'} deal by {row.get('client', 'Unknown')} "
                    f"— {row.get('quantity', 0):,} shares @ ₹{row.get('price', 0)}"
                ),
                "score":  0.3 if is_buy else -0.3,
                "date":   str(row.get("date", "")),
            })

    # ── Insider trades ──
    insiders = fetch_insider_trades(ticker=ticker, from_date=None)
    if not insiders.empty:
        for _, row in insiders.iterrows():
            tx = str(row.get("transaction_type", "")).upper()
            is_buy = "BUY" in tx or "ACQUI" in tx
            signals.append({
                "type":        "insider_trade",
                "description": (
                    f"Insider {row.get('person', 'Unknown')} "
                    f"{'bought' if is_buy else 'sold'} "
                    f"{row.get('quantity', 0):,} shares"
                ),
                "score":  0.4 if is_buy else -0.4,
                "date":   str(row.get("date", "")),
            })

    # ── Corporate announcements (focused categories for signal generation) ──
    announcements = fetch_corporate_announcements(
        ticker=ticker,
        days=7,
        categories=[
            "Result",
            "Corp. Action",
            "Board Meeting",
            "Company Update",
            "Insider Trading / SAST",
        ],
    )
    if not announcements.empty:
        for _, row in announcements.iterrows():
            headline = str(row.get("headline", "")).lower()
            category = str(row.get("category", "")).lower()

            # Score based on announcement type
            if any(w in headline for w in ["dividend", "bonus", "buyback", "profit"]):
                score = 0.3
            elif any(w in headline for w in ["loss", "penalty", "fraud", "default"]):
                score = -0.4
            elif "result" in category or "financial" in category:
                score = 0.1  # neutral, need to check actual numbers
            else:
                score = 0.0

            signals.append({
                "type":        "corporate_announcement",
                "description": row.get("headline", ""),
                "score":       score,
                "date":        str(row.get("date", "")),
            })

    logger.info(
        "Generated %d filing signals for %s", len(signals), ticker
    )
    return signals
