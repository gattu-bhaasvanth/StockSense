# StockSense

> *Sense the market before it moves.*

Stock sentiment intelligence platform for Indian stocks (NSE/BSE).  
Sentiment analysis via FinBERT · Live prices via yfinance · News via NewsAPI · Source Credibility Weighting · Market Emotion Index · XAI Driver Extraction · Sector Intelligence.

---

## Prerequisites

| Tool | Minimum Version |
|------|----------------|
| Python | 3.10+ |
| Node.js | 18+ |
| npm | 9+ |

---

## 1 — Get a NewsAPI Key

1. Go to [https://newsapi.org/register](https://newsapi.org/register) and create a free account.
2. Copy your API key from the dashboard.
3. Paste it into `backend/.env`:
   ```
   NEWS_API_KEY=your_actual_key_here
   ```

---

## 2 — Backend Setup

```bash
cd backend

# Create and activate virtual environment
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Start the API server on port 8001
uvicorn main:app --reload --port 8001
```

Interactive API docs: `http://localhost:8001/docs`

---

## 3 — Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start the dev server (http://localhost:5173)
npm run dev
```

---

## Core Capabilities

1. **FinBERT NLP Intelligence**: Real-time sentiment classification (`positive`, `negative`, `neutral`) on top financial headlines.
2. **XAI Keyword Extraction**: Identifies the top 3 financial catalyst keywords that drove headline sentiment using a domain-specific financial lexicon.
3. **Source Credibility Weighting**: Weighted sentiment attribution prioritizing institutional sources (Reuters: 0.95, Bloomberg: 0.93, Economic Times: 0.88, Moneycontrol: 0.85, Standard: 0.55).
4. **Market Emotion Index**: Quantifies psychological momentum into 5 regimes (`Euphoria 🚀`, `Optimistic 📈`, `Stable ⚖️`, `Fear ⚠️`, `Panic 😱`) with live gauge meters.
5. **Contradictory Signal Detection**: Flags price vs sentiment divergence (e.g. Bullish Price vs Bearish Sentiment) and high news polarization.
6. **Sector Heatmap Intelligence**: Real-time sentiment breakdown across 5 core Indian sectors:
   - Banking & Financial Services
   - Information Technology
   - Energy, Oil & Power
   - Automobile & Mobility
   - Pharmaceuticals & Healthcare
7. **SQLite Sentiment History**: Automated persistent logging of every `/analyze` query for audit and trend discovery.

---

## NSE Ticker Format

All Indian stock tickers use the `.NS` (NSE) or `.BO` (BSE) suffix:

| Company | Ticker |
|---------|--------|
| TCS | `TCS.NS` |
| Reliance Industries | `RELIANCE.NS` |
| Infosys | `INFY.NS` |
| HDFC Bank | `HDFCBANK.NS` |
| Tata Motors | `TATAMOTORS.NS` |
| Sun Pharma | `SUNPHARMA.NS` |
