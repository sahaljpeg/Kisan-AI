import type { FieldMetrics } from "@/types/satellite";
import { Activity } from "lucide-react";

export default function HealthCard({ metrics }: { metrics?: FieldMetrics }) {
  return (
    <div className="rounded-lg border border-green-900/10 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-semibold text-green-800">
        <Activity size={18} />
        Field Health
      </div>
      <div className="mt-3 flex items-end gap-2">
        <span className="text-4xl font-black text-green-950">{metrics?.score ?? "--"}</span>
        <span className="pb-1 text-sm text-green-900/70">/100</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <p className="text-green-900/60">NDVI avg</p>
          <p className="font-bold text-green-950">{metrics?.ndvi ?? "--"}</p>
        </div>
        <div>
          <p className="text-green-900/60">Health</p>
          <p className="font-bold text-green-950">{metrics?.health ?? "--"}</p>
        </div>
        <div>
          <p className="text-green-900/60">Stress</p>
          <p className="font-bold text-green-950">{metrics?.stress ?? "--"}</p>
        </div>
        <div>
          <p className="text-green-900/60">Water stress</p>
          <p className="font-bold text-green-950">{metrics?.waterStress ?? "--"}</p>
        </div>
      </div>
    </div>
  );
}
