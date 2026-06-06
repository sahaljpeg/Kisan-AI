"use client";

import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import CropCard from "@/components/CropCard";
import HealthCard from "@/components/HealthCard";
import RecommendationCard from "@/components/RecommendationCard";
import SatelliteViewer from "@/components/SatelliteViewer";
import AgroMetricsCard from "@/components/AgroMetricsCard";
import type { FarmSelection } from "@/types/farm";
import type { AgroWeatherData, CropDetection, FieldMetrics, Recommendation, SatelliteResult } from "@/types/satellite";
import { ArrowLeft, CloudSun, RefreshCcw } from "lucide-react";
import { apiError, apiUrl } from "@/lib/api";

const NDVIChart = dynamic(() => import("@/components/NDVIChart"), { ssr: false });
const SoilMoistureChart = dynamic(() => import("@/components/SoilMoistureChart"), { ssr: false });

type Weather = {
  temperature?: number;
  humidity?: number;
  summary?: string;
  wind?: number;
} | null;

export default function DashboardPage() {
  const [farm, setFarm] = useState<FarmSelection | null>(null);
  const [satellite, setSatellite] = useState<SatelliteResult>();
  const [crop, setCrop] = useState<CropDetection>();
  const [metrics, setMetrics] = useState<FieldMetrics>();
  const [recommendation, setRecommendation] = useState<Recommendation>();
  const [weather, setWeather] = useState<Weather>(null);
  const [agroWeather, setAgroWeather] = useState<AgroWeatherData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const lastUpdated = useMemo(() => new Date().toLocaleString("en-IN"), [satellite]);

  useEffect(() => {
    const stored = localStorage.getItem("kisan-farm");
    if (stored) setFarm(JSON.parse(stored));
  }, []);

  useEffect(() => {
    if (farm) runAnalysis(farm);
  }, [farm]);

  async function runAnalysis(selection = farm) {
    if (!selection) return;
    setLoading(true);
    setError("");
    try {
      const satelliteResponse = await fetch(apiUrl("/satellite"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ center: selection.center, polygon: selection.polygon })
      });
      const satelliteData = await satelliteResponse.json();
      if (!satelliteResponse.ok) throw new Error(apiError(satelliteData, "Satellite imagery failed."));
      setSatellite(satelliteData.satellite);

      const cropResponse = await fetch(apiUrl("/crop-detection"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ndvi: satelliteData.satellite.ndvi,
          lat: selection.center.lat,
          lng: selection.center.lng,
          state: selection.state
        })
      });
      const cropData = await cropResponse.json();
      if (!cropResponse.ok) throw new Error(apiError(cropData, "Crop classification failed."));
      setCrop(cropData.crop);
      setMetrics(cropData.metrics);

      const [weatherResponse, agroResponse] = await Promise.all([
        fetch(apiUrl(`/weather?lat=${selection.center.lat}&lng=${selection.center.lng}`)),
        fetch(apiUrl(`/agro-weather?lat=${selection.center.lat}&lng=${selection.center.lng}`))
      ]);

      const weatherData = await weatherResponse.json();
      setWeather(weatherData.weather ?? null);

      const agroData = await agroResponse.json();
      setAgroWeather(agroData ?? null);

      const agroText = agroData ? 
        `Soil moisture: ${(agroData.hourly.soil_moisture_0_to_1cm[0] * 100).toFixed(1)}%, ET0: ${agroData.daily.et0_fao_evapotranspiration[0]}mm, Precip: ${agroData.daily.precipitation_sum[0]}mm` : "";

      const weatherText = weatherData.weather
        ? `${weatherData.weather.summary}, ${weatherData.weather.temperature}C, humidity ${weatherData.weather.humidity}%. ${agroText}`
        : agroText;

      const aiResponse = await fetch(apiUrl("/analyze"), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          crop: cropData.crop.crop,
          confidence: cropData.crop.confidence,
          ndvi: cropData.metrics.ndvi,
          health: cropData.metrics.health,
          stress: cropData.metrics.stress,
          location: selection.state ?? selection.placeName ?? "India",
          weather: weatherText
        })
      });
      const aiData = await aiResponse.json();
      if (!aiResponse.ok) throw new Error(apiError(aiData, "AI analysis failed."));
      setRecommendation(aiData.recommendation);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f7fbf4]">
      <header className="border-b border-green-900/10 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-green-800">
              <ArrowLeft size={16} />
              Back to map
            </Link>
            <h1 className="mt-2 text-3xl font-black text-green-950">Farm Intelligence Dashboard</h1>
            <p className="mt-1 text-sm text-green-900/70">Last updated: {satellite ? lastUpdated : "Waiting for analysis"}</p>
          </div>
          <button
            onClick={() => runAnalysis()}
            disabled={loading || !farm}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-green-700 px-4 py-3 font-bold text-white disabled:cursor-not-allowed disabled:bg-green-900/30"
          >
            <RefreshCcw size={18} className={loading ? "animate-spin" : ""} />
            {loading ? "Analyzing..." : "Refresh Analysis"}
          </button>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-5 px-4 py-6 sm:px-6 lg:px-8">
        {!farm && (
          <div className="rounded-lg border border-yellow-300 bg-yellow-50 p-4 text-yellow-900">
            No farm selected yet. Go back to the homepage and select your farm boundary.
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-800">
            <p className="font-bold">Analysis needs attention</p>
            <p>{error}</p>
            {error.includes("Sentinel Hub") && <p className="mt-2">Add credentials in `.env.local`, then restart `npm run dev`.</p>}
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-4">
          <div className="rounded-lg border border-green-900/10 bg-white p-4 shadow-sm lg:col-span-2">
            <p className="text-sm font-semibold text-green-800">Farm Overview</p>
            <h2 className="mt-2 text-xl font-black text-green-950">{farm?.placeName?.split(",").slice(0, 2).join(", ") ?? "Selected field"}</h2>
            <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <p><span className="block text-green-900/60">Latitude</span><strong>{farm?.center.lat.toFixed(6) ?? "--"}</strong></p>
              <p><span className="block text-green-900/60">Longitude</span><strong>{farm?.center.lng.toFixed(6) ?? "--"}</strong></p>
              <p><span className="block text-green-900/60">Boundary points</span><strong>{farm?.polygon.length ?? 0}</strong></p>
              <p><span className="block text-green-900/60">Acquisition</span><strong>{satellite ? new Date(satellite.acquisitionDate).toLocaleDateString("en-IN") : "--"}</strong></p>
            </div>
          </div>
          <CropCard crop={crop} />
          <HealthCard metrics={metrics} />
        </div>

        <SatelliteViewer satellite={satellite} />

        <div className="grid gap-4 lg:grid-cols-2">
          <NDVIChart ndvi={metrics?.ndvi ?? 0.52} />
          {agroWeather && <SoilMoistureChart data={agroWeather} />}
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
          <div className="rounded-lg border border-green-900/10 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-semibold text-green-800">
              <CloudSun size={18} />
              Weather Context
            </div>
            {weather ? (
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <p><span className="block text-green-900/60">Temp</span><strong>{weather.temperature}C</strong></p>
                <p><span className="block text-green-900/60">Humidity</span><strong>{weather.humidity}%</strong></p>
                <p><span className="block text-green-900/60">Wind</span><strong>{weather.wind} m/s</strong></p>
                <p><span className="block text-green-900/60">Sky</span><strong>{weather.summary}</strong></p>
              </div>
            ) : (
              <p className="mt-3 text-sm text-green-900/70">Add `OPENWEATHER_API_KEY` for live weather context.</p>
            )}
          </div>
          {agroWeather && <AgroMetricsCard data={agroWeather} />}
        </div>

        <RecommendationCard recommendation={recommendation} />
      </section>
    </main>
  );
}
