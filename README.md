<div align="center">

# ⚡ ChronoX Quant (v1.0 OS)

### Deep Time-Series Transformer Forecasting & Regime-Aware Anomaly Engine

[![Python 3.12](https://img.shields.io/badge/Python-3.12-3776AB.svg?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.110.0-009688.svg?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React 18](https://img.shields.io/badge/React-18.2-61DAFB.svg?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Polars](https://img.shields.io/badge/Polars-0.20-CD792C.svg?style=for-the-badge&logo=polars&logoColor=white)](https://pola.rs/)
[![License: MIT](https://img.shields.io/badge/License-MIT-06b6d4.svg?style=for-the-badge)](LICENSE)

<p align="center">
  <b>ChronoX Quant</b> is an open-source quantitative time-series intelligence platform. Built with channel-independent <b>PatchTST Transformers</b>, <b>Adaptive Conformal Inference</b> multi-step forecast tunnels, <b>Hidden Markov Models (HMM)</b> regime switching, and <b>Temporal SHAP</b> microstructural feature attributions, served through a FastAPI + WebSocket backend.
</p>

</div>

---

## 🏗️ System Architecture

```
                                  +-------------------------------------------------------+
                                  |         High-Frequency Multi-Asset Feed Simulator     |
                                  |            (BTC/USDT Order Book & Microstructure)     |
                                  +---------------------------+---------------------------+
                                                              |
                                               (Vectorized Pipeline via Polars)
                                                              v
                 +-----------------------------------------------------------------------------------------+
                 |                                  ChronoX Quant Core Engine                              |
                 |                                                                                         |
                 |  1. PatchTST Transformer Engine        2. Adaptive Conformal Inference (ACI)            |
                 |     Channel-Independent tokenization      Multi-step forecast tunnels:                  |
                 |     L=96 -> P=16, S=8 + RevIN Norm        P(Y_{t+h} in [y_hat - q, y_hat + q]) >= 95%   |
                 |                                                                                         |
                 |  3. Gaussian HMM Regime Classifier    4. Temporal SHAP Explanations                     |
                 |     Baum-Welch EM + Viterbi decoding     Additive Shapley feature attributions:         |
                 |     States: Low-Vol, Trend, Shock        sum(phi_i) = f(x) - E[f(x)]                    |
                 +--------------------------------------------+--------------------------------------------+
                                                              |
                                            (Sub-2ms Low Latency REST & WebSockets)
                                                              v
                                  +-------------------------------------------------------+
                                  |             Obsidian Quant Trading Console            |
                                  |  - Interactive Multi-Step Conformal Forecast Chart    |
                                  |  - 3x3 HMM Transition Matrix Heatmap & Regime HUD     |
                                  |  - Temporal SHAP Waterfall & Driver Attributions      |
                                  |  - Microstructure Anomaly Radar & Shock Simulator     |
                                  |  - P50/P95/P99 Microsecond Latency Benchmark HUD      |
                                  +-------------------------------------------------------+
```

---

## 🔬 Mathematical Formulations

### 1. Patch Time-Series Transformer (PatchTST)
Transforms a continuous 1D univariate sequence $x_{1:L}$ into $N$ overlapping patches:
$$N = \left\lfloor \frac{L - P}{S} \right\rfloor + 1$$
Where $P=16$ is patch length, $S=8$ is stride. Patches are linearly projected into $d_{\text{model}}$ space with learnable positional embeddings:
$$\mathbf{h}_p = \mathbf{x}_p \mathbf{W}_{\text{patch}} + \mathbf{E}_{\text{pos}}$$
Multi-Head Scaled Dot-Product Attention captures long-range inter-patch dependencies:
$$\text{Attention}(\mathbf{Q}, \mathbf{K}, \mathbf{V}) = \text{softmax}\left(\frac{\mathbf{Q}\mathbf{K}^T}{\sqrt{d_k}}\right)\mathbf{V}$$

### 2. Adaptive Conformal Inference (ACI)
Maintains finite-sample coverage across non-stationary regimes by dynamically adapting the effective miscoverage parameter $\alpha_t$:
$$\alpha_{t+1} = \alpha_t + \gamma \left(\alpha_{\text{target}} - \text{err}_t\right)$$
Where $\text{err}_t = \mathbb{I}(Y_t \notin C_t(\alpha_t))$. The multi-step horizon expansion scales with:
$$\text{Radius}(h) = \hat{q}_{1-\alpha} \cdot \sqrt{1 + \beta \cdot h}$$

### 3. Gaussian Hidden Markov Model (HMM)
Models latent market volatility states $S_t \in \{0, 1, 2\}$ using Gaussian emission likelihoods:
$$b_k(x_t) = \frac{1}{\sqrt{2\pi\sigma_k^2}} \exp\left(-\frac{(x_t - \mu_k)^2}{2\sigma_k^2}\right)$$
State transition probabilities $A_{ij} = \mathbb{P}(S_t = j \mid S_{t-1} = i)$ are fitted via Baum-Welch Expectation-Maximization, with the globally optimal state sequence decoded via the Viterbi algorithm:
$$V_{t}(k) = \max_j \left(V_{t-1}(j) \cdot A_{jk}\right) \cdot b_k(x_t)$$

---

## ⚡ Quickstart

### 1. Run via Docker Compose
```bash
docker-compose up --build
```
* **Trading Terminal UI:** `http://localhost:5176`
* **FastAPI Backend API Docs:** `http://localhost:8001/docs`

---

### 2. Local Setup

#### Backend Setup
```bash
cd backend
# Windows:
..\..\causaltrace-ai\backend\.venv\Scripts\activate
# Linux/macOS:
source ../../causaltrace-ai/backend/.venv/bin/activate

pip install -r requirements.txt
python -m pytest tests/ -v
uvicorn main:app --reload --port 8001
```

#### Frontend Setup
```bash
cd ../frontend
npm install
npm run dev
```
Open `http://localhost:5176` in your browser.

---

## 📝 Implementation notes and limitations

- **Data is synthetic.** `backend/core/market_stream.py` simulates a BTC/USDT order-book feed; no live exchange data is used.
- **PatchTST is a NumPy reference implementation of the forward pass** (patching, RevIN, self-attention, linear head) with fixed, randomly initialised weights. There is no training loop yet, so its forecasts are not meaningful; it exists to demonstrate the architecture and to feed the conformal and SHAP components.
- **The HMM regime detector is fitted** (Baum-Welch EM + Viterbi) on the simulated returns, and the conformal and Shapley components are exercised by the tests below.
- Next step: train PatchTST in PyTorch on real OHLCV data and report MAE/MAPE against a naive and an ARIMA baseline.

## 🧪 Benchmark & Test Verification

```bash
cd backend
python -m pytest tests/ -v
```
Verified Test Coverage:
* `test_patch_tst.py`: Forward pass tensor validation, patchification, and RevIN normalization.
* `test_quant_suite.py`: Multi-step conformal forecast tunnel enclosure, HMM EM fitting & Viterbi decoding, and Shapley additive efficiency $\sum \phi_i = \Delta$.

---

## 👤 Author

**Aneesh Raj Donthi**  
* **Role**: AI Engineer @ Tata Electronics | NIT Warangal '25  
* **LinkedIn**: [Aneesh Raj Donthi](https://www.linkedin.com/in/aneeshrajdonthi)  
* **GitHub**: [@aneeshrajdonthi](https://github.com/aneeshrajdonthi)  
* **Portfolio**: [freelanceportfolio-teal.vercel.app](https://freelanceportfolio-teal.vercel.app/)  
