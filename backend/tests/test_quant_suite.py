"""
Unit Tests for Conformal Time Series, HMM Regime Detector, and Temporal SHAP
"""

import pytest
import numpy as np
from core.conformal_timeseries import ConformalTimeSeriesEngine
from core.regime_detector import GaussianHMMRegimeDetector
from core.temporal_shap import TemporalSHAPEngine


def test_conformal_forecast_tunnel():
    """Verify multi-step conformal forecast tunnel bounds enclose forecast."""
    engine = ConformalTimeSeriesEngine(target_coverage=0.95)
    historical_residuals = np.random.exponential(scale=1.5, size=200)
    engine.calibrate(historical_residuals)

    forecast = [100.0, 101.5, 103.0, 104.2]
    tunnel = engine.compute_forecast_tunnel(forecast)

    assert len(tunnel) == 4
    for item in tunnel:
        assert item["ci_90_lower"] <= item["point_forecast"] <= item["ci_90_upper"]
        assert item["ci_95_lower"] <= item["ci_90_lower"]
        assert item["ci_95_upper"] >= item["ci_90_upper"]
        assert item["ci_99_lower"] <= item["ci_95_lower"]
        assert item["ci_99_upper"] >= item["ci_95_upper"]


def test_hmm_regime_detection():
    """Verify HMM fits emission distributions and predicts valid regime labels."""
    detector = GaussianHMMRegimeDetector(n_states=3, max_iter=15)
    returns = np.random.normal(0, 0.02, 100)
    summary = detector.fit(returns)

    assert "transition_matrix" in summary
    assert len(summary["state_means"]) == 3
    assert len(summary["state_volatilities"]) == 3

    regimes = detector.predict_regimes(returns[:30])
    assert len(regimes) == 30
    for r in regimes:
        assert r["state_id"] in [0, 1, 2]
        assert r["color"] is not None


def test_temporal_shap_efficiency():
    """Verify Shapley additive efficiency axiom: sum(phi_i) = f(x) - E[f(x)]."""
    engine = TemporalSHAPEngine()
    features = {
        "order_flow_imbalance": 0.85,
        "bid_ask_spread_bps": 2.4,
        "realized_volatility_ratio": 1.9,
        "trade_intensity_volume": 350.0,
        "momentum_lag_1": 1.2,
        "momentum_lag_5": 0.4
    }

    res = engine.compute_temporal_attributions(
        current_features=features,
        base_value=0.0,
        forecasted_delta=3.6
    )

    sum_shap = sum(a["shap_value"] for a in res["attributions"])
    np.testing.assert_almost_equal(sum_shap, 3.6, decimal=2)
    assert len(res["attributions"]) == 6
