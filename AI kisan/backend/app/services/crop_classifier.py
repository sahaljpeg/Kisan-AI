from __future__ import annotations

from datetime import datetime
from typing import Optional

from backend.app.models import CropDetection, CropRequest

SOUTHERN_STATES = ["karnataka", "tamil nadu", "telangana", "andhra pradesh", "kerala"]
NORTHERN_WHEAT_STATES = ["punjab", "haryana", "uttar pradesh", "rajasthan", "madhya pradesh", "bihar"]
COTTON_STATES = ["maharashtra", "gujarat", "telangana", "rajasthan", "madhya pradesh", "karnataka"]
SUGARCANE_STATES = ["uttar pradesh", "maharashtra", "karnataka", "tamil nadu", "bihar"]


def in_state(state: Optional[str], states: list[str]) -> bool:
    if not state:
        return False
    normalized = state.lower()
    return any(candidate in normalized for candidate in states)


def classify_crop(data: CropRequest) -> CropDetection:
    month = datetime.now().month
    rationale: list[str] = []
    crop = "Unknown"
    confidence = 0.42

    if data.ndvi < 0.28:
        return CropDetection(
            crop="Unknown",
            confidence=0.36,
            rationale=["Low NDVI suggests sparse vegetation, fallow land, recent sowing, or cloud contamination."],
        )

    kharif = 6 <= month <= 10
    rabi = month >= 11 or month <= 3
    zaid = 4 <= month <= 5

    if kharif and data.ndvi >= 0.55 and (in_state(data.state, SOUTHERN_STATES) or data.lat < 24):
        crop = "Rice"
        confidence = 0.84 if data.ndvi > 0.7 else 0.74
        rationale.append("Kharif season, strong canopy NDVI, and regional suitability indicate paddy.")
    elif rabi and data.ndvi >= 0.45 and in_state(data.state, NORTHERN_WHEAT_STATES):
        crop = "Wheat"
        confidence = 0.82 if data.ndvi > 0.62 else 0.72
        rationale.append("Rabi timing and Indo-Gangetic wheat belt location fit wheat growth.")
    elif data.ndvi >= 0.58 and in_state(data.state, SUGARCANE_STATES):
        crop = "Sugarcane"
        confidence = 0.76
        rationale.append("High biomass signature across seasons is consistent with sugarcane.")
    elif kharif and data.ndvi >= 0.42 and in_state(data.state, COTTON_STATES):
        crop = "Cotton"
        confidence = 0.67
        rationale.append("Kharif timing and cotton-growing state match cotton likelihood.")
    elif (kharif or zaid) and data.ndvi >= 0.45:
        crop = "Maize"
        confidence = 0.62
        rationale.append("Moderate-to-high vegetation in warm season fits maize in many Indian districts.")
    elif data.ndvi >= 0.32:
        crop = "Millets"
        confidence = 0.55
        rationale.append("Moderate NDVI and dryland-compatible pattern can indicate millet crops.")

    rationale.append("MVP classifier uses NDVI, season, and state-level crop priors; field survey or historical time series improves accuracy.")
    return CropDetection(crop=crop, confidence=round(confidence, 2), rationale=rationale)
