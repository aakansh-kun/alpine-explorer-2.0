# Alpine Explorer 2.0

**Geospatial Terrain Intelligence, Satellite Observation, Explainable AHP Travel Suitability, and Offline Mountain Navigation**

Alpine Explorer 2.0 is an end-to-end geospatial exploration and environmental decision-support platform. It combines multispectral satellite imagery (PlanetScope 4-band Dove Classic & 8-band SuperDove), a Swin Transformer terrain classifier with physics-based validation, an Analytic Hierarchy Process (AHP) suitability engine backed by 10-year climatological baselines, offline IndexedDB/GPX navigation, and a deterministic safety-hardened field assistant (**Alpine AI**).

---

## Application Architecture

| Surface | Route | Purpose |
| :--- | :--- | :--- |
| **Landing Experience** | `/` | Cinematic entry with `Mountain` / `Forest` visual themes (*Forest is visual future scope only*) |
| **Explore** | `/explore` | Map-first MapLibre GL viewport (`Satellite \| Terrain \| Streets`), floating `Layers` popover, region/scene selector, and out-of-core Terrain Intelligence |
| **Suitability** | `/explore` → *Suitability* | Travel corridor & month evaluation, 3 traveler profiles, 10-year climatology chart, and expandable *Why this score?* scientific breakdown |
| **Navigate** | `/explore` → *Navigate* | Offline IndexedDB GPS breadcrumb recording, WakeLock guidance, and GPX 1.1 export |
| **Alpine AI** | `/explore` → *Alpine AI* | Split map + grounded field assistant using deterministic tool-calling and non-overridable safety guardrails |
| **Scientific Details** | `/explore` → *Scientific Details* | Interactive 10-stage architecture pipeline, model readiness, dataset provenance, limitations, and system telemetry |

---

## Tech Stack

- **Frontend (`frontend/`)**: Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, MapLibre GL, Recharts, TanStack React Query, Zustand
- **Backend (`backend/`)**: FastAPI, Pydantic v2, Pydantic Settings, Uvicorn
- **Scientific & Geospatial Core (`alpine_explorer/`)**: PyTorch, Hugging Face `transformers`, `rasterio`, `pyproj`, `shapely`, `numpy`, `scipy`

---

## Models & Transformer Backbone

### 1. Multispectral Swin Terrain Classifier (`MultispectralSwinTerrainClassifier`)
- **Backbone**: `microsoft/swin-tiny-patch4-window7-224` (Swin-T Vision Transformer, `224×224` patch receptive field)
- **Target Classes (6)**: `forest`, `snow_ice`, `water`, `urban`, `barren`, `cloud`
- **Architectural Modules (`alpine_explorer/core/terrain_classifier.py`)**:
  - `MultispectralInputAdapter` — adapts multispectral / RGB inputs to the Swin-T backbone
  - `SobelEdgeDetector` & `MorphologicalRidgeOverride` — separates sharp snow-covered terrain ridges from flat clouds
  - `DEMPatchEncoder`, `TemporalEmbedding`, & `ElevationAwareGate` — injects elevation and seasonal priors
- **Out-of-Core Sliding-Window Inference (`alpine_explorer/core/geospatial_inference.py`)**:
  - Patch size `224×224`, stride `112` px (50% overlap), symmetric reflective margin padding `112` px
  - 2D **Hann cosine bell window** spatial blending to eliminate tile boundary seamlines
  - Disk-backed memmap accumulation + batched GPU/CPU inference (`batch_size = 16`)
  - Exports Cloud-Optimized GeoTIFFs (COG) with native UTM CRS, embedded 256-color GDAL palette, GeoJSON snow contours (`> 100 m²`), and Slippy map tiles

### 2. Physics & Observation Baselines
- **Spectral Physics (`spectral_physics_v1`)**: Deterministic multispectral index & elevation-gated classification
- **UDM2 Observation (`udm2_observation_v1`)**: Planet 8-band Usable Data Mask quality auditing (strictly excluded from neural network inputs)

---

## Core Mathematical Formulae

### 1. Dynamic Focal Loss with Hard Negative Mining (`alpine_explorer/core/loss.py`)
Addresses class imbalance and **Type-B errors** (topographic shadow or barren/urban terrain confidently misclassified as cloud):

$$\mathcal{L}_{\text{DF}}(p_t) = -\alpha_t (1 - p_t)^{\gamma} \log(p_t) \cdot w_{\text{edge}} \cdot w_{\text{HNM}}$$

- **Focusing parameter**: $\gamma = 2.0$
- **Sobel Edge Boost**: `edge_boost = 1.5` applied to the `snow_ice` weight when mean Sobel gradient $> 0.15$
- **Hard Negative Mining (HNM)**: `hnm_penalty = 5.0` when ground truth is barren/urban, $p_{\text{cloud}} > 0.5$, and Sobel gradient confirms sharp terrain geometry (`hnm_require_sobel = True`)

### 2. Calibrated Probability & Normalized Shannon Entropy (`geospatial_inference.py`)
- **Temperature Scaling**:
  $$p_c = \frac{\exp(z_c / T^*)}{\sum_{j=1}^{6} \exp(z_j / T^*)}, \quad T^* = 2.3315$$
- **Priority Snow Threshold Rule**: Classifies pixel as `snow_ice` when $p_{\text{snow}} \ge \tau^*$ ($\tau^* = 0.34$).
- **Normalized Shannon Entropy** (pixel-level uncertainty bounded in $[0, 1]$):
  $$H_{\text{norm}}(p) = -\frac{1}{\log_2(6)} \sum_{c=1}^{6} p_c \log_2(p_c)$$

