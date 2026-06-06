"use client";

import type { SatelliteResult } from "@/types/satellite";

export default function SatelliteViewer({ satellite }: { satellite?: SatelliteResult }) {
  if (!satellite) {
    return (
      <div className="grid min-h-72 place-items-center rounded-lg border border-dashed border-green-900/20 bg-white p-6 text-center text-green-900/70">
        Select a farm to load Sentinel-2 true color and NDVI imagery.
      </div>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <figure className="rounded-lg border border-green-900/10 bg-white p-3 shadow-sm">
        <img src={satellite.trueColorImage} alt="Sentinel-2 true color farm imagery" className="aspect-square w-full rounded-md object-cover" />
        <figcaption className="mt-2 text-sm font-semibold text-green-950">True color Sentinel-2</figcaption>
      </figure>
      <figure className="rounded-lg border border-green-900/10 bg-white p-3 shadow-sm">
        <img src={satellite.ndviImage} alt="NDVI visualization for selected farm" className="aspect-square w-full rounded-md object-cover" />
        <figcaption className="mt-2 text-sm font-semibold text-green-950">NDVI vegetation map</figcaption>
      </figure>
    </div>
  );
}
