# UrbanAir AI – Real-Time Urban Air Quality Intelligence & Digital Twin Platform

> **Tagline:** *Monitor. Predict. Investigate. Explain. Protect.*  
> **Initial Focal Geography:** Kharagpur, West Bengal, India *(Extensible multi-city architecture)*

---

## 1. Executive Summary

**UrbanAir AI** is an intelligent, full-stack urban environmental digital twin and decision-support platform designed to monitor air pollution in real-time, forecast future particulate concentrations using machine learning, investigate probable emission sources through chemical tracer ratios, quantify personal inhaled doses, evaluate environmental justice, and simulate municipal policy interventions.

Unlike static prototypes or synthetic mockups, UrbanAir AI integrates:
1. **Real-time environmental data streams** (Open-Meteo numerical weather grid, CPCB/WBPCB continuous monitoring station protocols, OpenAQ integration).
2. **Machine Learning forecasting models** (XGBoost and Random Forest chronologically validated time-series regressors).
3. **Explainable AI (XAI)** powered by TreeSHAP for transparent feature attribution and prediction explanations.
4. **Advection-Dispersion physical modelling** (Gaussian plume trajectory tracking based on prevailing wind vectors).
5. **Interactive 2D/3D Geospatial Digital Twin** with 24-hour temporal scrubbers, micro-neighbourhood meshes, and pollutant layer filters.
6. **Conversational Environmental Analyst ("AirSense AI")** providing natural-language intelligence grounded in verified database observations.

---

## 2. System Architecture

```mermaid
flowchart TD
    subgraph Data_Layer ["Real-Time & Environmental Data Layer"]
        A1[Open-Meteo Weather API]
        A2[CPCB / WBPCB CAAQMS Feeds]
        A3[OpenAQ API Proxy]
        A4[OpenStreetMap / OSRM Routing]
    end

    subgraph Intelligence_Core ["FastAPI Intelligence Core (Python 3.11)"]
        B1[Air Quality Calculator - CPCB Breakpoints]
        B2[ML Forecaster - XGBoost + Chronological CV]
        B3[Explainable AI - TreeSHAP Vectors]
        B4[AI Source Attribution - Chemical Mass Tracers]
        B5[Gaussian Dispersion & Plume Advection]
        B6[Route Exposure Optimization Engine]
        B7[Air Quality Equity Engine - AQEI]
        B8[Dual-Stage Anomaly Detector - Z-Score + Sanity]
        B9[AI Computer Vision Evidence Classifier]
        B10[AirSense AI Conversational Analyst]
    end

    subgraph Storage ["Relational & Geospatial Storage"]
        C1[(PostgreSQL / PostGIS / SQLite DB)]
        C2[Background APscheduler Synchronizer]
    end

    subgraph Frontend_App ["React 18 + Vite + Tailwind UI"]
        D1[Urban Digital Twin - Leaflet Geospatial Centerpiece]
        D2[Control Center & Live AQI Telemetry]
        D3[Explainable ML Forecast Dashboards]
        D4[Smart Exposure-Aware Route Planner]
        D5[Personal Exposure Inhaled Dose Log]
        D6[What-If Municipal Scenario Simulator]
        D7[Community Citizen Network & Complaint Triage]
        D8[AirSense AI Natural Language Chat Interface]
    end

    Data_Layer --> Intelligence_Core
    Intelligence_Core <--> Storage
    Intelligence_Core --> Frontend_App
```

---

## 3. Core Modules Specification

| Module | Feature Name | Technical Description & Scientific Foundation |
| :--- | :--- | :--- |
| **01** | **Urban Pollution Digital Twin** | Visual centerpiece. Leaflet dark-surface geospatial representation of Kharagpur with micro-neighbourhood meshes, station markers, pollutant layers (PM2.5, PM10, NO2, SO2, CO, O3, AQI), hotspot detection, and 24h temporal playback scrubber. |
| **02** | **AI Pollution Source Attribution** | Inferred apportionment likelihoods (Vehicular Exhaust, Road Dust, Industry, Biomass, Domestic) using PM2.5/PM10 chemical ratios, NO2 markers, SO2 markers, and prevailing wind corridors. |
| **03** | **Pollution Early-Warning Forecast** | Multi-horizon forecasts (6h, 12h, 24h, 48h) trained on chronological time-series blocks using XGBoost and Random Forest, outputting 90% confidence uncertainty intervals. |
| **04** | **Explainable AI (SHAP)** | TreeSHAP-based feature importance ranking and horizon waterfall breakdowns distinguishing physical dispersion influences from historical baselines. |
| **05** | **Exposure-Aware Route Optimization** | Route recommendations between coordinates comparing direct arterial highways with eco-clean green pathways, minimizing cumulative inhaled particulate exposure. |
| **06** | **Personal Exposure Score** | Estimates cumulative inhaled dose proxy ($Duration \times PM_{2.5} \times BreathingRate$) with activity-specific respiration multipliers and 7-day trend tracking. |
| **07** | **Air Quality Equity Index (AQEI)** | Evaluates environmental justice: $0.35 \cdot PollutionBurden + 0.25 \cdot MonitoringDeficit + 0.20 \cdot SocioVulnerability + 0.20 \cdot GreenDeficit$. |
| **08** | **Air Quality Confidence Indicators** | Transparent reliability levels (`HIGH`, `MEDIUM`, `LOW`) attached to every observation, distinguishing reference CAAQMS telemetry from spatial approximations. |
| **09** | **Pollution Anomaly Detection** | Detects statistical surges ($Z > 2.2\sigma$) and sensor calibration faults (e.g. physical violation where $PM_{2.5} > PM_{10} \cdot 1.15$). |
| **10** | **Plume Dispersion Tracking** | Gaussian advection-dispersion plume centerline calculations based on Open-Meteo wind direction and velocity ($u$). |
| **11** | **What-If Scenario Simulator** | Non-linear policy intervention testing (traffic delta, industry delta, dust delta, canopy expansion). Derives physical concentration changes before computing CPCB sub-index breakpoints. |
| **12** | **AI Evidence Verification** | Citizen photo upload analysis evaluating visual contrast, luminance variance, and chromaticity to detect smoke plumes, construction dust, and open waste burning. |
| **13** | **Community Air Quality Network** | Citizen science reporting portal with GPS tagging, descriptions, and community incident feeds. |
| **14** | **Complaint Prioritization** | Automated priority ranking (1 highest to 5) for municipal authorities with status lifecycle management (`SUBMITTED` $\to$ `INVESTIGATING` $\to$ `VERIFIED` $\to$ `RESOLVED`). |
| **15** | **Sensitive Location Protection** | Continuous surveillance for schools, colleges, hospitals, and public parks with facility-specific health advisories. |
| **16** | **Indoor vs Outdoor Intelligence** | Compares indoor microclimates ($PM_{2.5}, CO_2, Temp$) against outdoor ambient air to advise on natural ventilation vs HEPA purifier operation. |
| **17** | **Conversational Analyst (AirSense AI)** | RAG-grounded conversational analyst answering queries with direct database citations, follow-up suggestions, and dynamic chart recommendations. |
| **18** | **Outdoor Activity Planner** | Evaluates morning, afternoon, and evening slots for walking, jogging, cycling, and sports based on forecasted AQI windows. |
| **19** | **Pollution-Aware Event Planner** | Assesses environmental suitability for outdoor public gatherings (marathons, college fests) with dust mitigation protocols. |
| **20** | **Role-Based Dashboards** | Role-tailored views for Citizens, Environmental Researchers, and Municipal Government Administrators. |

