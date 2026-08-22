import React, { useState } from 'react';
import { Activity, AlertTriangle, Flame, Zap, RotateCcw, TrendingUp } from 'lucide-react';
import { injectMacroShock, clearMacroShock } from '../services/api';

export default function AnomalyRadar({ liveTick, activeShock }) {
  const [loading, setLoading] = useState(false);

  const shocks = [
    { id: 'liquidity_crisis', label: 'Flash Liquidity Drain', desc: 'Simulates 3.5x volatility expansion and order book bid side collapse.' },
    { id: 'flash_rally', label: 'Sudden Speculative Breakout', desc: 'Simulates 2.5x volume expansion and aggressive ask sweeps.' }
  ];

  const handleInject = async (shockId) => {
    setLoading(true);
    await injectMacroShock(shockId);
    setLoading(false);
  };

  const handleClear = async () => {
    setLoading(true);
    await clearMacroShock();
    setLoading(false);
  };

  const tick = liveTick || {
    price: 64250.0,
    return_pct: 0.042,
    spread_bps: 1.85,
    order_flow_imbalance: 0.45,
    volume_contracts: 185.0,
    realized_volatility_ratio: 1.15,
    anomaly_score: 0.08,
    is_anomaly: false
  };

  const isAnomaly = tick.anomaly_score > 0.65;
  const isElevated = tick.anomaly_score > 0.35 && !isAnomaly;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem' }}>
      {/* Microstructure Metrics */}
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Activity size={18} color="var(--accent-cyan)" />
              Microstructure Anomaly &amp; Order Flow Telemetry
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Real-time tick-by-tick order book imbalance and volatility jump detector.
            </p>
          </div>

          <span className={`badge ${isAnomaly ? 'badge-rose' : (isElevated ? 'badge-amber' : 'badge-emerald')}`}>
            {isAnomaly ? 'ANOMALY DETECTED' : (isElevated ? 'ELEVATED SPREAD' : 'NOMINAL LIQUIDITY')} ({(tick.anomaly_score * 100).toFixed(1)}%)
          </span>
        </div>

        {/* Primary Gauges */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Order Flow Imbalance</span>
            <p className="mono" style={{ fontSize: '1.4rem', fontWeight: 800, color: tick.order_flow_imbalance > 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
              {tick.order_flow_imbalance > 0 ? `+${tick.order_flow_imbalance}` : tick.order_flow_imbalance}
            </p>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Normalized (-1 to +1)</span>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Bid-Ask Spread</span>
            <p className="mono" style={{ fontSize: '1.4rem', fontWeight: 800, color: tick.spread_bps > 5.0 ? 'var(--accent-rose)' : 'var(--accent-cyan)' }}>
              {tick.spread_bps} <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>bps</span>
            </p>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Depth Expansion</span>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Realized Volatility Ratio</span>
            <p className="mono" style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--accent-amber)' }}>
              {tick.realized_volatility_ratio}x
            </p>
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>vs 30-day Baseline</span>
          </div>
        </div>
      </div>

      {/* Macro Shock Injector */}
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Zap size={18} color="var(--accent-amber)" />
              Macro Volatility &amp; Shock Simulator
            </h3>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
              Test real-time Conformal tunnel expansion and HMM state switching.
            </p>
          </div>

          {activeShock && (
            <button onClick={handleClear} className="btn btn-secondary" style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}>
              <RotateCcw size={12} /> Clear Shock
            </button>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {shocks.map(s => {
            const isCurrent = activeShock === s.id;
            return (
              <div
                key={s.id}
                style={{
                  background: isCurrent ? 'rgba(244, 63, 94, 0.12)' : 'rgba(255, 255, 255, 0.02)',
                  border: isCurrent ? '1px solid var(--accent-rose)' : '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-sm)',
                  padding: '0.85rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '0.75rem'
                }}
              >
                <div>
                  <strong style={{ fontSize: '0.85rem', color: isCurrent ? '#fb7185' : '#f8fafc' }}>{s.label}</strong>
                  <p style={{ fontSize: '0.74rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
                    {s.desc}
                  </p>
                </div>

                <button
                  onClick={() => handleInject(s.id)}
                  disabled={loading || isCurrent}
                  className={`btn ${isCurrent ? 'btn-danger' : 'btn-secondary'}`}
                  style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem', flexShrink: 0 }}
                >
                  {isCurrent ? 'Active Shock' : 'Inject Shock'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
