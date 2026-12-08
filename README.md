# CarConfig

A full-stack 3D car configurator: **FastAPI** backend, **React + React Three Fiber** frontend (mobile-first), real-time **live sync** over WebSockets, and an **Unreal Engine Pixel Streaming** mode (with a mock for development).

## Features

- Rotatable 3D car (glTF model) with camera presets; paint, wheels, interior and packages change the model's real parts and materials instantly
- Server-side pricing and a rules engine (requires / excludes)
- Save & share links, accounts with JWT, "My configurations"
- Admin endpoint for prices
- Live session: phone and showroom screen stay in sync
- Renderer switch: three.js in the browser, Unreal via Pixel Streaming, or a mock

## Run locally

Backend (Python 3.12+):

```bash
cd backend
python -m venv .venv
# Windows: .venv\Scripts\Activate.ps1   macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
python -m app.seed
fastapi dev app/main.py        # http://localhost:8000/docs
```

Frontend (Node 22+), in a second terminal:

```bash
cd frontend
npm install
npm run dev                    # http://localhost:5173
```

To try it on a phone in the same Wi-Fi, run `npm run dev -- --host` and open the Network address Vite prints.

Tests: `cd backend && pytest` (21 tests).

Demo admin: `admin@carconfig.dev` / `admin12345`.

## Run with Docker

```bash
docker compose up --build      # http://localhost:8080
```

Uses PostgreSQL instead of SQLite; nginx serves the React build and proxies `/api` and `/ws` to FastAPI.

## Architecture

- `backend/app/rules.py` – pure rules and pricing engine (unit-tested)
- `backend/app/routers/` – catalog + quote, auth, configurations, admin, live (WebSocket)
- `backend/app/seed.py` – the demo model (Nordwind Bravado V8), its options and rules
- `frontend/src/store/useConfigurator.ts` – zustand store, single source of UI state
- `frontend/src/three/` – the glTF car and the scene (React Three Fiber, drei); `Car.tsx` maps each option to meshes and materials of the model
- `frontend/src/hooks/useLiveSync.ts` – live session over WebSockets
- `frontend/src/unreal/` – Pixel Streaming viewer, mock viewer, message contract, bridge hook

The backend is the single source of truth for options, prices and rules; every renderer only displays what it is told.

## 3D model

`frontend/public/models/AmericanMuscle.glb` – source and licence: _add the author, link and licence here_.
