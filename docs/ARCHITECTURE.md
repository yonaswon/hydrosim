# Hydrology Simulation Platform — Architecture

## Overview

The Hydrology Simulation Platform is a full-stack web application that replicates core functionality of scientific hydrology tools (HEC-HMS, SWMM, SWAT). It provides four established hydrological simulation models accessible through a React frontend backed by a Django REST API.

---

## System Architecture

The system follows a three-tier architecture:

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser (SPA)                        │
│  React 18 + Vite │ Recharts │ Tailwind CSS │ Axios + JWT   │
└────────────────────────────┬────────────────────────────────┘
                             │ HTTPS / REST JSON
┌────────────────────────────▼────────────────────────────────┐
│                    Django 4.2 Backend                       │
│  Django REST Framework │ SimpleJWT │ drf-spectacular        │
│  ┌──────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  users/  │  │ sessions_app/│  │        core/         │  │
│  │  Auth    │  │  CRUD+Export │  │  Simulation Engine   │  │
│  └──────────┘  └──────────────┘  └──────────────────────┘  │
└────────────────────────────┬────────────────────────────────┘
                             │ psycopg2
┌────────────────────────────▼────────────────────────────────┐
│              PostgreSQL (prod) / SQLite (dev)               │
└─────────────────────────────────────────────────────────────┘
```

---

## Deployment Topology

```
┌──────────────────────────────────────────────────────────┐
│  docker-compose                                          │
│  ┌──────────┐   ┌──────────────┐   ┌──────────────────┐ │
│  │ postgres │   │   backend    │   │  nginx (frontend) │ │
│  │  :5432   │◄──│  Django :8000│   │      :80         │ │
│  └──────────┘   └──────────────┘   └──────────────────┘ │
└──────────────────────────────────────────────────────────┘
```

---

## Component Responsibilities

### Backend

#### `core/` — Simulation Engine

The simulation engine is the heart of the backend. Each model is a standalone Python class with a `run(params: dict) -> dict` interface.

```
core/
  __init__.py          # exports SimulationRunner
  models_sim/
    scs_cn.py          # SCSCurveNumberModel
    green_ampt.py      # GreenAmptModel
    mannings.py        # ManningsModel
    water_balance.py   # WaterBalanceModel
  runner.py            # SimulationRunner orchestrator
  serializers_sim.py   # Parameter validation (DRF serializers)
  presets.py           # Named preset lookup tables
  tests/               # Unit and property-based tests
```

Each model class exposes:
- `run(params: dict) -> dict` — executes the model, returns results
- `validate(params: dict) -> None` — raises `ValidationError` on bad input
- `pretty_print(result: dict) -> str` — human-readable summary

**SimulationRunner** (`core/runner.py`) orchestrates all four models:
1. Accepts a unified parameter dict with `scs_cn`, `green_ampt`, `mannings`, `water_balance` sub-dicts
2. Executes each model, recording execution time in milliseconds
3. On first validation error, halts and returns an error dict with the failing model name
4. Returns aggregated results with `execution_times_ms`

#### `users/` — Authentication

Extends Django's `AbstractUser`. Provides:
- `POST /api/auth/register/` — user registration, returns JWT pair
- `POST /api/auth/token/` — obtain JWT pair (SimpleJWT)
- `POST /api/auth/token/refresh/` — refresh access token

#### `sessions_app/` — Session and Preset Management

```
sessions_app/
  models.py      # SimulationSession, SimulationPreset
  views.py       # SessionViewSet, PresetViewSet, SimulateView, ExportView
  serializers.py
  urls.py
  export.py      # CSV and JSON export logic
  management/
    commands/
      seed_presets.py  # Seeds 5+ public presets
```

**SimulationSession** stores:
- User FK, name (unique per user), status (pending/running/completed/failed)
- `parameters` JSONField — full simulation input
- `results` JSONField — full simulation output (nullable)

**SimulateView** (`POST /api/simulate/`):
1. Validates parameters via DRF serializers
2. Runs `SimulationRunner`
3. Persists `SimulationSession` with status `completed` or `failed`
4. Returns full result

### Frontend

```
frontend/src/
  pages/           # Route-level page components
  components/
    auth/          # ProtectedRoute
    layout/        # Navbar, Sidebar
    simulation/    # ParameterPanel, ModelTab, PresetLoader
    charts/        # RunoffChart, InfiltrationChart, SoilMoistureChart,
                   # HydrographChart, WatershedCanvas
    results/       # ResultsPanel, ExportButtons
    ui/            # SkeletonCard, WaveProgressBar, DualSliderInput
  hooks/           # useAuth, useSimulation, useSessions
  api/             # client (Axios+JWT), auth, simulate, sessions, presets
  utils/           # export (JSZip), formatters
