from __future__ import annotations

import base64
import os
from datetime import datetime, timedelta, timezone
from io import BytesIO
from typing import Any

import httpx
import numpy as np
import tifffile

from backend.app.models import Coordinate, SatelliteRequest, SatelliteResult

TOKEN_URL = "https://services.sentinel-hub.com/oauth/token"
PROCESS_URL = "https://services.sentinel-hub.com/api/v1/process"
CATALOG_URL = "https://services.sentinel-hub.com/api/v1/catalog/1.0.0/search"

TRUE_COLOR_EVALSCRIPT = """
//VERSION=3
function setup() {
  return { input: ["B02", "B03", "B04", "dataMask"], output: { bands: 4 } };
}
function evaluatePixel(sample) {
  return [2.5 * sample.B04, 2.5 * sample.B03, 2.5 * sample.B02, sample.dataMask];
}
"""

NDVI_EVALSCRIPT = """
//VERSION=3
function setup() {
  return { input: ["B04", "B08", "dataMask"], output: { bands: 4 } };
}
function evaluatePixel(sample) {
  var ndvi = (sample.B08 - sample.B04) / (sample.B08 + sample.B04);
  var color = [0.55, 0.27, 0.07];
  if (ndvi > 0.2) color = [0.94, 0.82, 0.23];
  if (ndvi > 0.4) color = [0.55, 0.73, 0.22];
  if (ndvi > 0.6) color = [0.17, 0.55, 0.19];
  if (ndvi > 0.75) color = [0.02, 0.35, 0.12];
  return [color[0], color[1], color[2], sample.dataMask];
}
"""

AVERAGE_NDVI_EVALSCRIPT = """
//VERSION=3
function setup() {
  return { input: ["B04", "B08", "dataMask"], output: { bands: 1, sampleType: "FLOAT32" } };
}
function evaluatePixel(sample) {
  if (sample.dataMask === 0) return [NaN];
  return [(sample.B08 - sample.B04) / (sample.B08 + sample.B04)];
}
"""


def get_bbox(polygon: list[Coordinate], center: Coordinate) -> tuple[float, float, float, float]:
    points = polygon if len(polygon) > 2 else [center]
    lngs = [point.lng for point in points]
    lats = [point.lat for point in points]
    padding = 0.0006 if len(polygon) > 2 else 0.006
    return (
        min(lngs) - padding,
        min(lats) - padding,
        max(lngs) + padding,
        max(lats) + padding,
    )


async def get_token(client: httpx.AsyncClient) -> str:
    client_id = os.getenv("SENTINEL_HUB_CLIENT_ID")
    client_secret = os.getenv("SENTINEL_HUB_CLIENT_SECRET")
    if not client_id or not client_secret:
        raise RuntimeError("Missing Sentinel Hub credentials. Add SENTINEL_HUB_CLIENT_ID and SENTINEL_HUB_CLIENT_SECRET to .env.local.")

    response = await client.post(
        TOKEN_URL,
        data={
            "grant_type": "client_credentials",
            "client_id": client_id,
            "client_secret": client_secret,
        },
        headers={"content-type": "application/x-www-form-urlencoded"},
    )
    if response.status_code >= 400:
        raise RuntimeError(f"Sentinel Hub authentication failed with status {response.status_code}.")
    return response.json()["access_token"]


async def latest_scene(client: httpx.AsyncClient, token: str, bbox: tuple[float, float, float, float]) -> dict[str, Any]:
    to_date = datetime.now(timezone.utc)
    from_date = to_date - timedelta(days=45)
    response = await client.post(
        CATALOG_URL,
        headers={"authorization": f"Bearer {token}", "content-type": "application/json"},
        json={
            "collections": ["sentinel-2-l2a"],
            "bbox": list(bbox),
            "datetime": f"{from_date.isoformat()}/{to_date.isoformat()}",
            "limit": 1,
            "query": {"eo:cloud_cover": {"lt": 30}},
            "sortby": [{"field": "properties.datetime", "direction": "desc"}],
        },
    )
    if response.status_code >= 400:
        raise RuntimeError(f"Sentinel Hub catalog search failed ({response.status_code}): {response.text[:240]}")

    features = response.json().get("features", [])
    if not features:
        raise RuntimeError("No recent low-cloud Sentinel-2 L2A scene found for this farm. Try a larger boundary or refresh later.")

    props = features[0].get("properties", {})
    scene_datetime = props.get("datetime")
    if not scene_datetime:
        raise RuntimeError("Sentinel Hub catalog returned a scene without an acquisition date.")

    acquired = datetime.fromisoformat(scene_datetime.replace("Z", "+00:00"))
    return {
        "datetime": scene_datetime,
        "cloud_cover": props.get("eo:cloud_cover"),
        "from": (acquired - timedelta(hours=12)).isoformat(),
        "to": (acquired + timedelta(hours=12)).isoformat(),
    }


