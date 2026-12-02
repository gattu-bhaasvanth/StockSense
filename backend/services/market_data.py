import csv
import logging
import math
from pathlib import Path
from typing import Any, Dict, List

import yfinance as yf
from fastapi import HTTPException

from schemas.stock import sanitize_ticker
from services.cache import market_cache

logger = logging.getLogger("stocksense.market")

TICKER_ALIASES: Dict[str, List[str]] = {
    "TATAMOTORS.NS": ["TATAMOTORS.NS", "TATAMOTRDVR.NS", "TATAMOTORS.BO", "TMCV.NS", "TMPV.NS", "TMCV.BO"],
    "M&M.NS": ["M&M.NS", "MM.NS", "M&M.BO"],
    "BAJAJ-AUTO.NS": ["BAJAJ-AUTO.NS", "BAJAJAUTO.NS", "BAJAJ-AUTO.BO"],
    "ONGC.NS": ["ONGC.NS", "ONGC.BO"],
}

FALLBACK_STOCKS: Dict[str, str] = {
    "HDFC.NS": "HDFC Limited",
    "HDFCBANK.NS": "HDFC Bank Limited",
    "HDFCAMC.NS": "HDFC Asset Management Company",
    "HDFCLIFE.NS": "HDFC Life Insurance Company",
    "HDFCERGO.NS": "HDFC ERGO General Insurance",
    "BAJFINANCE.NS": "Bajaj Finance Limited",
    "BAJAJFINSV.NS": "Bajaj Finserv Limited",
    "BAJAJ-AUTO.NS": "Bajaj Auto Limited",
    "BAJAJELEC.NS": "Bajaj Electricals Limited",
    "BAJAJHLDNG.NS": "Bajaj Holdings & Investment",
    "TCS.NS": "Tata Consultancy Services Limited",
    "TATAMOTORS.NS": "Tata Motors Limited",
    "TATASTEEL.NS": "Tata Steel Limited",
    "TATAPOWER.NS": "Tata Power Company Limited",
    "TATACOMM.NS": "Tata Communications Limited",
    "TATACHEM.NS": "Tata Chemicals Limited",
    "TATAELXSI.NS": "Tata Elxsi Limited",
    "TATAMETALI.NS": "Tata Metaliks Limited",
    "TATACONSUM.NS": "Tata Consumer Products",
    "TATAINVEST.NS": "Tata Investment Corporation",
    "ADANIENT.NS": "Adani Enterprises Limited",
    "ADANIPORTS.NS": "Adani Ports and SEZ Limited",
    "ADANIPOWER.NS": "Adani Power Limited",
    "ADANIGREEN.NS": "Adani Green Energy Limited",
    "ADANITRANS.NS": "Adani Transmission Limited",
    "ADANIWILMAR.NS": "Adani Wilmar Limited",
    "ADANIGAS.NS": "Adani Total Gas Limited",
    "M&M.NS": "Mahindra & Mahindra Limited",
    "MAHINDCIE.NS": "Mahindra CIE Automotive",
    "MAHLIFE.NS": "Mahindra Lifespace Developers",
    "MHRIL.NS": "Mahindra Holidays & Resorts",
    "MAHSEAMLES.NS": "Maharashtra Seamless Limited",
    "SBIN.NS": "State Bank of India",
    "SBICARD.NS": "SBI Cards and Payment Services",
    "SBILIFE.NS": "SBI Life Insurance Company",
    "ICICIBANK.NS": "ICICI Bank Limited",
    "ICICIGI.NS": "ICICI Lombard General Insurance",
    "ICICIPRULI.NS": "ICICI Prudential Life Insurance",
    "KOTAKBANK.NS": "Kotak Mahindra Bank Limited",
    "KOTAKLIFE.NS": "Kotak Life Insurance",
    "AXISBANK.NS": "Axis Bank Limited",
    "AXISCADES.NS": "Axiscades Technologies",
    "INFY.NS": "Infosys Limited",
    "INFYBSE.NS": "Infosys Limited (BSE)",
    "WIPRO.NS": "Wipro Limited",
    "WIPROINFRA.NS": "Wipro Infrastructure Engineering",
    "LT.NS": "Larsen & Toubro Limited",
    "LTIM.NS": "LTIMindtree Limited",
    "LTTS.NS": "L&T Technology Services",
    "LANDT.NS": "L&T Finance Holdings",
    "LTFH.NS": "L&T Finance Holdings Limited",
    "GODREJCP.NS": "Godrej Consumer Products",
    "GODREJPROP.NS": "Godrej Properties Limited",
    "GODREJIND.NS": "Godrej Industries Limited",
    "GODREJAGROVET.NS": "Godrej Agrovet Limited",
    "SUNPHARMA.NS": "Sun Pharmaceutical Industries",
    "SUNPHARMAADV.NS": "Sun Pharma Advanced Research",
    "RELIANCE.NS": "Reliance Industries Limited",
    "RELIANCEJIO.NS": "Reliance Jio",
    "POWERGRID.NS": "Power Grid Corporation of India",
    "POWERINDIA.NS": "Hitachi Energy India",
    "NTPC.NS": "NTPC Limited",
    "NHPC.NS": "NHPC Limited",
    "SJVN.NS": "SJVN Limited",
    "CESC.NS": "CESC Limited",
    "TORNTPOWER.NS": "Torrent Power Limited",
    "PNB.NS": "Punjab National Bank",
    "BANKBARODA.NS": "Bank of Baroda",
    "CANBK.NS": "Canara Bank",
    "UNIONBANK.NS": "Union Bank of India",
    "INDIANB.NS": "Indian Bank",
    "IOB.NS": "Indian Overseas Bank",
    "CENTRALBK.NS": "Central Bank of India",
    "UCOBANK.NS": "UCO Bank",
    "MAHABANK.NS": "Bank of Maharashtra",
    "HCLTECH.NS": "HCL Technologies Limited",
    "TECHM.NS": "Tech Mahindra Limited",
    "MPHASIS.NS": "Mphasis Limited",
    "PERSISTENT.NS": "Persistent Systems Limited",
    "COFORGE.NS": "Coforge Limited",
    "OFSS.NS": "Oracle Financial Services Software",
    "KPITTECH.NS": "KPIT Technologies Limited",
    "HEXAWARE.NS": "Hexaware Technologies Limited",
    "MINDTREE.NS": "Mindtree Limited",
    "DRREDDY.NS": "Dr Reddy's Laboratories",
    "CIPLA.NS": "Cipla Limited",
    "DIVISLAB.NS": "Divi's Laboratories",
    "APOLLOHOSP.NS": "Apollo Hospitals Enterprise",
    "MAXHEALTH.NS": "Max Healthcare Institute",
    "FORTIS.NS": "Fortis Healthcare Limited",
    "ALKEM.NS": "Alkem Laboratories Limited",
    "TORNTPHARM.NS": "Torrent Pharmaceuticals",
    "GLENMARK.NS": "Glenmark Pharmaceuticals",
    "LUPIN.NS": "Lupin Limited",
    "AUROPHARMA.NS": "Aurobindo Pharma Limited",
    "IPCALAB.NS": "IPCA Laboratories Limited",
    "BIOCON.NS": "Biocon Limited",
    "MARUTI.NS": "Maruti Suzuki India Limited",
    "HEROMOTOCO.NS": "Hero MotoCorp Limited",
    "EICHERMOT.NS": "Eicher Motors Limited",
    "ASHOKLEY.NS": "Ashok Leyland Limited",
    "MOTHERSON.NS": "Samvardhana Motherson International",
    "BOSCHLTD.NS": "Bosch Limited",
    "BHARATFORG.NS": "Bharat Forge Limited",
    "APOLLOTYRE.NS": "Apollo Tyres Limited",
    "MRF.NS": "MRF Limited",
    "CEATLTD.NS": "CEAT Limited",
    "HINDUNILVR.NS": "Hindustan Unilever Limited",
    "ITC.NS": "ITC Limited",
    "NESTLEIND.NS": "Nestle India Limited",
    "DABUR.NS": "Dabur India Limited",
    "MARICO.NS": "Marico Limited",
    "COLPAL.NS": "Colgate-Palmolive India",
    "BRITANNIA.NS": "Britannia Industries Limited",
    "EMAMILTD.NS": "Emami Limited",
    "VBL.NS": "Varun Beverages Limited",
    "UBL.NS": "United Breweries Limited",
    "MCDOWELL-N.NS": "United Spirits Limited",
    "ULTRACEMCO.NS": "UltraTech Cement Limited",
    "AMBUJACEM.NS": "Ambuja Cements Limited",
    "ACC.NS": "ACC Limited",
    "SHREECEM.NS": "Shree Cement Limited",
    "RAMCOCEM.NS": "Ramco Cements Limited",
    "JKCEMENT.NS": "JK Cement Limited",
    "DALMIACEM.NS": "Dalmia Bharat Limited",
    "JSWSTEEL.NS": "JSW Steel Limited",
    "HINDALCO.NS": "Hindalco Industries Limited",
    "VEDL.NS": "Vedanta Limited",
    "COALINDIA.NS": "Coal India Limited",
    "NMDC.NS": "NMDC Limited",
    "SAIL.NS": "Steel Authority of India",
    "NATIONALUM.NS": "National Aluminium Company",
    "ASIANPAINT.NS": "Asian Paints Limited",
    "TITAN.NS": "Titan Company Limited",
    "GRASIM.NS": "Grasim Industries Limited",
    "INDUSINDBK.NS": "IndusInd Bank Limited",
    "IDFCFIRSTB.NS": "IDFC First Bank Limited",
    "FEDERALBNK.NS": "Federal Bank Limited",
    "RBLBANK.NS": "RBL Bank Limited",
    "AUBANK.NS": "AU Small Finance Bank",
    "ZOMATO.NS": "Zomato Limited",
    "PAYTM.NS": "One97 Communications (Paytm)",
    "NYKAA.NS": "FSN E-Commerce (Nykaa)",
    "IRFC.NS": "Indian Railway Finance Corporation",
    "IRCTC.NS": "Indian Railway Catering & Tourism",
    "HAL.NS": "Hindustan Aeronautics Limited",
    "BEL.NS": "Bharat Electronics Limited",
    "PIDILITIND.NS": "Pidilite Industries Limited",
    "MUTHOOTFIN.NS": "Muthoot Finance Limited",
    "CHOLAFIN.NS": "Cholamandalam Investment",
    "SHRIRAMFIN.NS": "Shriram Finance Limited",
    "INDIGOPNTS.NS": "Indigo Paints Limited",
    "BERGEPAINT.NS": "Berger Paints India Limited",
    "KANSAINER.NS": "Kansai Nerolac Paints",
    "OBEROIRLTY.NS": "Oberoi Realty Limited",
    "DLF.NS": "DLF Limited",
    "PHOENIXLTD.NS": "Phoenix Mills Limited",
    "INDIGO.NS": "InterGlobe Aviation (IndiGo)",
    "SPICEJET.NS": "SpiceJet Limited",
    "IRCON.NS": "IRCON International Limited",
    "RVNL.NS": "Rail Vikas Nigam Limited",
    "SUZLON.NS": "Suzlon Energy Limited",
    "IDEA.NS": "Vodafone Idea Limited",
    "MTNL.NS": "Mahanagar Telephone Nigam",
    "ONGC.NS": "Oil and Natural Gas Corporation",
    "HINDPETRO.NS": "Hindustan Petroleum Corporation",
    "BPCL.NS": "Bharat Petroleum Corporation",
    "IOC.NS": "Indian Oil Corporation Limited",
    "NAUKRI.NS": "Info Edge (India) Limited",
    "POLICYBZR.NS": "PB Fintech (PolicyBazaar)",
    "DELHIVERY.NS": "Delhivery Limited",
    "CARTRADE.NS": "CarTrade Tech Limited",
    "EASEMYTRIP.NS": "Easy Trip Planners",
    "AAPL.NS": "Apple Inc (NSE)",
    "GOOGL.NS": "Alphabet Inc (NSE)",
    "MSFT.NS": "Microsoft Corporation (NSE)",
    "AMZN.NS": "Amazon.com Inc (NSE)",
    "TSLA.NS": "Tesla Inc (NSE)",
    "TONBO.NS": "Tonbo Imaging India Limited",
}


