"""
Unit Tests for PatchTST Transformer Engine
"""

import pytest
import numpy as np
from core.patch_tst import PatchTSTEngine


def test_patch_tst_forward_forecast():
    """Verify PatchTST generates multi-step forecasts with valid shapes and attention weights."""
    engine = PatchTSTEngine(lookback_len=96, forecast_len=24, patch_len=16, stride=8)
    
    # Synthetic time-series
    t = np.linspace(0, 10, 150)
    series = 100.0 + 10.0 * np.sin(t) + np.random.normal(0, 0.5, len(t))

    res = engine.forecast(series)

    assert len(res["forecast"]) == 24
    assert len(res["lookback"]) == 96
    assert len(res["attention_weights"]) == engine.num_patches
    assert not np.isnan(res["forecast"]).any()