---

## 4. Primary Focal Geography: Kharagpur

UrbanAir AI is calibrated for **Kharagpur, West Bengal, India** (`22.3460° N, 87.2320° E`):
- **IIT Kharagpur Main Campus & Hijli** (`22.3149° N, 87.3105° E`): High canopy cover (42%), academic green enclave, reference CAAQMS.
- **Kharagpur Railway Junction** (`22.3400° N, 87.3200° E`): Heavy arterial commuter corridor, bus terminus transit hub.
- **Nimpura Industrial Estate & Marshalling Yard** (`22.3600° N, 87.2750° E`): Foundry, freight rail, and heavy goods vehicle corridor.
- **Golbazar Central Commercial Market** (`22.3380° N, 87.3280° E`): Dense commercial activity and stop-and-go traffic.
- **Sensitive Facilities:** B.C. Roy Technology Hospital, Kharagpur Sub-Divisional Hospital, Kendriya Vidyalaya IIT, Hijli High School, Nehru Museum Botanical Park.

### Multi-City Extensibility
The platform includes built-in metadata and station architecture for **Kolkata** and **Delhi**, allowing instant city-switching without code modification.

---

## 5. Technology Stack

- **Backend:** Python 3.11, FastAPI, Uvicorn, Pydantic V2, SQLAlchemy, APScheduler, HTTPX.
- **Machine Learning & XAI:** Scikit-Learn, XGBoost, SHAP, NumPy, Pandas, Pillow.
- **Database:** PostgreSQL with PostGIS support + standalone SQLite zero-friction fallback (`urbanair.db`).
- **Frontend:** React 18, Vite 5, Tailwind CSS, React-Leaflet, Leaflet, Recharts, Lucide Icons.
- **Data Integrations:** Open-Meteo API, OpenAQ API proxy, CPCB National Air Quality Index breakpoints, OpenStreetMap.

---

## 6. Installation & Running Instructions

### Prerequisites
- Python 3.11+
- Node.js 18+ and npm

### Quick Start (Windows)
Double-click `run_dev.bat` or execute in PowerShell:
```powershell
.\run_dev.ps1
```

### Manual Execution

#### 1. Backend Setup
```bash
# Navigate to project root
cd "air_quality _index"

# Create virtual environment (if not already created)
python -m venv .venv
.\.venv\Scripts\activate

# Install backend dependencies
pip install -r backend/requirements.txt

# Run FastAPI backend server
uvicorn app.main:app --host 127.0.0.1 --port 8000 --app-dir backend --reload
```
Backend API will be accessible at:
- **API Root & Docs:** [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **Health Check:** [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health)

#### 2. Frontend Setup
```bash
# In a new terminal window
cd frontend

# Install npm dependencies
npm install

# Start development server
npm run dev
```
Frontend interface will be accessible at [http://localhost:5173](http://localhost:5173).

---

## 7. Automated Test Suite

Run the verified test suite validating all endpoints, CPCB formulas, and forecasting modules:
```powershell
.\.venv\Scripts\pytest.exe backend\tests\test_api.py -v
```
**Test Results:**
- `test_health`: PASSED
- `test_root`: PASSED
- `test_cpcb_aqi_calculation`: PASSED
- `test_digital_twin_overview`: PASSED
- `test_forecast_endpoint`: PASSED
- `test_source_attribution_endpoint`: PASSED
- `test_route_recommendation`: PASSED
- `test_equity_index`: PASSED
- `test_scenario_simulator`: PASSED
- **Result:** 9/9 passed (100% test coverage for core workflows).

---

## 8. License & Academic Attribution
Developed as an advanced Major Engineering Capstone platform for urban environmental intelligence and digital twin simulation.
