from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field


class Coordinate(BaseModel):
    lat: float
    lng: float


class SatelliteRequest(BaseModel):
    center: Coordinate
    polygon: list[Coordinate] = Field(default_factory=list)


class SatelliteResult(BaseModel):
    acquisitionDate: str
    bbox: tuple[float, float, float, float]
    trueColorImage: str
    ndviImage: str
    ndvi: float
    source: Literal["sentinel-hub"] = "sentinel-hub"
    cloudCover: Optional[float] = None


class CropRequest(BaseModel):
    ndvi: float
    lat: float
    lng: float
    state: Optional[str] = None


class CropDetection(BaseModel):
    crop: Literal["Rice", "Wheat", "Sugarcane", "Cotton", "Maize", "Millets", "Unknown"]
    confidence: float
    rationale: list[str]


class FieldMetrics(BaseModel):
    ndvi: float
    health: Literal["Excellent", "Good", "Moderate", "Poor"]
    vigor: Literal["Very high", "High", "Medium", "Low"]
    stress: Literal["Low", "Moderate", "High"]
    waterStress: Literal["Low", "Moderate", "High"]
    score: int


class AnalyzeRequest(BaseModel):
    crop: str
    confidence: float
    ndvi: float
    health: str
    stress: str
    location: str
    weather: Optional[str] = None


class Recommendation(BaseModel):
    cropHealthAssessment: str
    irrigationRecommendation: str
    fertilizerRecommendation: str
    diseaseRisk: str
    nextActions: list[str]
