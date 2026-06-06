"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, Marker, Polygon, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet-draw";
import type { Coordinate, FarmPolygon, FarmSelection, NominatimPlace } from "@/types/farm";
import { LocateFixed, MapPin, Search } from "lucide-react";
import { apiError, apiUrl } from "@/lib/api";

const defaultCenter: Coordinate = { lat: 20.5937, lng: 78.9629 };

const markerIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconAnchor: [12, 41],
  popupAnchor: [1, -34]
});

function ClickCapture({ onPick }: { onPick: (point: Coordinate) => void }) {
  useMapEvents({
    click(event) {
      onPick({ lat: event.latlng.lat, lng: event.latlng.lng });
    }
  });
  return null;
}

function DrawControl({ onPolygon }: { onPolygon: (polygon: FarmPolygon) => void }) {
  const map = useMap();
  const drawnItems = useMemo(() => new L.FeatureGroup(), []);

  useEffect(() => {
    map.addLayer(drawnItems);
    const drawControl = new L.Control.Draw({
      draw: {
        circle: false,
        circlemarker: false,
        marker: false,
        polyline: false,
        rectangle: { shapeOptions: { color: "#15803d", weight: 3 } },
        polygon: {
          allowIntersection: false,
          showArea: true,
          shapeOptions: { color: "#15803d", weight: 3 }
        }
      },
      edit: { featureGroup: drawnItems }
    });

    map.addControl(drawControl);

    map.on(L.Draw.Event.CREATED, (event: L.LeafletEvent) => {
      const layer = (event as L.DrawEvents.Created).layer;
      drawnItems.clearLayers();
      drawnItems.addLayer(layer);
      if (layer instanceof L.Polygon) {
        const latLngs = layer.getLatLngs()[0] as L.LatLng[];
        onPolygon(latLngs.map((point) => ({ lat: point.lat, lng: point.lng })));
      }
    });

    return () => {
      map.removeControl(drawControl);
      map.removeLayer(drawnItems);
    };
  }, [drawnItems, map, onPolygon]);

  return null;
}

function Recenter({ center }: { center: Coordinate }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng], center.lat === defaultCenter.lat ? 5 : 15);
  }, [center, map]);
  return null;
}

export default function FarmMap({ onSelection }: { onSelection: (selection: FarmSelection) => void }) {
  const [center, setCenter] = useState<Coordinate>(defaultCenter);
  const [polygon, setPolygon] = useState<FarmPolygon>([]);
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<NominatimPlace[]>([]);
  const [placeName, setPlaceName] = useState<string>();
  const [state, setState] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function pickPoint(point: Coordinate) {
    setCenter(point);
    if (polygon.length === 0) {
      const delta = 0.001;
      setPolygon([
        { lat: point.lat - delta, lng: point.lng - delta },
        { lat: point.lat - delta, lng: point.lng + delta },
        { lat: point.lat + delta, lng: point.lng + delta },
        { lat: point.lat + delta, lng: point.lng - delta }
      ]);
    }
  }

  async function searchVillage() {
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch(apiUrl(`/farm/search?q=${encodeURIComponent(query)}`));
      const data = await response.json();
      if (!response.ok) throw new Error(apiError(data, "Search failed."));
      setPlaces(data.places);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setLoading(false);
    }
  }

  function choosePlace(place: NominatimPlace) {
    setCenter({ lat: place.lat, lng: place.lng });
    setPlaceName(place.displayName);
    setState(place.state);
    setPlaces([]);
    setQuery(place.displayName.split(",")[0] ?? place.displayName);
  }

  function submitSelection() {
    const selection = { center, polygon, placeName, state };
    localStorage.setItem("kisan-farm", JSON.stringify(selection));
    onSelection(selection);
  }

  return (
    <section className="grid gap-4 lg:grid-cols-[360px_1fr]">
      <div className="rounded-lg border border-green-900/10 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-semibold text-green-800">
          <MapPin size={18} />
          Select farm location
        </div>
        <div className="mt-4 flex gap-2">
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && searchVillage()}
            className="min-w-0 flex-1 rounded-md border border-green-900/15 px-3 py-2 text-sm outline-none focus:border-green-700"
            placeholder="Search village, district"
          />
          <button
            onClick={searchVillage}
            className="rounded-md bg-green-700 px-3 py-2 text-white transition hover:bg-green-800"
            aria-label="Search village"
          >
            <Search size={18} />
          </button>
        </div>

        {loading && <p className="mt-3 text-sm text-green-700">Searching Indian villages...</p>}
        {error && <p className="mt-3 rounded-md bg-red-50 p-2 text-sm text-red-700">{error}</p>}

        {places.length > 0 && (
          <div className="mt-3 max-h-52 overflow-auto rounded-md border border-green-900/10">
            {places.map((place) => (
              <button
                key={`${place.lat}-${place.lng}-${place.displayName}`}
                onClick={() => choosePlace(place)}
                className="block w-full border-b border-green-900/10 px-3 py-2 text-left text-sm hover:bg-green-50"
              >
                <span className="font-medium text-green-950">{place.displayName.split(",").slice(0, 2).join(",")}</span>
                <span className="block text-xs text-green-800/70">{place.state ?? "India"}</span>
              </button>
            ))}
          </div>
        )}

        <div className="mt-4 rounded-md bg-green-50 p-3 text-sm text-green-950">
          <p className="font-semibold">Captured coordinates</p>
          <p className="mt-1">Lat: {center.lat.toFixed(6)}</p>
          <p>Lng: {center.lng.toFixed(6)}</p>
          <p className="mt-2">Boundary points: {polygon.length}</p>
        </div>

        <button
          onClick={() => navigator.geolocation?.getCurrentPosition((pos) => pickPoint({ lat: pos.coords.latitude, lng: pos.coords.longitude }))}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border border-green-700 px-3 py-2 text-sm font-semibold text-green-800"
        >
          <LocateFixed size={16} />
          Use my location
        </button>

        <button
          onClick={submitSelection}
          className="mt-3 w-full rounded-md bg-lime-500 px-4 py-3 font-bold text-green-950 transition hover:bg-lime-400"
        >
          Analyze My Farm
        </button>
      </div>

      <div className="h-[560px] overflow-hidden rounded-lg border border-green-900/10 bg-white p-2 shadow-sm">
        <MapContainer center={[center.lat, center.lng]} zoom={5} scrollWheelZoom>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Recenter center={center} />
          <ClickCapture onPick={pickPoint} />
          <DrawControl onPolygon={setPolygon} />
          <Marker position={[center.lat, center.lng]} icon={markerIcon}>
            <Popup>Farm center</Popup>
          </Marker>
          {polygon.length > 2 && <Polygon positions={polygon.map((point) => [point.lat, point.lng])} pathOptions={{ color: "#16a34a" }} />}
        </MapContainer>
      </div>
    </section>
  );
}