### 3. Spectral Snow & Cloud Gating (`alpine_explorer/config.py`)
- **Composite Snow Score**: Combines Green–NIR (`0.6`) and Green–RedEdge (`0.4`) normalized differences with `FINAL_SNOW_THRESHOLD = -0.05`, `BRIGHTNESS_THRESHOLD = 0.35`, `NDVI_THRESHOLD = 0.30`.
- **Cloud Gate**: `CLOUD_BRIGHTNESS_THRESH = 0.30`, `CLOUD_FLATNESS_THRESH = 0.08`, `CLOUD_NDVI_UPPER = 0.22`, `MAX_CLOUD_FRACTION = 0.70` (returns `DATA_INSUFFICIENT` above 70% cloud cover).
- **Elevation-Aware Gate**: `ELEVATION_THRESHOLD = 1800 m` (`60%` penalty reduction above threshold), `RIDGE_ELEVATION_CONTOUR = 2050 m`, `RIDGE_SOBEL_THRESHOLD = 0.15`.

### 4. Analytic Hierarchy Process (AHP) Suitability Engine (`ahp_engine.py`, `suitability_engine.py`)
Evaluates 4 criteria — **`terrain`**, **`weather`**, **`road`**, **`climate`** — across 3 precalibrated traveler profiles (`CASUAL_TOURIST`, `HIGH_ALTITUDE_TREKKER`, `EMERGENCY_TRANSPORT`) plus `CUSTOM`:

- **Priority Vector**: Principal eigenvector $w$ of the $4 \times 4$ pairwise comparison matrix $A w = \lambda_{\max} w$
- **Saaty Consistency Ratio (CR) Gate**:
  $$CI = \frac{\lambda_{\max} - n}{n - 1}, \quad CR = \frac{CI}{RI_4} < 0.10 \quad (n = 4,\; RI_4 = 0.90)$$
- **Sensitivity Gradients**: Analytical $\frac{\partial S}{\partial w_i}$ and tipping-point margins showing how close a corridor is to changing verdict (`SAFE` / `CAUTION` / `HAZARDOUS`)
- **Safety Hardening**: Uncertainty & cloud deductions plus **non-overridable acute hazard clamps** (e.g., closed mountain passes or extreme avalanche/blizzard risk clamp the final score $\le 20.0$).

---

## Hyperparameter Tuning & Training Controls

| Parameter | Value | Role |
| :--- | :--- | :--- |
| Learning Rate (`--lr`) | `1e-4` | Fine-tuning Swin-T head (`train.py`) |
| Epochs (`--epochs`) | `30` | Training schedule |
| Temperature $T^*$ | `2.3315` | Post-hoc logit calibration |
| Snow Threshold $\tau^*$ | `0.34` | Snow recall/precision operating point |
| Focal $\gamma$ | `2.0` | Hard-example focusing |
| HNM Penalty | `5.0` | Penalizes shadow-as-cloud errors |
| Edge Boost | `1.5` | Boosts snow weight on sharp ridges (`Sobel > 0.15`) |
| Window / Stride | `224×224` / `112` | 50% Hann-blended sliding inference |

---

## Dataset, Provenance & Scientific Limitations

- **Satellite Registry (Phase 1)**: 17 PlanetScope Dove Classic (4-band) composites + 9 SuperDove (8-band) strips across **Manali**, **Munsyari**, **Darjeeling**, and **Ooty** with WGS84 bounds and SHA256 provenance.
- **Ground Truth & Splits**: **562 harmonized reviews** (**156 locked test samples**) using $\ge 2.0\text{ km}$ spatial-buffer splits to prevent spatial leakage (Manali March quarantined).
- **10-Year Climatology**: Monthly $\mu \pm 1\sigma$ temperature, precipitation, snow likelihood, and wind baselines for AHP corridors (`Manali`, `Solang_Valley`, `Rohtang_Pass`, `Leh_Manali_Corridor`).

### Honest Scientific Status
- **Phase 6.4 Swin Checkpoint (`EXPERIMENTAL`)**: `34.62%` accuracy, `0.1326` Macro-F1, `10.59%` snow precision, `90.00%` snow recall (exhibits snow-class dominance).
- **6-Class Training (`BLOCKED`)**: Halted by `LabelSufficiencyGate` (only 2 classes have sufficient verified training samples).
- **Advisory Only**: Suitability outputs are advisory only; Alpine AI cannot override closed passes or acute hazard clamps.

---

## Quick Setup Guide

### 1. Prerequisites
- **Python 3.11+**
- **Node.js 18+** & **npm**

### 2. Backend Setup (FastAPI on port `8000`)
From the repository root (`Alpine-2.0/`):

```powershell
# Create and activate virtual environment
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install scientific & API dependencies
pip install -r alpine_explorer/requirements.txt
pip install fastapi pydantic-settings pyproj shapely

# Start the FastAPI server
python -m uvicorn backend.app.main:app --reload --port 8000
```

Verify backend health at `http://127.0.0.1:8000/api/v1/health` (interactive OpenAPI docs at `http://127.0.0.1:8000/docs`).

### 3. Frontend Setup (Next.js on port `3000`)
In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:3000** in your browser:
1. Explore the landing page (`Mountain` / `Forest` visual theme toggle).
2. Click **Launch App** or **Analyze Terrain →** to enter `/explore`.

### 4. Running Tests & Checks
```powershell
# Backend & scientific unit tests (from Alpine-2.0/)
pytest

# Frontend TypeScript & production build (from Alpine-2.0/frontend/)
npm run typecheck
npm run build
```
