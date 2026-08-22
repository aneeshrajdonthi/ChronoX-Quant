"""
Hidden Markov Model (HMM) & Regime Detection Engine
Implements Gaussian HMM for unsupervised market microstructure & telemetry regime switching.
States:
- State 0: Steady Mean-Reverting (Low Volatility)
- State 1: Trending Directional Momentum
- State 2: High-Entropy Volatility Spike / Regime Shock
"""

import numpy as np
from scipy.stats import norm
from typing import Dict, List, Tuple, Any, Optional


class GaussianHMMRegimeDetector:
    """
    Gaussian Hidden Markov Model for Unsupervised Market / Telemetry Regime Classification.
    Computes emission likelihoods, Forward-Backward state posteriors, and Viterbi optimal path.
    """

    def __init__(self, n_states: int = 3, max_iter: int = 30):
        self.n_states = n_states
        self.max_iter = max_iter
        
        # State labels
        self.state_labels = {
            0: {"name": "Low-Volatility Drift", "color": "#10b981", "type": "STABLE"},
            1: {"name": "Directional Momentum", "color": "#06b6d4", "type": "TRENDING"},
            2: {"name": "High-Entropy Volatility Spike", "color": "#f43f5e", "type": "CRITICAL"}
        }

        # Initialize Transition Matrix A, Means mu, Variances sigma2, and Initial Pi
        self.pi = np.array([0.6, 0.3, 0.1])
        self.A = np.array([
            [0.88, 0.09, 0.03],
            [0.10, 0.85, 0.05],
            [0.15, 0.15, 0.70]
        ])
        self.means = np.array([0.0, 0.05, -0.02])
        self.variances = np.array([0.005, 0.025, 0.095])

    def fit(self, returns_or_diffs: np.ndarray) -> Dict[str, Any]:
        """
        Fits Gaussian HMM using Expectation-Maximization (EM / Baum-Welch algorithm).
        """
        X = np.asarray(returns_or_diffs, dtype=float)
        T = len(X)
        if T < 20:
            return self.get_summary()

        # Sort initial parameters based on sample quantiles
        std_all = np.std(X)
        self.means = np.array([0.0, float(np.mean(X[X > 0])), float(np.mean(X[X < 0]))])
        self.variances = np.array([std_all * 0.4, std_all * 1.2, std_all * 2.8]) ** 2

        for _ in range(self.max_iter):
            # 1. Compute Emission Probabilities B(x_t)
            B = np.zeros((T, self.n_states))
            for k in range(self.n_states):
                sd = max(np.sqrt(self.variances[k]), 1e-4)
                B[:, k] = norm.pdf(X, loc=self.means[k], scale=sd) + 1e-12

            # 2. Forward Pass (Alpha)
            alpha = np.zeros((T, self.n_states))
            alpha[0] = self.pi * B[0]
            alpha[0] /= np.sum(alpha[0])

            for t in range(1, T):
                alpha[t] = (alpha[t - 1] @ self.A) * B[t]
                c_t = np.sum(alpha[t])
                if c_t > 0:
                    alpha[t] /= c_t

            # 3. Backward Pass (Beta)
            beta = np.zeros((T, self.n_states))
            beta[-1] = 1.0
            for t in range(T - 2, -1, -1):
                beta[t] = self.A @ (B[t + 1] * beta[t + 1])
                c_t = np.sum(beta[t])
                if c_t > 0:
                    beta[t] /= c_t

            # 4. Posterior State Probabilities (Gamma)
            gamma = alpha * beta
            gamma_sum = np.sum(gamma, axis=1, keepdims=True)
            gamma_sum[gamma_sum == 0] = 1.0
            gamma = gamma / gamma_sum

            # 5. M-Step: Update Means and Variances
            for k in range(self.n_states):
                w_k = gamma[:, k]
                denom = np.sum(w_k)
                if denom > 1e-6:
                    self.means[k] = np.sum(w_k * X) / denom
                    self.variances[k] = max(np.sum(w_k * (X - self.means[k]) ** 2) / denom, 1e-5)

        return self.get_summary()

    def predict_regimes(self, X: np.ndarray) -> List[Dict[str, Any]]:
        """
        Viterbi algorithm to decode the single most likely hidden regime path.
        """
        X = np.asarray(X, dtype=float)
        T = len(X)
        
        B = np.zeros((T, self.n_states))
        for k in range(self.n_states):
            sd = max(np.sqrt(self.variances[k]), 1e-4)
            B[:, k] = norm.pdf(X, loc=self.means[k], scale=sd) + 1e-12

        viterbi = np.zeros((T, self.n_states))
        backpointer = np.zeros((T, self.n_states), dtype=int)

        viterbi[0] = np.log(self.pi + 1e-12) + np.log(B[0])

        for t in range(1, T):
            for k in range(self.n_states):
                probs = viterbi[t - 1] + np.log(self.A[:, k] + 1e-12)
                best_prev = np.argmax(probs)
                backpointer[t, k] = best_prev
                viterbi[t, k] = probs[best_prev] + np.log(B[t, k])

        # Backtrack
        path = np.zeros(T, dtype=int)
        path[-1] = np.argmax(viterbi[-1])
        for t in range(T - 2, -1, -1):
            path[t] = backpointer[t + 1, path[t + 1]]

        results = []
        for t in range(T):
            state_id = int(path[t])
            meta = self.state_labels[state_id]
            results.append({
                "step": t,
                "state_id": state_id,
                "regime_name": meta["name"],
                "regime_type": meta["type"],
                "color": meta["color"],
                "volatility_sd": round(float(np.sqrt(self.variances[state_id])), 4)
            })

        return results

    def get_summary(self) -> Dict[str, Any]:
        return {
            "transition_matrix": self.A.tolist(),
            "state_means": [round(float(m), 4) for m in self.means],
            "state_volatilities": [round(float(np.sqrt(v)), 4) for v in self.variances],
            "stationary_distribution": [round(float(p), 3) for p in self.pi],
            "state_metadata": self.state_labels
        }
