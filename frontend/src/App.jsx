import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import TradingChart from './components/TradingChart';
import RegimeMatrix from './components/RegimeMatrix';
import TemporalShapView from './components/TemporalShapView';
import AnomalyRadar from './components/AnomalyRadar';
import LatencyBenchmark from './components/LatencyBenchmark';
import { createMarketWebSocket } from './services/api';

export default function App() {
  const [activeTab, setActiveTab] = useState('forecast');
  const [liveTick, setLiveTick] = useState(null);
  const [currentPrice, setCurrentPrice] = useState(64250.0);
  const [activeShock, setActiveShock] = useState(null);

  useEffect(() => {
    const ws = createMarketWebSocket((data) => {
      if (data?.tick) {
        setLiveTick(data.tick);
        setCurrentPrice(data.tick.price);
        setActiveShock(data.tick.active_shock);
      }
    });

    return () => {
      if (ws && ws.close) ws.close();
    };
  }, []);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeShock={activeShock}
        currentPrice={currentPrice}
      />

      <main style={{ flex: 1, maxWidth: '1440px', width: '100%', margin: '0 auto', padding: '1.75rem 1.5rem' }}>
        {activeTab === 'forecast' && <TradingChart />}
        {activeTab === 'regimes' && <RegimeMatrix />}
        {activeTab === 'shap' && <TemporalShapView />}
        {activeTab === 'anomaly' && <AnomalyRadar liveTick={liveTick} activeShock={activeShock} />}
        {activeTab === 'benchmarks' && <LatencyBenchmark />}
      </main>

      <footer style={{
        borderTop: '1px solid var(--border-subtle)',
        background: 'rgba(8, 9, 13, 0.95)',
        padding: '1.25rem 1.5rem',
        marginTop: 'auto',
        fontSize: '0.8rem',
        color: 'var(--text-muted)'
      }}>
        <div style={{ maxWidth: '1440px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <strong style={{ color: 'var(--text-secondary)' }}>ChronoX Quant</strong> — Deep Time-Series &amp; Microstructure Anomaly Engine
          </div>
          <div style={{ display: 'flex', gap: '1.25rem' }}>
            <span>Author: <strong style={{ color: 'var(--accent-cyan)' }}>Aneesh Raj Donthi</strong></span>
            <span>Architecture: <strong style={{ color: '#ffffff' }}>PatchTST • Conformal • HMM • Polars</strong></span>
            <span>License: <strong style={{ color: '#ffffff' }}>MIT</strong></span>
          </div>
        </div>
      </footer>
    </div>
  );
}
