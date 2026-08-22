import React from 'react';
import { TrendingUp, Activity, Compass, Cpu, Layers, Zap, AlertTriangle, ShieldCheck } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, activeShock, currentPrice }) {
  const tabs = [
    { id: 'forecast', label: 'PatchTST Forecaster', icon: TrendingUp },
    { id: 'regimes', label: 'HMM Regime Matrix', icon: Compass },
    { id: 'shap', label: 'Temporal SHAP', icon: Layers },
    { id: 'anomaly', label: 'Microstructure Radar', icon: Activity },
    { id: 'benchmarks', label: 'Inference Benchmarks', icon: Cpu }
  ];

  return (
    <header style={{
      borderBottom: '1px solid var(--border-subtle)',
      background: 'rgba(8, 9, 13, 0.88)',
      backdropFilter: 'blur(12px)',
      position: 'sticky',
      top: 0,
      zIndex: 50,
      padding: '0.85rem 1.5rem'
    }}>
      <div style={{
        maxWidth: '1440px',
        margin: '0 auto',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        {/* Brand */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            background: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)',
            width: '38px',
            height: '38px',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 15px rgba(6, 182, 212, 0.4)'
          }}>
            <TrendingUp size={22} color="#ffffff" />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <h1 style={{ fontSize: '1.2rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#ffffff' }}>
                ChronoX <span style={{ color: 'var(--accent-cyan)' }}>Quant</span>
              </h1>
              <span className="badge badge-cyan">PatchTST v1.0</span>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Deep Time-Series Forecasting &amp; Regime-Aware Anomaly Engine
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', background: 'rgba(255, 255, 255, 0.03)', padding: '0.25rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  padding: '0.5rem 0.85rem',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  background: isActive ? 'rgba(6, 182, 212, 0.18)' : 'transparent',
                  color: isActive ? '#38bdf8' : 'var(--text-secondary)',
                  borderBottom: isActive ? '2px solid var(--accent-cyan)' : '2px solid transparent'
                }}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Live Feed Status & Asset Price HUD */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {activeShock ? (
            <span className="badge badge-rose">
              <AlertTriangle size={13} /> Shock: {activeShock.replace('_', ' ')}
            </span>
          ) : (
            <span className="badge badge-emerald">
              <span className="pulse-dot" style={{ background: '#10b981' }}></span> Live 1.3 Hz Feed
            </span>
          )}

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.35rem 0.85rem',
            borderRadius: 'var(--radius-sm)',
            background: 'rgba(6, 182, 212, 0.08)',
            border: '1px solid rgba(6, 182, 212, 0.3)',
            fontSize: '0.82rem'
          }}>
            <span style={{ color: 'var(--text-secondary)' }}>BTC/USDT:</span>
            <strong className="mono" style={{ color: '#38bdf8', fontWeight: 800 }}>${currentPrice?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
          </div>
        </div>
      </div>
    </header>
  );
}
