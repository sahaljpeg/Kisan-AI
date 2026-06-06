from __future__ import annotations

from backend.app.models import FieldMetrics


def clamp(value: float, minimum: float, maximum: float) -> float:
    return min(maximum, max(minimum, value))


def calculate_ndvi(nir: float, red: float) -> float:
    denominator = nir + red
    if denominator == 0:
        return 0
    return clamp((nir - red) / denominator, -1, 1)


def estimate_field_metrics(ndvi: float) -> FieldMetrics:
    rounded = round(ndvi, 2)
    score = round(clamp((rounded + 0.1) / 0.9, 0, 1) * 100)

    if rounded >= 0.72:
        return FieldMetrics(
            ndvi=rounded,
            health="Excellent",
            vigor="Very high",
            stress="Low",
            waterStress="Low",
            score=score,
        )

    if rounded >= 0.55:
        return FieldMetrics(
            ndvi=rounded,
            health="Good",
            vigor="High",
            stress="Low",
            waterStress="Low",
            score=score,
        )

    if rounded >= 0.35:
        return FieldMetrics(
            ndvi=rounded,
            health="Moderate",
            vigor="Medium",
            stress="Moderate",
            waterStress="Moderate",
            score=score,
        )

    return FieldMetrics(
        ndvi=rounded,
        health="Poor",
        vigor="Low",
        stress="High",
        waterStress="High",
        score=score,
    )
