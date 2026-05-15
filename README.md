<div align="center">

# 🌊 HydroSim — Hydrology Simulation Platform

**A professional web-based hydrology simulation dashboard that replicates the core functionality of scientific tools like HEC-HMS, SWMM, and SWAT.**

[![Django](https://img.shields.io/badge/Django-4.2-092E20?style=flat-square&logo=django&logoColor=white)](https://www.djangoproject.com/)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-00BFA5?style=flat-square)](LICENSE)

</div>

---

## 📸 Screenshots

### Dashboard
![Dashboard](docs/screenshots/Dashboard.png)

### New Simulation
![Simulation Panel](docs/screenshots/simulation.png)

### Simulation Results
![Results](docs/screenshots/results.png)

### Results Detail
![Results Detail](docs/screenshots/result2.png)

### Sessions Management
![Sessions](docs/screenshots/Sessions.png)

---

## ✨ Features

| Feature | Description |
|---|---|
| 🧮 **4 Simulation Models** | SCS Curve Number, Green-Ampt Infiltration, Manning's Flow, Water Balance |
| 🎨 **Interactive Canvas** | Animated 2D watershed cross-section with rain, soil layers, and water table |
| 📊 **Live Charts** | Recharts hyetograph, hydrograph, infiltration curve, soil moisture timeline |
| 💾 **Session Management** | Persist, search, filter, and compare simulation runs per user |
| 📤 **Data Export** | CSV and JSON export per session; bulk ZIP download for multiple sessions |
| 🔐 **JWT Authentication** | Secure per-user session isolation with auto token refresh |
| 🎛️ **Preset Library** | 5 built-in presets (Urban Flood, Agricultural, Forest, Clay, Concrete Channel) |
| 📖 **OpenAPI Docs** | Auto-generated Swagger UI at `/api/docs/` |
| 🐳 **Docker Ready** | One-command production deployment with PostgreSQL + Nginx |

---

## 🔬 Simulation Models

### 1. SCS Curve Number (Runoff Volume)

Estimates surface runoff from a rainfall event based on soil type and land use.

```
S  = (25400 / CN) − 254          [potential max retention, mm]
Ia = 0.2 × S                     [initial abstraction, mm]
Q  = (P − Ia)² / (P − Ia + S)   [runoff depth, mm]
```

**Parameters:** Curve Number (30–100), Rainfall depth, Unit (mm / inches)

---

### 2. Green-Ampt Infiltration

Physically-based infiltration model with iterative Newton-Raphson solver for the wetting front.

```
f(t) = Ke × (1 + ψΔθ / F(t))                      [infiltration rate, mm/hr]
F(t) = Ke·t + ψΔθ·ln(1 + F(t)/ψΔθ)               [implicit, solved iteratively]
```

**Parameters:** Hydraulic conductivity Ke, Wetting front suction ψ, Moisture deficit Δθ, Rainfall intensity, Duration

---

### 3. Manning's Open Channel Flow

Computes flow velocity and discharge for any channel cross-section.

```
V = (1/n) × R^(2/3) × S^(1/2)   [velocity, m/s]
Q = V × A                         [discharge, m³/s]
R = A / WP                        [hydraulic radius, m]
```

**Parameters:** Manning's n, Cross-sectional area, Wetted perimeter, Bed slope

---

### 4. Water Balance / Soil Moisture Tracking

Tracks soil moisture partitioning across multiple layers over time.

```
ΔStorage = Precipitation − Runoff − ET − Deep Percolation
```

**Parameters:** Precipitation time-series, Field capacity, Wilting point, ET rate, Percolation rate, Soil layers (1–5)

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Browser (SPA)                           │
│   React 18 + Vite │ Recharts │ Tailwind CSS │ Axios + JWT  │
└────────────────────────────┬────────────────────────────────┘
                             │ REST / JSON
┌────────────────────────────▼────────────────────────────────┐
│                   Django 4.2 Backend                        │
│  ┌──────────┐  ┌──────────────┐  ┌──────────────────────┐  │
│  │  users/  │  │ sessions_app/│  │       core/          │  │
│  │  JWT Auth│  │ CRUD + Export│  │  Simulation Engine   │  │
│  └──────────┘  └──────────────┘  └──────────────────────┘  │
└────────────────────────────┬────────────────────────────────┘
                             │ SQLite (dev) / PostgreSQL (prod)
└─────────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+

### 1. Clone the repository

```bash
git clone https://github.com/your-username/hydrology-platform.git
cd hydrology-platform
```

### 2. Backend setup

```bash
cd backend

# Install Python dependencies
pip3 install -r ../requirements.txt --break-system-packages

# Apply database migrations
python3 manage.py migrate

# Seed the 5 built-in presets
python3 manage.py seed_presets

# Start the Django development server
python3 manage.py runserver
```

Backend runs at **http://localhost:8000**

### 3. Frontend setup

Open a second terminal:

```bash
cd hydrology-platform/frontend

# Install Node dependencies
npm install --legacy-peer-deps

# Create local environment file
echo "VITE_API_URL=http://localhost:8000/api" > .env.local

# Start the Vite development server
npm run dev
```

Frontend runs at **http://localhost:5173**

### 4. Open the app

Go to **http://localhost:5173**, click **"Create account"** to register, then log in.

---

## 🛠️ Makefile Commands

From the `hydrology-platform/` root:

```bash
make install    # Install all Python + Node dependencies
make migrate    # Run Django migrations + seed presets
make dev        # Start both servers concurrently
make test       # Run backend + frontend tests
make build      # Build frontend for production
```

---

## 🐳 Production (Docker)

```bash
# Copy and configure environment variables
cp backend/.env.example backend/.env
# Edit backend/.env — set SECRET_KEY, POSTGRES credentials, ALLOWED_HOSTS

# Build and start all services (PostgreSQL + Django + Nginx)
docker-compose up -d
```

The app will be available at **http://localhost**.

---

## 📁 Project Structure

```
hydrology-platform/
├── backend/
│   ├── core/
│   │   ├── models_sim/
│   │   │   ├── scs_cn.py          # SCS Curve Number model
│   │   │   ├── green_ampt.py      # Green-Ampt infiltration model
│   │   │   ├── mannings.py        # Manning's flow model
│   │   │   └── water_balance.py   # Water balance model
│   │   ├── runner.py              # SimulationRunner orchestrator
│   │   ├── presets.py             # Named parameter lookup tables
│   │   └── serializers_sim.py     # DRF parameter validation
│   ├── users/                     # JWT auth (register, token, me)
│   ├── sessions_app/              # Sessions, presets, export, seed
│   └── hydrology_platform/        # Django settings, URLs, WSGI
├── frontend/
│   └── src/
│       ├── pages/                 # LoginPage, Dashboard, Simulation, Sessions, Results
│       ├── components/
│       │   ├── charts/            # WatershedCanvas, RunoffChart, InfiltrationChart,
│       │   │                      # SoilMoistureChart, HydrographChart
│       │   ├── simulation/        # ParameterPanel, PresetLoader
│       │   ├── results/           # ResultsPanel, ExportButtons
│       │   ├── layout/            # Navbar, Sidebar
│       │   ├── auth/              # ProtectedRoute
│       │   └── ui/                # DualSliderInput, SkeletonCard, WaveProgressBar
│       ├── hooks/                 # useAuth, useSimulation, useSessions
│       ├── api/                   # Axios client + JWT interceptors
│       └── utils/                 # export.js (CSV, JSON, JSZip bulk)
├── docs/
│   ├── ARCHITECTURE.md
│   └── screenshots/
├── docker-compose.yml
├── Makefile
└── requirements.txt
```

---

## 🔌 API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/api/auth/register/` | No | Create account |
| `POST` | `/api/auth/token/` | No | Obtain JWT pair |
| `POST` | `/api/auth/token/refresh/` | No | Refresh access token |
| `GET` | `/api/auth/me/` | Yes | Current user profile |
| `POST` | `/api/simulate/` | Yes | Run simulation, persist session |
| `GET` | `/api/sessions/` | Yes | List user's sessions |
| `GET` | `/api/sessions/{id}/` | Yes | Get session with full results |
| `DELETE` | `/api/sessions/{id}/` | Yes | Delete session |
| `GET` | `/api/sessions/{id}/export/?format=csv` | Yes | Export as CSV |
| `GET` | `/api/sessions/{id}/export/?format=json` | Yes | Export as JSON |
| `GET` | `/api/presets/` | Yes | List public presets |
| `GET` | `/api/docs/` | No | Swagger UI (OpenAPI 3.0) |

---

## 🌐 Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, TailwindCSS, Recharts, React Query, Axios |
| Backend | Django 4.2, Django REST Framework, SimpleJWT |
| Database | SQLite (dev), PostgreSQL (prod) |
| Auth | JWT (djangorestframework-simplejwt) |
| API Docs | drf-spectacular (OpenAPI 3.0 / Swagger UI) |
| Export | CSV via DRF, JSON, JSZip (bulk) |
| Deployment | Docker Compose, Nginx, Gunicorn |
| Fonts | Playfair Display, IBM Plex Sans, IBM Plex Mono |

---

## 🧪 Running Tests

```bash
# Backend
cd backend && python3 manage.py test

# Frontend
cd frontend && npm run test
```

---

## 📄 License

MIT © 2024

---

<div align="center">
Built with ❤️ for hydrologists and water resource engineers
</div>
