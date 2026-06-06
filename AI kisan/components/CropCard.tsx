import type { CropDetection } from "@/types/satellite";
import { Sprout } from "lucide-react";

export default function CropCard({ crop }: { crop?: CropDetection }) {
  return (
    <div className="rounded-lg border border-green-900/10 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-semibold text-green-800">
        <Sprout size={18} />
        Crop Detected
      </div>
      <p className="mt-3 text-3xl font-black text-green-950">{crop?.crop ?? "Pending"}</p>
      <p className="mt-1 text-sm text-green-900/70">Confidence: {crop ? `${Math.round(crop.confidence * 100)}%` : "--"}</p>
      {crop?.rationale?.[0] && <p className="mt-3 text-sm leading-6 text-green-950/75">{crop.rationale[0]}</p>}
    </div>
  );
}
