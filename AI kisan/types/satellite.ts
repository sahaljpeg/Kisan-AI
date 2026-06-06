export type SatelliteRequest = {
  center: {
    lat: number;
    lng: number;
  };
  polygon: Array<{
    lat: number;
    lng: number;
  }>;
};

export type SatelliteResult = {
  acquisitionDate: string;
  bbox: [number, number, number, number];
  trueColorImage: string;
  ndviImage: string;
  ndvi: number;
  source: "sentinel-hub";
  cloudCover?: number;
};

export type CropDetection = {
  crop: "Rice" | "Wheat" | "Sugarcane" | "Cotton" | "Maize" | "Millets" | "Unknown";
  confidence: number;
  rationale: string[];
};

export type FieldMetrics = {
  ndvi: number;
  health: "Excellent" | "Good" | "Moderate" | "Poor";
  vigor: "Very high" | "High" | "Medium" | "Low";
  stress: "Low" | "Moderate" | "High";
  waterStress: "Low" | "Moderate" | "High";
  score: number;
};

export type Recommendation = {
  cropHealthAssessment: string;
  irrigationRecommendation: string;
  fertilizerRecommendation: string;
  diseaseRisk: string;
  nextActions: string[];
};

export type AgroWeatherData = {
  hourly: {
    time: string[];
    soil_moisture_0_to_1cm: number[];
    soil_moisture_1_to_3cm: number[];
  };
  daily: {
    time: string[];
    et0_fao_evapotranspiration: number[];
    precipitation_sum: number[];
  };
};
