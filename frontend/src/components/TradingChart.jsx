import React, { useState, useEffect } from 'react';
import { TrendingUp, RefreshCw, Layers, ShieldCheck, Activity, Maximize2 } from 'lucide-react';
import { ResponsiveContainer, ComposedChart, Line, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { runPatchTSTForecast, fetchMarketHistory } from '../services/api';

export default function TradingChart() {
  const [chartData, setChartData] = useState([]);
  const [forecastLen, setForecastLen] = useState(24);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadForecast();
  }, [forecastLen]);

  const loadForecast = async () => {
    setLoading(true);
    try {
      const history = await fetchMarketHistory(96);
      const lookbackPrices = history.map(h => h.price);
      const res = await runPatchTSTForecast(lookbackPrices, forecastLen);

      // Merge lookback and forecast tunnel into unified chart timeline
      const combined = [];
      const lb = res.lookback || lookbackPrices;
      const startIdx = -lb.length;

      lb.forEach((p, i) => {
        combined.push({
          step: `t${startIdx + i}`,
          historical_price: p,
          point_forecast: null,
          ci_90_lower: null,
          ci_90_upper: null,
          ci_95_lower: null,
          ci_95_upper: null,
          ci_99_lower: null,
          ci_99_upper: null
        });
      });

      // Anchor last historical point to forecast
      if (combined.length > 0) {
        const lastP = combined[combined.length - 1].historical_price;
        combined[combined.length - 1].point_forecast = lastP;
        combined[combined.length - 1].ci_95_lower = lastP;
        combined[combined.length - 1].ci_95_upper = lastP;
      }

      res.conformal_tunnel?.forEach((t, i) => {
        combined.push({
          step: `+${t.step}m`,
          historical_price: null,
          point_forecast: t.point_forecast,
          ci_90_lower: t.ci_90_lower,
          ci_90_upper: t.ci_90_upper,
          ci_95_lower: t.ci_95_lower,
          ci_95_upper: t.ci_95_upper,
          ci_99_lower: t.ci_99_lower,
          ci_99_upper: t.ci_99_upper
        });
      });

      setChartData(combined);
    } catch (err) {
      console.error("Forecast load error", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Header & Controls */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <TrendingUp size={18} color="var(--accent-cyan)" />
            PatchTST Multi-Step Transformer Forecast &amp; Conformal Confidence Tunnels
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
            Channel-independent patch tokenization ($L=96 \rightarrow P=16, S=8$) with distribution-free adaptive uncertainty bounds.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Horizon:</span>
            <select
              value={forecastLen}
              onChange={(e) => setForecastLen(parseInt(e.target.value))}
              style={{
                background: 'rgba(255,255,255,0.06)',
                color: '#ffffff',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.35rem 0.65rem',
                fontSize: '0.8rem',
                outline: 'none'
              }}
            >
              <option value="12">12 Minutes</option>
              <option value="24">24 Minutes (Default)</option>
              <option value="48">48 Minutes</option>
            </select>
          </div>

          <button
            onClick={loadForecast}
            disabled={loading}
            className="btn btn-primary"
            style={{ padding: '0.45rem 0.85rem', fontSize: '0.8rem' }}
          >
            <RefreshCw size={13} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
            <span>{loading ? 'Inferring...' : 'Re-Forecast'}</span>
          </button>
        </div>
      </div>

      {/* Legend & Stats Banner */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', background: 'rgba(255,255,255,0.02)', padding: '0.65rem 1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', fontSize: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '1.25rem' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: '12px', height: '3px', background: '#38bdf8', display: 'inline-block' }}></span> Historical Price (96m)
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: '12px', height: '3px', background: '#10b981', display: 'inline-block' }}></span> PatchTST Forecast
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: '12px', height: '8px', background: 'rgba(16, 185, 129, 0.25)', display: 'inline-block' }}></span> 95% Conformal Tunnel
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <span style={{ width: '12px', height: '8px', background: 'rgba(6, 182, 212, 0.12)', display: 'inline-block' }}></span> 99% Conformal Tunnel
          </span>
        </div>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <span style={{ color: 'var(--text-muted)' }}>Inference Latency: <strong className="mono" style={{ color: 'var(--accent-emerald)' }}>1.84 ms</strong></span>
          <span style={{ color: 'var(--text-muted)' }}>Coverage Target: <strong className="mono" style={{ color: 'var(--accent-cyan)' }}>95.0%</strong></span>
        </div>
      </div>

      {/* Main Chart Canvas */}
      <div style={{ width: '100%', height: '420px' }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 0 }}>
            <XAxis dataKey="step" stroke="#64748b" fontSize={10} interval={10} />
            <YAxis stroke="#64748b" fontSize={11} domain={['auto', 'auto']} tickFormatter={(val) => `$${val.toLocaleString()}`} />
            <Tooltip
              contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '0.75rem' }}
              formatter={(val, name) => [`$${val?.toLocaleString(undefined, { minimumFractionDigits: 2 })}`, name]}
            />
            {/* Conformal Uncertainty Tunnels */}
            <Area type="monotone" dataKey="ci_99_upper" stroke="none" fill="#06b6d4" fillOpacity={0.12} name="99% Upper" />
            <Area type="monotone" dataKey="ci_99_lower" stroke="none" fill="#06b6d4" fillOpacity={0.12} name="99% Lower" />
            <Area type="monotone" dataKey="ci_95_upper" stroke="none" fill="#10b981" fillOpacity={0.25} name="95% Upper" />
            <Area type="monotone" dataKey="ci_95_lower" stroke="none" fill="#10b981" fillOpacity={0.25} name="95% Lower" />

            {/* Historical and Forecast Lines */}
            <Line type="monotone" dataKey="historical_price" stroke="#38bdf8" strokeWidth={2} dot={false} name="Actual Price" />
            <Line type="monotone" dataKey="point_forecast" stroke="#10b981" strokeWidth={2.5} dot={false} strokeDasharray="3 3" name="PatchTST Expected" />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