def process_payload(bbox: tuple[float, float, float, float], evalscript: str, scene: dict[str, Any], output_format: str) -> dict[str, Any]:
    return {
        "input": {
            "bounds": {
                "bbox": list(bbox),
                "properties": {"crs": "http://www.opengis.net/def/crs/EPSG/0/4326"},
            },
            "data": [
                {
                    "type": "sentinel-2-l2a",
                    "dataFilter": {
                        "timeRange": {"from": scene["from"], "to": scene["to"]},
                        "maxCloudCoverage": 30,
                        "mosaickingOrder": "leastCC",
                    },
                }
            ],
        },
        "output": {
            "width": 512 if output_format == "image/png" else 64,
            "height": 512 if output_format == "image/png" else 64,
            "responses": [{"identifier": "default", "format": {"type": output_format}}],
        },
        "evalscript": evalscript,
    }


async def fetch_process(client: httpx.AsyncClient, token: str, bbox: tuple[float, float, float, float], evalscript: str, scene: dict[str, Any], output_format: str) -> bytes:
    response = await client.post(
        PROCESS_URL,
        headers={
            "authorization": f"Bearer {token}",
            "content-type": "application/json",
            "accept": output_format,
        },
        json=process_payload(bbox, evalscript, scene, output_format),
    )
    if response.status_code >= 400:
        raise RuntimeError(f"Sentinel Hub imagery request failed ({response.status_code}): {response.text[:240]}")
    return response.content


def png_data_url(image_bytes: bytes) -> str:
    encoded = base64.b64encode(image_bytes).decode("ascii")
    return f"data:image/png;base64,{encoded}"


def average_ndvi(tiff_bytes: bytes) -> float:
    raster = tifffile.imread(BytesIO(tiff_bytes))
    values = np.asarray(raster, dtype=np.float32).reshape(-1)
    valid = values[np.isfinite(values) & (values >= -1) & (values <= 1)]
    if valid.size == 0:
        raise RuntimeError("No valid NDVI pixels found. Try a larger farm boundary or a less cloudy date range.")
    return float(np.mean(valid))


async def fetch_sentinel_imagery(request: SatelliteRequest) -> SatelliteResult:
    bbox = get_bbox(request.polygon, request.center)
    async with httpx.AsyncClient(timeout=45) as client:
        token = await get_token(client)
        scene = await latest_scene(client, token, bbox)
        true_color_bytes, ndvi_png_bytes, ndvi_tiff_bytes = await asyncio_gather(
            fetch_process(client, token, bbox, TRUE_COLOR_EVALSCRIPT, scene, "image/png"),
            fetch_process(client, token, bbox, NDVI_EVALSCRIPT, scene, "image/png"),
            fetch_process(client, token, bbox, AVERAGE_NDVI_EVALSCRIPT, scene, "image/tiff"),
        )

    ndvi = average_ndvi(ndvi_tiff_bytes)
    return SatelliteResult(
        acquisitionDate=scene["datetime"],
        bbox=bbox,
        trueColorImage=png_data_url(true_color_bytes),
        ndviImage=png_data_url(ndvi_png_bytes),
        ndvi=round(ndvi, 2),
        cloudCover=scene.get("cloud_cover"),
    )


async def asyncio_gather(*tasks):
    import asyncio

    return await asyncio.gather(*tasks)
