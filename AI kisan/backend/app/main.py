from __future__ import annotations

import os

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

from backend.app.models import AnalyzeRequest, CropRequest, SatelliteRequest
from backend.app.services.crop_classifier import classify_crop
from backend.app.services.gemini import get_recommendations
from backend.app.services.ndvi import estimate_field_metrics
from backend.app.services.open_meteo import fetch_agro_weather
from backend.app.services.sentinel import fetch_sentinel_imagery

load_dotenv(".env.local")
load_dotenv()

app = FastAPI(title="Kisan AI Python Backend", version="1.0.0")

allowed_origins = os.getenv("FRONTEND_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in allowed_origins],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health():
    return {"ok": True, "service": "kisan-ai-python-backend"}


@app.get("/agro-weather")
async def agro_weather(lat: float, lng: float):
    data = await fetch_agro_weather(lat, lng)
    if not data:
        raise HTTPException(status_code=502, detail="Agro-weather lookup failed.")
    return data


@app.get("/farm/search")
async def search_farm(q: str = Query(min_length=2)):
    url = "https://nominatim.openstreetmap.org/search"
    params = {
        "q": f"{q}, India",
        "format": "jsonv2",
        "addressdetails": "1",
        "limit": "6",
    }
    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.get(url, params=params, headers={"user-agent": "KisanAIHackathon/1.0 contact@example.com"})

    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail="Village search failed. Try coordinates directly.")

    places = []
    for place in response.json():
        address = place.get("address", {})
        places.append(
            {
                "displayName": place.get("display_name", ""),
                "lat": float(place.get("lat")),
                "lng": float(place.get("lon")),
                "state": address.get("state"),
                "district": address.get("state_district") or address.get("county"),
            }
        )
    return {"places": places}


@app.post("/satellite")
async def satellite(request: SatelliteRequest):
    try:
        return {"satellite": await fetch_sentinel_imagery(request)}
    except RuntimeError as error:
        status = 503 if "Missing Sentinel Hub" in str(error) else 502
        raise HTTPException(status_code=status, detail=str(error)) from error


@app.post("/crop-detection")
async def crop_detection(request: CropRequest):
    crop = classify_crop(request)
    metrics = estimate_field_metrics(request.ndvi)
    return {"crop": crop, "metrics": metrics}


@app.post("/analyze")
async def analyze(request: AnalyzeRequest):
    try:
        return {"recommendation": get_recommendations(request)}
    except Exception as error:
        raise HTTPException(status_code=502, detail=f"AI analysis failed: {error}") from error


@app.get("/weather")
async def weather(lat: float, lng: float):
    api_key = os.getenv("OPENWEATHER_API_KEY")
    if not api_key:
        return {"weather": None, "message": "OPENWEATHER_API_KEY not configured."}

    url = "https://api.openweathermap.org/data/2.5/weather"
    params = {"lat": lat, "lon": lng, "appid": api_key, "units": "metric"}
    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.get(url, params=params)

    if response.status_code >= 400:
        raise HTTPException(status_code=502, detail="Weather lookup failed.")

    data = response.json()
    return {
        "weather": {
            "temperature": data.get("main", {}).get("temp"),
            "humidity": data.get("main", {}).get("humidity"),
            "summary": (data.get("weather") or [{}])[0].get("description"),
            "wind": data.get("wind", {}).get("speed"),
        }
    }