def load_nse_stocks() -> Dict[str, str]:
    stocks: Dict[str, str] = {}
    csv_path = Path(__file__).resolve().parent.parent / "EQUITY_L.csv"
    try:
        with open(csv_path, "r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                symbol = row.get("SYMBOL", "").strip()
                name = row.get("NAME OF COMPANY", "").strip()
                if symbol and name:
                    stocks[f"{symbol}.NS"] = name
        for k, v in FALLBACK_STOCKS.items():
            if k not in stocks:
                stocks[k] = v
        print(f"Loaded {len(stocks)} NSE stocks from CSV")
        return stocks
    except FileNotFoundError:
        logger.warning("EQUITY_L.csv not found; falling back to built-in NSE stocks map")
        return dict(FALLBACK_STOCKS)


NSE_STOCKS: Dict[str, str] = load_nse_stocks()


def get_stock_data(ticker: str) -> Dict[str, Any]:
    t_clean = sanitize_ticker(ticker)
    cached = market_cache.get(t_clean)
    if cached is not None:
        return cached

    try:
        candidates = [t_clean]

        alias_list = TICKER_ALIASES.get(t_clean)
        if not alias_list and not t_clean.endswith(".NS") and not t_clean.endswith(".BO"):
            alias_list = TICKER_ALIASES.get(f"{t_clean}.NS")

        if alias_list:
            for alt in alias_list:
                if alt not in candidates:
                    candidates.append(alt)
        else:
            if t_clean.endswith(".NS"):
                candidates.append(t_clean[:-3] + ".BO")
            elif t_clean.endswith(".BO"):
                candidates.append(t_clean[:-3] + ".NS")
            base_sym = t_clean.replace(".NS", "").replace(".BO", "").replace(".BSE", "")
            if base_sym and base_sym not in candidates:
                candidates.append(base_sym)

        working_ticker = None
        hist = None

        for sym in candidates:
            try:
                tk = yf.Ticker(sym)
                h = tk.history(period="15d", interval="1d")
                if not h.empty:
                    h_clean = h.dropna(subset=["Close"])
                    if not h_clean.empty:
                        working_ticker = sym
                        hist = h_clean
                        break
            except Exception as exc:
                logger.debug("Candidate ticker lookup failed for %s: %s", sym, exc)
                continue

        if working_ticker is None or hist is None or hist.empty:
            raise HTTPException(
                status_code=404,
                detail=f"Ticker '{t_clean}' not found or no price data available.",
            )

        closes = hist["Close"]
        current_price = round(float(closes.iloc[-1]), 2)
        price_change_pct = None
        if len(closes) >= 2:
            prev_close = float(closes.iloc[-2])
            if prev_close > 0:
                calc_change = (current_price - prev_close) / prev_close * 100
                if not (math.isnan(calc_change) or math.isinf(calc_change)):
                    price_change_pct = round(calc_change, 2)

        price_history = [
            {"date": str(row.Index.date()), "close": round(float(row.Close), 2)}
            for row in hist.tail(7).itertuples()
            if hasattr(row, "Close") and not math.isnan(float(row.Close))
        ]

        try:
            results = yf.Search(working_ticker, max_results=1).quotes
        except Exception:
            results = []

        if not results and working_ticker != t_clean:
            try:
                results = yf.Search(t_clean, max_results=1).quotes
            except Exception:
                results = []

        if "TMCV" in working_ticker or "TMPV" in working_ticker or "TATAMOTOR" in t_clean:
            default_name = "Tata Motors Limited"
        else:
            default_name = t_clean

        company_name = (
            results[0].get("longname")
            or results[0].get("shortname")
            or default_name
            if results
            else default_name
        )

        payload = {
            "company_name": company_name,
            "current_price": current_price,
            "price_change_pct": price_change_pct,
            "price_history": price_history,
            "working_ticker": working_ticker,
        }
        market_cache.set(t_clean, payload)
        return payload
    except HTTPException:
        raise
    except Exception:
        logger.exception("External market data fetch failed for %s", t_clean)
        raise HTTPException(
            status_code=503,
            detail="Market data service is temporarily unavailable.",
        )


def search_stocks(query: str, limit: int = 8) -> List[Dict[str, str]]:
    q = query.upper().strip()
    if not q:
        return []
    results = []

    for ticker, name in NSE_STOCKS.items():
        symbol = ticker.replace(".NS", "")
        name_upper = name.upper()
        words = name_upper.split()
        score = 0

        if symbol == q:
            score = 100
        elif symbol.startswith(q):
            score = 80
        elif q in symbol:
            score = 60
        elif name_upper.startswith(q):
            score = 50
        elif words and words[0] == q:
            score = 45
        elif q in name_upper:
            score = 30
        elif any(q in word for word in words):
            score = 20

        if score > 0:
            results.append({"ticker": ticker, "name": name, "score": score})

    if not results and 2 <= len(q) <= 15:
        clean_sym = q.replace(".NS", "").replace(".BO", "")
        cand = f"{clean_sym}.NS"
        if cand in NSE_STOCKS:
            results.append({"ticker": cand, "name": NSE_STOCKS[cand], "score": 100})
        else:
            try:
                tk = yf.Ticker(cand)
                h = tk.history(period="3d")
                if not h.empty:
                    name = clean_sym.title()
                    NSE_STOCKS[cand] = name
                    results.append({"ticker": cand, "name": name, "score": 100})
            except Exception as exc:
                logger.debug("Fallback ticker lookup failed for %s: %s", cand, exc)

    results.sort(key=lambda x: (-x["score"], x["ticker"]))
    return [{"ticker": r["ticker"], "name": r["name"]} for r in results[:limit]]

