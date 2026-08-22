"""
High-Frequency Multi-Asset Market & Microstructure Simulator
Simulates Geometric Brownian Motion with Jump Diffusion (Merton Jump-Diffusion)
and Order Book Depth / Order Flow Imbalance.
"""

import numpy as np
import time
from typing import Dict, List, Any, Optional


class MarketMicrostructureSimulator:
    """
    Simulates high-frequency market ticks, order flow imbalance, and regime shocks.
    """

    def __init__(self, asset: str = "BTC/USDT", base_price: float = 64250.0):
        self.asset = asset
        self.price = base_price
        self.tick_count = 0
        self.mu = 0.0001
        self.sigma = 0.003
        self.jump_prob = 0.04
        self.jump_size = 0.015
        self.active_shock = None

    def inject_macro_shock(self, shock_type: str = "liquidity_crisis"):
        self.active_shock = shock_type

    def clear_shock(self):
        self.active_shock = None

    def tick(self) -> Dict[str, Any]:
        self.tick_count += 1
        t = self.tick_count

        # Base drift and diffusion
        dW = np.random.normal(0, 1)
        drift = self.mu
        vol = self.sigma

        # Apply active shock if any
        if self.active_shock == "liquidity_crisis":
            vol *= 3.5
            drift -= 0.002
        elif self.active_shock == "flash_rally":
            drift += 0.003
            vol *= 2.0

        # Jump diffusion
        jump = 0.0
        if np.random.rand() < self.jump_prob:
            jump = np.random.choice([-1, 1]) * np.random.exponential(self.jump_size)

        ret = drift + vol * dW + jump
        self.price = max(10.0, self.price * (1.0 + ret))

        # Microstructure features
        spread_bps = 1.2 + 8.5 * abs(ret) + (6.0 if self.active_shock else 0.0) + np.random.uniform(0, 0.5)
        ofi = np.tanh(ret / (vol + 1e-6) + np.random.normal(0, 0.3))
        volume = 120.0 + 850.0 * abs(ret) + np.random.exponential(50.0)

        # Microstructure anomaly score (0.0 to 1.0)
        anomaly_z = (abs(ret) / vol) * 0.4 + (spread_bps / 5.0) * 0.3 + abs(ofi) * 0.3
        anomaly_score = float(1.0 / (1.0 + np.exp(-(anomaly_z - 2.2))))

        return {
            "timestamp": time.time(),
            "tick": self.tick_count,
            "asset": self.asset,
            "price": round(float(self.price), 2),
            "return_pct": round(float(ret * 100), 3),
            "spread_bps": round(float(spread_bps), 2),
            "order_flow_imbalance": round(float(ofi), 3),
            "volume_contracts": round(float(volume), 1),
            "realized_volatility_ratio": round(float(vol / self.sigma), 2),
            "anomaly_score": round(anomaly_score, 4),
            "is_anomaly": bool(anomaly_score > 0.65),
            "active_shock": self.active_shock
        }
