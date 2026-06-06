import type { Recommendation } from "@/types/satellite";
import { BrainCircuit } from "lucide-react";

export default function RecommendationCard({ recommendation }: { recommendation?: Recommendation }) {
  return (
    <div className="rounded-lg border border-green-900/10 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-semibold text-green-800">
        <BrainCircuit size={18} />
        AI Recommendations
      </div>
      {!recommendation ? (
        <p className="mt-3 text-sm text-green-900/70">Recommendations appear after satellite analysis.</p>
      ) : (
        <div className="mt-4 grid gap-3 text-sm leading-6 text-green-950/80">
          <p><strong>Health:</strong> {recommendation.cropHealthAssessment}</p>
          <p><strong>Irrigation:</strong> {recommendation.irrigationRecommendation}</p>
          <p><strong>Fertilizer:</strong> {recommendation.fertilizerRecommendation}</p>
          <p><strong>Disease risk:</strong> {recommendation.diseaseRisk}</p>
          <div>
            <strong>Next actions:</strong>
            <ul className="mt-1 list-disc pl-5">
              {recommendation.nextActions.map((action) => (
                <li key={action}>{action}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
