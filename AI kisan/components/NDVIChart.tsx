"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function NDVIChart({ ndvi }: { ndvi: number }) {
  const data = Array.from({ length: 6 }, (_, index) => {
    const drift = (index - 3) * 0.035;
    return {
      period: `T-${5 - index}`,
      ndvi: Number(Math.max(0.1, Math.min(0.9, ndvi + drift)).toFixed(2))
    };
  });

  return (
    <div className="h-64 rounded-lg border border-green-900/10 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-bold text-green-950">Historical NDVI Timeline</h3>
        <span className="text-xs text-green-800/70">MVP trend preview</span>
      </div>
      <ResponsiveContainer width="100%" height="82%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="ndvi" x1="0" x2="0" y1="0" y2="1">
              <stop offset="5%" stopColor="#65a30d" stopOpacity={0.7} />
              <stop offset="95%" stopColor="#65a30d" stopOpacity={0.08} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#d9ead3" />
          <XAxis dataKey="period" stroke="#31572c" />
          <YAxis domain={[0, 1]} stroke="#31572c" />
          <Tooltip />
          <Area dataKey="ndvi" stroke="#4d7c0f" fill="url(#ndvi)" strokeWidth={3} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
