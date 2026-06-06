"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowRight, Languages, Mic, Satellite, ShieldAlert } from "lucide-react";
import type { FarmSelection } from "@/types/farm";

const FarmMap = dynamic(() => import("@/components/FarmMap"), { ssr: false });

export default function Home() {
  const router = useRouter();

  function handleSelection(selection: FarmSelection) {
    localStorage.setItem("kisan-farm", JSON.stringify(selection));
    router.push("/dashboard");
  }

  return (
    <main>
      <section className="bg-green-950 text-white">
        <div className="mx-auto grid min-h-[70vh] max-w-7xl content-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_420px] lg:px-8">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-lime-300">Satellite monitoring for Indian farms</p>
            <h1 className="mt-4 max-w-3xl text-4xl font-black leading-tight sm:text-6xl">Kisan AI — Your Always-On Field Agent</h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-green-50/85">
              Select your farm boundary, fetch real Sentinel-2 imagery, read NDVI health, detect likely crop type, and receive practical recommendations for irrigation, fertilizer, and disease scouting.
            </p>
            <a href="#select-farm" className="mt-8 inline-flex items-center gap-2 rounded-md bg-lime-400 px-5 py-3 font-bold text-green-950 transition hover:bg-lime-300">
              Select My Farm
              <ArrowRight size={18} />
            </a>
          </div>
          <div className="grid content-center gap-3">
            {[
              ["Sentinel-2 imagery", "True color and NDVI layers through Sentinel Hub", Satellite],
              ["Disease alerts", "Early stress signals for field scouting", ShieldAlert],
              ["Multi-language ready", "Hindi, Kannada, Tamil, and Telugu roadmap", Languages],
              ["Voice assistant ready", "Designed for farmer-first interaction", Mic]
            ].map(([title, body, Icon]) => (
              <div key={title as string} className="rounded-lg border border-white/10 bg-white/8 p-4">
                <div className="flex items-center gap-3">
                  <Icon className="text-lime-300" size={22} />
                  <div>
                    <p className="font-bold">{title as string}</p>
                    <p className="text-sm text-green-50/70">{body as string}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="select-farm" className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-2xl font-black text-green-950">Select or draw your farm</h2>
            <p className="mt-1 text-green-900/70">Search a village, click the map, then draw the farm boundary polygon.</p>
          </div>
          <p className="rounded-md bg-lime-100 px-3 py-2 text-sm font-semibold text-green-900">Works across India</p>
        </div>
        <FarmMap onSelection={handleSelection} />
      </section>
    </main>
  );
}
