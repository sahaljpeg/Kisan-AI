"use client";

import { Line, LineChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend } from "recharts";
import type { AgroWeatherData } from "@/types/satellite";

export default function SoilMoistureChart({ data }: { data: AgroWeatherData }) {
  const chartData = data.hourly.time.slice(0, 24).map((t, i) => ({
    time: new Date(t).getHours() + ":00",
    sm0_1: data.hourly.soil_moisture_0_to_1cm[i],
    sm1_3: data.hourly.soil_moisture_1_to_3cm[i],
  }));

  return (
    <div className="h-64 rounded-lg border border-green-900/10 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-bold text-green-950">Soil Moisture (24h)</h3>
        <span className="text-xs text-green-800/70">m³/m³</span>
      </div>
      <ResponsiveContainer width="100%" height="82%">
        <LineChart data={chartData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#d9ead3" />
          <XAxis dataKey="time" stroke="#31572c" />
          <YAxis stroke="#31572c" />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="sm0_1" name="0-1cm" stroke="#84cc16" strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="sm1_3" name="1-3cm" stroke="#4d7c0f" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
