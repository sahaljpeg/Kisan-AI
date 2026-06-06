import httpx
from fastapi import HTTPException

async def fetch_agro_weather(lat: float, lng: float):
    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat,
        "longitude": lng,
        "hourly": "soil_moisture_0_to_1cm,soil_moisture_1_to_3cm",
        "daily": "et0_fao_evapotranspiration,precipitation_sum",
        "timezone": "auto"
    }
    
    async with httpx.AsyncClient(timeout=15) as client:
        try:
            response = await client.get(url, params=params)
            response.raise_for_status()
            return response.json()
        except Exception as e:
            print(f"Open-Meteo error: {e}")
            return None
