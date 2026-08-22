import React, { useState, useEffect } from 'react';
import { Compass, Activity, ArrowRight, ShieldCheck, AlertTriangle } from 'lucide-react';
import { fetchRegimeSummary } from '../services/api';

export default function RegimeMatrix() {
  const [regimeData, setRegimeData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadRegimes();
  }, []);

  const loadRegimes = async () => {
    setLoading(true);
    try {
      const res = await fetchRegimeSummary();
      setRegimeData(res);
    } catch (err) {
      console.error("Regime load error", err);
    } finally {
      setLoading(false);
    }
  };

  const curr = regimeData?.current_regime || { state_id: 0, regime_name: 'Low-Volatility Drift', color: '#10b981' };
  const summary = regimeData?.summary;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
      {/* Current Regime Status & State Properties */}
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Compass size={18} color="var(--accent-cyan)" />
            Hidden Markov Model (HMM) Regime Classifier
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
            Unsupervised latent market regime detection via Baum-Welch expectation-maximization and Viterbi path decoding.
          </p>
        </div>

        {/* Current Active Regime Card */}
        <div style={{
          background: 'rgba(255, 255, 255, 0.02)',
          border: `1px solid ${curr.color}`,
          borderRadius: 'var(--radius-sm)',
          padding: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div>
            <span className="badge" style={{ background: `${curr.color}22`, color: curr.color, border: `1px solid ${curr.color}44` }}>
              ACTIVE LATENT STATE {curr.state_id}
            </span>
            <h3 style={{ fontSize: '1.35rem', fontWeight: 800, marginTop: '0.4rem', color: curr.color }}>
              {curr.regime_name}
            </h3>
            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
              {curr.state_id === 0 ? 'Optimal for mean-reversion & statistical arbitrage strategies.' : (curr.state_id === 1 ? 'High directional alpha; trend-following algorithms active.' : 'Volatility regime shock; hedging & conformal interval expansion triggered.')}
            </p>
          </div>
        </div>

        {/* State Parameter Breakdown Table */}
        {summary && (
          <div>
            <h3 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.6rem', textTransform: 'uppercase' }}>
              Gaussian Emission Parameters (μ, σ)
            </h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
              {[0, 1, 2].map(k => {
                const meta = summary.state_metadata?.[k] || { name: `State ${k}`, color: '#ffffff' };
                return (
                  <div key={k} style={{ background: 'rgba(255,255,255,0.02)', padding: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                    <span style={{ fontSize: '0.72rem', color: meta.color, fontWeight: 700 }}>{meta.name}</span>
                    <div style={{ marginTop: '0.4rem', fontSize: '0.78rem', display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Mean μ:</span>
                        <span className="mono">{summary.state_means[k]}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Vol σ:</span>
                        <span className="mono">{summary.state_volatilities[k]}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Stat. Prob:</span>
                        <span className="mono" style={{ color: 'var(--accent-amber)' }}>{(summary.stationary_distribution[k] * 100).toFixed(0)}%</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Right Panel: 3x3 Transition Probability Matrix Heatmap */}
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div>
          <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Activity size={18} color="var(--accent-amber)" />
            State Transition Probability Matrix P(S_t | S_t-1)
          </h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
            Empirical probability of switching regimes or persisting in the current market phase.
          </p>
        </div>

        {summary?.transition_matrix && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.5rem' }}>
            {summary.transition_matrix.map((row, i) => (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '120px repeat(3, 1fr)', gap: '0.5rem', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                  From State {i}:
                </span>
                {row.map((prob, j) => {
                  const pct = Math.round(prob * 100);
                  const isDiag = i === j;
                  return (
                    <div
                      key={j}
                      style={{
                        background: `rgba(6, 182, 212, ${Math.max(0.1, prob * 0.7)})`,
                        border: isDiag ? '1px solid var(--accent-cyan)' : '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-sm)',
                        padding: '0.85rem',
                        textAlign: 'center'
                      }}
                    >
                      <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', display: 'block' }}>To State {j}</span>
                      <strong className="mono" style={{ fontSize: '1rem', color: prob > 0.5 ? '#ffffff' : 'var(--text-secondary)' }}>
                        {pct}%
                      </strong>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}

        <div style={{ background: 'rgba(255,255,255,0.02)', padding: '0.85rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)', fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          <strong>Markov Property:</strong> Diagonal elements $\ge 70\%$ confirm high state persistence. Volatility shock states (State 2) exhibit rapid mean reversion back to State 0 within 4–6 intervals.
        </div>
      </div>
    </div>
  );
}
