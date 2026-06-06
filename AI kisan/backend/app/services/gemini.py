from __future__ import annotations

import json
import os

import google.generativeai as genai

from backend.app.models import AnalyzeRequest, Recommendation

FALLBACK = Recommendation(
    cropHealthAssessment="Satellite and crop signals were processed, but Gemini is not configured. Add GEMINI_API_KEY for AI recommendations.",
    irrigationRecommendation="Use local soil moisture and recent rainfall before irrigating. Avoid standing water unless the crop is paddy.",
    fertilizerRecommendation="Use soil-test based fertilizer planning through the local Krishi Vigyan Kendra.",
    diseaseRisk="Scout the field weekly for leaf spots, wilting, pest damage, and abnormal yellowing.",
    nextActions=["Add Gemini API key", "Verify crop in field", "Capture a new satellite scan after 5-7 days"],
)


def get_recommendations(data: AnalyzeRequest) -> Recommendation:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        return FALLBACK

    genai.configure(api_key=api_key)
    model = genai.GenerativeModel("gemini-1.5-flash")
    prompt = f"""
You are an Indian agricultural expert.

Analyze the following farm data and provide recommendations as strict JSON only.

Crop: {data.crop}
Confidence: {data.confidence}
NDVI: {data.ndvi}
Health: {data.health}
Stress: {data.stress}
Location: {data.location}
Weather: {data.weather or "Not available"}

Return this schema:
{{
  "cropHealthAssessment": "string",
  "irrigationRecommendation": "string",
  "fertilizerRecommendation": "string",
  "diseaseRisk": "string",
  "nextActions": ["string", "string", "string"]
}}
"""
    response = model.generate_content(prompt)
    text = (response.text or "").replace("```json", "").replace("```", "").strip()
    try:
        return Recommendation(**json.loads(text))
    except Exception:
        return Recommendation(
            **{
                **FALLBACK.model_dump(),
                "cropHealthAssessment": text or FALLBACK.cropHealthAssessment,
            }
        )