```

---

## Data Flow

### Simulation Request Flow

1. User fills in `ParameterPanel` (four tabs: SCS-CN, Green-Ampt, Manning's, Water Balance)
2. Clicks "Run Simulation" → `POST /api/simulate/` with full parameter dict
3. Django validates parameters via DRF serializers (returns 400 on error)
4. `SimulateView` calls `SimulationRunner.run(params)`
5. Runner dispatches to each model's `run()` method, recording execution time
6. Results aggregated and persisted as `SimulationSession` (status: completed)
7. Full result JSON returned to frontend
8. Frontend renders charts: `RunoffChart`, `InfiltrationChart`, `SoilMoistureChart`, `HydrographChart`
9. `WatershedCanvas` animates based on results

### Authentication Flow

1. User submits login form → `POST /api/auth/token/`
2. Backend returns `{ access, refresh }` JWT pair
3. Frontend stores tokens in `localStorage`
4. Axios request interceptor attaches `Authorization: Bearer <access>` to all requests
5. On 401, response interceptor uses refresh token to obtain new access token
6. On refresh failure, user is redirected to `/login`

### Export Flow

1. User clicks "Export CSV" or "Export JSON" on `ResultsPanel`
2. Frontend calls `GET /api/sessions/{id}/export/?format=csv|json`
3. Backend checks session status — returns 400 if not `completed`
4. CSV: rows with columns `time_step, model, parameter, value, unit`
5. JSON: full nested result structure
6. Browser downloads the file

---

## API Endpoint Summary

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register/` | No | User registration |
| POST | `/api/auth/token/` | No | Obtain JWT pair |
| POST | `/api/auth/token/refresh/` | No | Refresh access token |
| POST | `/api/simulate/` | Yes | Run simulation, persist session |
| GET/POST | `/api/sessions/` | Yes | List / create sessions |
| GET/PUT/DELETE | `/api/sessions/{id}/` | Yes | Retrieve / update / delete session |
| GET | `/api/sessions/{id}/export/` | Yes | Export results (CSV or JSON) |
| GET | `/api/presets/` | Yes | List public + user presets |
| GET | `/api/docs/` | No | OpenAPI docs (drf-spectacular) |

---

## Simulation Models

### SCS Curve Number (SCS-CN)

Computes surface runoff volume from precipitation and soil/land-use characteristics.

- **Equation**: `Q = (P - 0.2S)² / (P + 0.8S)` where `S = (1000/CN) - 10`
- **Inputs**: CN ∈ [30, 100], P ≥ 0, unit ∈ {inches, mm}
- **Output**: Q (runoff depth), S (potential maximum retention)

### Green-Ampt Infiltration

Computes infiltration rate and cumulative infiltration over time during a storm.

- **Equation**: `f(t) = Ke × (1 + (ψ × Δθ) / F(t))`
- **Inputs**: Ke (mm/hr), ψ (mm), Δθ ∈ (0,1), rainfall_rate (mm/hr), duration (hr), timestep (min)
- **Output**: Time-series of {time, infiltration_rate, cumulative_infiltration}, ponding_time

### Manning's Open Channel Flow

Computes flow velocity and discharge in an open channel.

- **Equation**: `V = (1/n) × R^(2/3) × S^(1/2)`, `Q = V × A`, `R = A / WP`
- **Inputs**: n ∈ (0.001, 0.3], area (m²), wetted_perimeter (m) > 0, slope > 0
- **Output**: V (m/s), Q (m³/s), R (m)

### Water Balance / Soil Moisture Tracking

Tracks soil moisture and water balance components over time.

- **Equation**: `ΔStorage = Precipitation - Runoff - ET - Deep_Percolation`
- **Inputs**: precipitation time-series (mm), initial_moisture (%), field_capacity (%), wilting_point (%), ET_rate (mm/hr), deep_percolation_rate (mm/hr), timestep (min), num_layers ∈ [1,5]
- **Output**: Time-series of {time, storage, runoff, ET, deep_percolation, moisture_pct_per_layer}, summary totals

---

## Error Handling

All validation errors follow a consistent JSON envelope:

```json
{
  "error": "validation_error",
  "model": "scs_cn",
  "detail": {
    "CN": ["CN must be between 30 and 100 inclusive."]
  }
}
```

| Scenario | HTTP Status |
|----------|-------------|
| Invalid simulation params | 400 |
| Unauthenticated request | 401 |
| Access to another user's session | 404 |
| Export of non-completed session | 400 |
| Session name conflict | 400 |

---

## Testing Strategy

### Backend

- **Framework**: Django `TestCase` + `hypothesis` for property-based testing
- **Unit tests** (`backend/core/tests/`): Known-answer tests for each model
- **Property tests** (`backend/core/tests/test_properties.py`): 26 properties covering formula correctness, validation, round-trip serialization, API behavior

### Frontend

- **Framework**: Vitest + React Testing Library
- Tests for `useAuth`, `ParameterPanel`, chart components, and export utilities

### Running Tests

```bash
# Backend
cd backend && python manage.py test

# Frontend
cd frontend && npm run test
```
