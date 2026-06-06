# Kisan AI

Kisan AI is a Next.js 15 + Python FastAPI MVP for Indian farm satellite monitoring. Farmers can search for a village, select a farm on a Leaflet map, draw a boundary, fetch real Sentinel-2 imagery through Sentinel Hub, estimate NDVI health, classify likely crop type, and get Gemini-powered recommendations.

## Run locally

```bash
npm install
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

`npm run dev` starts:

- FastAPI backend at `http://localhost:8000`
- Next.js frontend at `http://localhost:3000`

## API keys

Real Sentinel-2 imagery requires a free Sentinel Hub OAuth client:

```bash
SENTINEL_HUB_CLIENT_ID=...
SENTINEL_HUB_CLIENT_SECRET=...
```

AI recommendations require:

```bash
GEMINI_API_KEY=...
```

Weather is optional:

```bash
OPENWEATHER_API_KEY=...
```

Without credentials the app still runs, stores farm selection, and shows clear setup errors instead of mock satellite imagery.

## Python backend

FastAPI exposes:

- `GET /health`
- `GET /farm/search?q=...`
- `POST /satellite`
- `POST /crop-detection`
- `POST /analyze`
- `GET /weather?lat=...&lng=...`

Run only the backend:

```bash
source .venv/bin/activate
npm run dev:backend
```

Run only the frontend:

```bash
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 npm run dev:frontend
```

For deployment, put the frontend on Vercel and the Python backend on Render, Railway, Fly.io, or a VM. Set `NEXT_PUBLIC_API_BASE_URL` in Vercel to the Python backend URL and set `FRONTEND_ORIGINS` in the backend to your Vercel domain.

## Architecture

- `app/page.tsx`: homepage and farm selection flow
- `app/dashboard/page.tsx`: satellite, crop, health, weather, and recommendations dashboard
- `backend/app/main.py`: FastAPI routes
- `backend/app/services/sentinel.py`: Sentinel Hub OAuth, catalog, Process API, GeoTIFF NDVI decoding
- `backend/app/services/crop_classifier.py`: India-focused crop heuristic
- `backend/app/services/ndvi.py`: health metrics
- `backend/app/services/gemini.py`: Gemini recommendations
