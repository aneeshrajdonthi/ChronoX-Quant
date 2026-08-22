/**
 * ChronoX Quant API & WebSocket Service
 */

const API_BASE = 'http://localhost:8001';
const WS_BASE = 'ws://localhost:8001';

export async function fetchHealth() {
  try {
    const res = await fetch(`${API_BASE}/api/health`);
    return await res.json();
  } catch (err) {
    return { status: 'offline', active_shock: null, current_price: 64250.0 };
  }
}

export async function fetchMarketHistory(limit = 96) {
  try {
    const res = await fetch(`${API_BASE}/api/market/history?limit=${limit}`);
    return await res.json();
  } catch (err) {
    return getMockHistory(limit);
  }
}

export async function runPatchTSTForecast(lookback_series = null, forecast_len = 24) {
  try {
    const res = await fetch(`${API_BASE}/api/forecast/patch-tst`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lookback_series, forecast_len })
    });
    return await res.json();
  } catch (err) {
    return getMockForecast(forecast_len);
  }
}

export async function fetchRegimeSummary() {
  try {
    const res = await fetch(`${API_BASE}/api/regime/summary`);
    return await res.json();
  } catch (err) {
    return getMockRegimes();
  }
}

export async function fetchTemporalSHAP() {
  try {
    const res = await fetch(`${API_BASE}/api/explain/temporal-shap`, { method: 'POST' });
    return await res.json();
  } catch (err) {
    return getMockSHAP();
  }
}

export async function injectMacroShock(shock_type) {
  try {
    const res = await fetch(`${API_BASE}/api/market/inject-shock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ shock_type })
    });
    return await res.json();
  } catch (err) {
    return { message: `Shock ${shock_type} injected.`, active_shock: shock_type };
  }
}

export async function clearMacroShock() {
  try {
    const res = await fetch(`${API_BASE}/api/market/clear-shock`, { method: 'POST' });
    return await res.json();
  } catch (err) {
    return { message: 'Shock cleared.', active_shock: null };
  }
}

export function createMarketWebSocket(onMessage, onError) {
  try {
    const ws = new WebSocket(`${WS_BASE}/ws/market-feed`);
    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        onMessage(data);
      } catch (e) {
        console.error("Market WS error", e);
      }
    };
    ws.onerror = (err) => {
      if (onError) onError(err);
    };
    return ws;
  } catch (err) {
    if (onError) onError(err);
    return null;
  }
}

// Fallback Mock Data
function getMockHistory(limit = 96) {
  const ticks = [];
  let price = 64250.0;
  for (let i = 0; i < limit; i++) {
    const ret = (Math.random() - 0.48) * 0.004;
    price *= (1 + ret);
    ticks.push({
      step: i,
      price: Number(price.toFixed(2)),
      return_pct: Number((ret * 100).toFixed(3)),
      spread_bps: Number((1.5 + Math.abs(ret) * 40).toFixed(2)),
      order_flow_imbalance: Number((Math.tanh(ret * 200)).toFixed(3)),
      volume_contracts: Number((150 + Math.random() * 80).toFixed(1)),
      realized_volatility_ratio: Number((1.0 + Math.sin(i / 10) * 0.4).toFixed(2)),
      anomaly_score: Number((0.05 + Math.random() * 0.15).toFixed(4)),
      is_anomaly: false
    });
  }
  return ticks;
}

function getMockForecast(forecast_len = 24) {
  const lookback = [];
  let p = 64200.0;
  for (let i = 0; i < 96; i++) {
    p += Math.sin(i / 8) * 45 + (Math.random() - 0.5) * 20;
    lookback.push(Number(p.toFixed(2)));
  }

  const forecast = [];
  const conformal_tunnel = [];
  let lastP = lookback[lookback.length - 1];

  for (let h = 1; h <= forecast_len; h++) {
    lastP += 22.0 + Math.sin(h / 3) * 15;
    const pt = Number(lastP.toFixed(2));
    const r95 = Number((45.0 * Math.sqrt(1 + 0.08 * h)).toFixed(2));
    const r99 = Number((68.0 * Math.sqrt(1 + 0.08 * h)).toFixed(2));

    forecast.push(pt);
    conformal_tunnel.push({
      step: h,
      point_forecast: pt,
      ci_90_lower: Number((pt - r95 * 0.82).toFixed(2)),
      ci_90_upper: Number((pt + r95 * 0.82).toFixed(2)),
      ci_95_lower: Number((pt - r95).toFixed(2)),
      ci_95_upper: Number((pt + r95).toFixed(2)),
      ci_99_lower: Number((pt - r99).toFixed(2)),
      ci_99_upper: Number((pt + r99).toFixed(2))
    });
  }

  return { lookback, forecast, conformal_tunnel, forecast_len };
}

function getMockRegimes() {
  return {
    current_regime: { state_id: 0, regime_name: "Low-Volatility Drift", color: "#10b981", regime_type: "STABLE" },
    summary: {
      transition_matrix: [
        [0.88, 0.09, 0.03],
        [0.10, 0.85, 0.05],
        [0.15, 0.15, 0.70]
      ],
      state_means: [0.0002, 0.0025, -0.0018],
      state_volatilities: [0.0028, 0.0084, 0.0215],
      stationary_distribution: [0.62, 0.28, 0.10]
    },
    recent_regimes: [
      { step: 1, state_id: 0, regime_name: "Low-Volatility Drift", color: "#10b981" },
      { step: 2, state_id: 0, regime_name: "Low-Volatility Drift", color: "#10b981" },
      { step: 3, state_id: 1, regime_name: "Directional Momentum", color: "#06b6d4" },
      { step: 4, state_id: 1, regime_name: "Directional Momentum", color: "#06b6d4" },
      { step: 5, state_id: 0, regime_name: "Low-Volatility Drift", color: "#10b981" }
    ]
  };
}

function getMockSHAP() {
  return {
    base_value: 0.0,
    forecasted_delta: 2.85,
    top_driver: "Order Flow Imbalance",
    top_driver_direction: "POSITIVE",
    attributions: [
      { feature: "order_flow_imbalance", label: "Order Flow Imbalance", shap_value: 1.25, abs_shap: 1.25, feature_value: 0.85, direction: "POSITIVE", impact_pct: 43.8 },
      { feature: "realized_volatility_ratio", label: "Realized Volatility Ratio", shap_value: 0.82, abs_shap: 0.82, feature_value: 1.90, direction: "POSITIVE", impact_pct: 28.7 },
      { feature: "momentum_lag_1", label: "Momentum Lag 1", shap_value: 0.48, abs_shap: 0.48, feature_value: 1.15, direction: "POSITIVE", impact_pct: 16.8 },
      { feature: "bid_ask_spread_bps", label: "Bid Ask Spread Bps", shap_value: -0.30, abs_shap: 0.30, feature_value: 3.20, direction: "NEGATIVE", impact_pct: 10.5 }
    ]
  };
}
