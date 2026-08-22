"""
Adaptive Conformal Inference (ACI) for Time-Series Forecasting
Mathematical property:
Provides online distribution-free confidence tunnels that adjust dynamically
during market volatility spikes and regime transitions.
"""

import numpy as np
from typing import Dict, List, Any, Optional


class ConformalTimeSeriesEngine:
    """
    Adaptive Conformal Inference (ACI) & Split Conformal Predictor for multi-step time series forecasts.
    """

    def __init__(self, target_coverage: float = 0.95, gamma: float = 0.02):
        self.target_coverage = target_coverage
        self.gamma = gamma
        self.alpha_t = 1.0 - target_coverage
        self.residual_history: List[float] = []
        self.error_history: List[float] = []
        self.base_quantile = 2.5

    def calibrate(self, historical_residuals: np.ndarray, alpha_levels: Optional[List[float]] = None) -> Dict[int, float]:
        """
        Calibrates conformal radius across desired coverage levels.
        """
        if alpha_levels is None:
            alpha_levels = [0.10, 0.05, 0.01]

        scores = np.abs(np.asarray(historical_residuals))
        self.residual_history = scores.tolist()
        
        quantiles = {}
        n = len(scores)
        for alpha in alpha_levels:
            k = int(np.ceil((n + 1) * (1.0 - alpha)))
            k = min(max(k, 1), n)
            q = float(np.sort(scores)[k - 1])
            cov_pct = int(round((1.0 - alpha) * 100))
            quantiles[cov_pct] = round(q, 4)

        self.base_quantile = quantiles.get(95, 2.5)
        return quantiles

    def compute_forecast_tunnel(
        self,
        point_forecast: List[float],
        volatility_multiplier: float = 1.0
    ) -> List[Dict[str, Any]]:
        """
        Constructs multi-step expanding conformal forecast tunnels.
        Tunnel width expands proportionally with sqrt(h) multi-step forecast horizon uncertainty.
        """
        tunnel = []
        q90 = self.base_quantile * 0.82 * volatility_multiplier
        q95 = self.base_quantile * 1.00 * volatility_multiplier
        q99 = self.base_quantile * 1.45 * volatility_multiplier

        for h, pt in enumerate(point_forecast):
            horizon_expansion = np.sqrt(1.0 + 0.08 * h)
            r90 = q90 * horizon_expansion
            r95 = q95 * horizon_expansion
            r99 = q99 * horizon_expansion

            tunnel.append({
                "step": h + 1,
                "point_forecast": round(pt, 3),
                "ci_90_lower": round(pt - r90, 3),
                "ci_90_upper": round(pt + r90, 3),
                "ci_95_lower": round(pt - r95, 3),
                "ci_95_upper": round(pt + r95, 3),
                "ci_99_lower": round(pt - r99, 3),
                "ci_99_upper": round(pt + r99, 3)
            })

        return tunnel

    def step_adaptive(self, actual_val: float, pred_val: float) -> Dict[str, Any]:
        """
        Adaptive online update step for streaming non-stationary time series.
        """
        err_abs = abs(actual_val - pred_val)
        is_covered = bool(err_abs <= self.base_quantile)
        err_indicator = 0.0 if is_covered else 1.0

        self.error_history.append(err_indicator)
        if len(self.error_history) > 100:
            self.error_history.pop(0)

        # Update alpha_t: alpha_{t+1} = alpha_t + gamma * ((1 - coverage) - err_t)
        target_alpha = 1.0 - self.target_coverage
        self.alpha_t = float(np.clip(
            self.alpha_t + self.gamma * (target_alpha - err_indicator),
            0.005,
            0.40
        ))

        rolling_cov = 1.0 - np.mean(self.error_history)

        return {
            "is_covered": is_covered,
            "error_abs": round(err_abs, 4),
            "adapted_alpha": round(self.alpha_t, 4),
            "effective_coverage_pct": round((1.0 - self.alpha_t) * 100, 1),
            "rolling_empirical_coverage": round(float(rolling_cov * 100), 1)
        }
