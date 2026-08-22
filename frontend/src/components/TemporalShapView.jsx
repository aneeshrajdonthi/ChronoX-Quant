import React, { useState, useEffect } from 'react';
import { Layers, ArrowRight, TrendingUp, Info } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine } from 'recharts';
import { fetchTemporalSHAP } from '../services/api';

export default function TemporalShapView() {
  const [shapData, setShapData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadSHAP();
  }, []);

  const loadSHAP = async () => {
    setLoading(true);
    try {
      const res = await fetchTemporalSHAP();
      setShapData(res);
    } catch (err) {
      console.error("SHAP load error", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem' }}>
      {/* SHAP Waterfall / Bar Chart */}
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Layers size={18} color="var(--accent-cyan)" />
            Temporal SHAP Feature Attribution Waterfall
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '0.2rem' }}>
            Additive Shapley decomposition explaining exactly which microstructural indicators drove the multi-step price/sensor forecast.
          </p>
        </div>

        {shapData?.attributions && (
          <div style={{ width: '100%', height: '320px', marginTop: '0.5rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={shapData.attributions} layout="vertical" margin={{ top: 10, right: 20, left: 120, bottom: 0 }}>
                <XAxis type="number" stroke="#64748b" fontSize={10} />
                <YAxis dataKey="label" type="category" stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '8px', fontSize: '0.75rem' }}
                  formatter={(val) => [`${val} SHAP Value`, 'Attribution']}
                />
                <ReferenceLine x={0} stroke="#475569" />
                <Bar dataKey="shap_value" fill="#06b6d4" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Feature Breakdown Cards */}
      <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>
          Top Explanatory Drivers
        </h3>

        {shapData?.attributions && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {shapData.attributions.map((item, idx) => (
              <div
                key={idx}
                style={{
                  background: 'rgba(255,255,255,0.02)',
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-subtle)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span className={`badge ${item.direction === 'POSITIVE' ? 'badge-emerald' : 'badge-rose'}`} style={{ fontSize: '0.65rem' }}>
                      {item.direction}
                    </span>
                    <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{item.label}</span>
                  </div>
                  <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
                    Raw Value: <strong className="mono" style={{ color: '#ffffff' }}>{item.feature_value}</strong>
                  </p>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <span className="mono" style={{ fontSize: '0.95rem', fontWeight: 700, color: item.shap_value > 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}>
                    {item.shap_value > 0 ? `+${item.shap_value}` : item.shap_value}
                  </span>
                  <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', display: 'block' }}>{item.impact_pct}% Impact</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
