import os
from dotenv import load_dotenv
import base64
from datetime import datetime, timedelta
from typing import List, Optional

import ee
from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel

load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), ".env"))

app = FastAPI(title="GEE NDVI Service")

# ---- Auth / Initialization ----
SERVICE_ACCOUNT = os.getenv("GEE_SERVICE_ACCOUNT")
PRIVATE_KEY_JSON_B64 = os.getenv("GEE_PRIVATE_KEY_JSON_B64")
PRIVATE_KEY_PATH = os.getenv("GEE_PRIVATE_KEY_PATH")

_initialized = False


def init_ee():
    global _initialized
    if _initialized:
        return
    creds = None
    if PRIVATE_KEY_JSON_B64:
        key_json = base64.b64decode(PRIVATE_KEY_JSON_B64).decode("utf-8")
        creds = ee.ServiceAccountCredentials(SERVICE_ACCOUNT, key_data=key_json)
    elif PRIVATE_KEY_PATH:
        creds = ee.ServiceAccountCredentials(SERVICE_ACCOUNT, PRIVATE_KEY_PATH)
    else:
        raise RuntimeError("Missing GEE credentials. Set GEE_SERVICE_ACCOUNT and (GEE_PRIVATE_KEY_JSON_B64 or GEE_PRIVATE_KEY_PATH)")
    ee.Initialize(creds)
    _initialized = True


class NdviPoint(BaseModel):
    date: str
    ndvi: float


class NdviResponse(BaseModel):
    series: List[NdviPoint]


@app.get("/health")
async def health():
    return {"ok": True}


@app.get("/ndvi", response_model=NdviResponse)
async def ndvi(
    lat: float = Query(..., ge=-90, le=90),
    lon: float = Query(..., ge=-180, le=180),
    start: Optional[str] = Query(None),
    end: Optional[str] = Query(None),
    window_days: int = Query(10, ge=5, le=30),
    max_cloud_prob: int = Query(40, ge=0, le=100),
):
    try:
        init_ee()
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"EE init failed: {e}")

    # Dates
    end_dt = datetime.strptime(end, "%Y-%m-%d") if end else datetime.utcnow()
    start_dt = datetime.strptime(start, "%Y-%m-%d") if start else end_dt - timedelta(days=60)

    # Geometry: point buffer ~250m
    geom = ee.Geometry.Point([lon, lat]).buffer(250)

    # Sentinel-2 SR + Cloud Probability
    s2_sr = ee.ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
    s2_cloud = ee.ImageCollection("COPERNICUS/S2_CLOUD_PROBABILITY")

    col = s2_sr.filterDate(start_dt.strftime("%Y-%m-%d"), end_dt.strftime("%Y-%m-%d")).filterBounds(geom)
    cloud = s2_cloud.filterDate(start_dt.strftime("%Y-%m-%d"), end_dt.strftime("%Y-%m-%d")).filterBounds(geom)

    # Join cloud probability
    joined = ee.ImageCollection(ee.Join.saveFirst("cloud").apply(
        primary=col,
        secondary=cloud,
        condition=ee.Filter.equals(leftField='system:index', rightField='system:index')
    ))

    def add_cloud_prob(img):
        cp = ee.Image(img.get("cloud")).select("probability")
        return img.addBands(cp.rename("cloud_prob"))

    with_cp = joined.map(add_cloud_prob)

    # Filter by cloud probability
    filtered = with_cp.filter(ee.Filter.lte("cloud_prob", max_cloud_prob))

    # Compute NDVI per image
    def to_ndvi(img):
        ndvi = img.normalizedDifference(["B8", "B4"]).rename("NDVI")
        return ndvi.set('system:time_start', img.get('system:time_start'))

    ndvi_col = filtered.map(to_ndvi)

    # Temporal windows
    series = []
    cur = start_dt
    while cur <= end_dt:
        win_start = ee.Date(cur.strftime("%Y-%m-%d"))
        win_end = ee.Date((cur + timedelta(days=window_days)).strftime("%Y-%m-%d"))
        win = ndvi_col.filterDate(win_start, win_end)
        # Median composite
        comp = win.median()
        # Reduce over geometry
        val = comp.reduceRegion(
            reducer=ee.Reducer.mean(),
            geometry=geom,
            scale=20,
            maxPixels=1e8
        ).get("NDVI")
        try:
            v = ee.Number(val).getInfo()
        except Exception:
            v = None
        if isinstance(v, (int, float)):
            series.append(NdviPoint(date=cur.strftime("%Y-%m-%d"), ndvi=float(v)))
        cur = cur + timedelta(days=window_days)

    if not series:
        # try simple fallback using entire range
        try:
            comp = ndvi_col.median()
            val = comp.reduceRegion(ee.Reducer.mean(), geom, 20, maxPixels=1e8).get("NDVI")
            v = ee.Number(val).getInfo()
            if isinstance(v, (int, float)):
                series.append(NdviPoint(date=end_dt.strftime("%Y-%m-%d"), ndvi=float(v)))
        except Exception:
            pass

    return {"series": [s.dict() for s in series]}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=int(os.getenv("PORT", "8080")))
