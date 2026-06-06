"use client";

import { Droplets, Sprout, Wind } from "lucide-react";
import type { AgroWeatherData } from "@/types/satellite";

export default function AgroMetricsCard({ data }: { data: AgroWeatherData }) {
  const currentET = data.daily.et0_fao_evapotranspiration[0];
  const currentPrecip = data.daily.precipitation_sum[0];
  const sm0_1 = data.hourly.soil_moisture_0_to_1cm[0];

  return (
    <div className="rounded-lg border border-green-900/10 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-semibold text-green-800">
        <Sprout size={18} />
        Soil & Irrigation
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div className="flex flex-col">
          <span className="text-green-900/60">Soil Moisture</span>
          <strong className="text-lg">{(sm0_1 * 100).toFixed(1)}%</strong>
        </div>
        <div className="flex flex-col">
          <span className="text-green-900/60">Evapotranspiration</span>
          <strong className="text-lg">{currentET} mm/day</strong>
        </div>
        <div className="flex flex-col">
          <span className="text-green-900/60">Precipitation</span>
          <strong className="text-lg">{currentPrecip} mm</strong>
        </div>
        <div className="flex flex-col">
          <span className="text-green-900/60">Water Deficit</span>
          <strong className="text-lg text-red-600">
            {Math.max(0, currentET - currentPrecip).toFixed(2)} mm
          </strong>
        </div>
      </div>
      <div className="mt-4 border-t border-green-50 pt-3">
        <p className="text-xs text-green-800/70 italic">
          Higher evapotranspiration than precipitation indicates a need for irrigation.
        </p>
      </div>
    </div>
  );
}
