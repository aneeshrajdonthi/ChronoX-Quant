"""
ChronoX Quant Engine - FastAPI Microservice & WebSocket Streaming Feed
Exposes PatchTST Transformer multi-step forecasting, Adaptive Conformal Tunnels,
Hidden Markov Model Regime Detection, and Temporal SHAP Feature Attributions.
"""

import asyncio
import json
import numpy as np
from typing import Dict, List, Any, Optional
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from core.patch_tst import PatchTSTEngine
from core.conformal_timeseries import ConformalTimeSeriesEngine
from core.regime_detector import GaussianHMMRegimeDetector
from core.temporal_shap import TemporalSHAPEngine
from core.market_stream import MarketMicrostructureSimulator

app = FastAPI(
    title="ChronoX Quant Engine",
    description="Deep Quantitative Time-Series Forecasting & Microstructure Anomaly Platform",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Quant & Model Instances
simulator = MarketMicrostructureSimulator(asset="BTC/USDT", base_price=64250.0)
patch_engine = PatchTSTEngine(lookback_len=96, forecast_len=24, patch_len=16, stride=8)
conformal_engine = ConformalTimeSeriesEngine(target_coverage=0.95, gamma=0.015)
regime_engine = GaussianHMMRegimeDetector(n_states=3, max_iter=25)
shap_engine = TemporalSHAPEngine()

# Initialize historical seed buffer
historical_ticks: List[Dict[str, Any]] = []
price_history: List[float] = []

for _ in range(120):
    t = simulator.tick()
    historical_ticks.append(t)
    price_history.append(t["price"])

# Fit initial HMM on returns
returns = np.diff(price_history) / (np.array(price_history[:-1]) + 1e-6)
regime_engine.fit(returns)

# Calibrate conformal engine on historical diffs
historical_residuals = np.abs(np.diff(price_history) * 1.2)
conformal_engine.calibrate(historical_residuals)


# Pydantic Request Schemas
class ForecastRequest(BaseModel):
    lookback_series: Optional[List[float]] = None
    forecast_len: int = Field(default=24, ge=8, le=48)


class ShockRequest(BaseModel):
    shock_type: str = Field(..., example="liquidity_crisis")


@app.get("/api/health")
def health():
    return {
        "status": "healthy",
        "service": "ChronoX Quant Engine",
        "asset": simulator.asset,
        "active_shock": simulator.active_shock,
        "current_price": simulator.price
    }


@app.get("/api/market/snapshot")
def get_snapshot():
    t = simulator.tick()
    historical_ticks.append(t)
    price_history.append(t["price"])
    if len(historical_ticks) > 180:
        historical_ticks.pop(0)
        price_history.pop(0)
    return t


@app.get("/api/market/history")
def get_history(limit: int = Query(96, ge=20, le=180)):
    return historical_ticks[-limit:]


@app.post("/api/forecast/patch-tst")
def run_patch_tst_forecast(req: ForecastRequest):
    series = req.lookback_series if req.lookback_series else price_history[-96:]
    forecast_res = patch_engine.forecast(np.array(series))
    
    # Compute conformal forecast tunnel
    vol_mult = 2.5 if simulator.active_shock else 1.0
    tunnel = conformal_engine.compute_forecast_tunnel(forecast_res["forecast"], volatility_multiplier=vol_mult)

    return {
        "lookback": forecast_res["lookback"],
        "forecast": forecast_res["forecast"],
        "conformal_tunnel": tunnel,
        "attention_weights": forecast_res["attention_weights"],
        "forecast_len": forecast_res["forecast_len"]
    }


@app.get("/api/regime/summary")
def get_regime_summary():
    recent_prices = price_history[-60:]
    recent_returns = np.diff(recent_prices) / (np.array(recent_prices[:-1]) + 1e-6)
    regimes = regime_engine.predict_regimes(recent_returns)
    summary = regime_engine.get_summary()
    return {
        "summary": summary,
        "recent_regimes": regimes,
        "current_regime": regimes[-1] if regimes else {"regime_name": "Low-Volatility Drift", "color": "#10b981"}
    }


@app.post("/api/explain/temporal-shap")
def explain_forecast():
    latest = historical_ticks[-1] if historical_ticks else simulator.tick()
    features = {
        "order_flow_imbalance": latest["order_flow_imbalance"],
        "bid_ask_spread_bps": latest["spread_bps"],
        "realized_volatility_ratio": latest["realized_volatility_ratio"],
        "trade_intensity_volume": latest["volume_contracts"],
        "momentum_lag_1": latest["return_pct"] * 1.5,
        "momentum_lag_5": latest["return_pct"] * 0.8
    }

    shap_res = shap_engine.compute_temporal_attributions(
        current_features=features,
        base_value=0.0,
        forecasted_delta=latest["return_pct"] * 2.2
    )
    return shap_res


@app.post("/api/market/inject-shock")
def inject_shock(req: ShockRequest):
    simulator.inject_macro_shock(req.shock_type)
    return {"message": f"Macro shock '{req.shock_type}' injected.", "active_shock": simulator.active_shock}


@app.post("/api/market/clear-shock")
def clear_shock():
    simulator.clear_shock()
    return {"message": "Macro shock cleared.", "active_shock": None}


@app.websocket("/ws/market-feed")
async def websocket_market_feed(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            t = simulator.tick()
            historical_ticks.append(t)
            price_history.append(t["price"])
            if len(historical_ticks) > 180:
                historical_ticks.pop(0)
                price_history.pop(0)

            # Generate quick forecast
            forecast_res = patch_engine.forecast(np.array(price_history[-96:]))
            tunnel = conformal_engine.compute_forecast_tunnel(
                forecast_res["forecast"],
                volatility_multiplier=2.5 if simulator.active_shock else 1.0
            )

            payload = {
                "tick": t,
                "latest_price": t["price"],
                "forecast_tunnel": tunnel[:12],
                "anomaly_score": t["anomaly_score"]
            }

            await websocket.send_text(json.dumps(payload))
            await asyncio.sleep(0.75)

    except WebSocketDisconnect:
        pass
