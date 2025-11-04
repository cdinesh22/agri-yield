import { NextRequest, NextResponse } from "next/server";

const DEFAULT_TIMEOUT_MS = 7000;
async function fetchWithTimeout(url: string, init?: RequestInit & { timeoutMs?: number }) {
  const controller = new AbortController();
  const to = setTimeout(() => controller.abort(), init?.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  try {
    const res = await fetch(url, { ...init, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(to);
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const lat = Number(searchParams.get("lat"));
    const lon = Number(searchParams.get("lon"));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
      return NextResponse.json({ error: "lat/lon required" }, { status: 400 });
    }

    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      daily: [
        "temperature_2m_mean",
        "precipitation_sum",
        "et0_fao_evapotranspiration",
      ].join(","),
      past_days: "14",
      forecast_days: "7",
      timezone: "auto",
    });
    const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
    const res = await fetchWithTimeout(url, { next: { revalidate: 3600 } });
    if (!res.ok) throw new Error("weather fetch failed");
    const json = await res.json();

    const d = json?.daily || {};
    const mean = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : undefined);
    const sum = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) : undefined);

    const features = {
      tempMeanC: mean((d.temperature_2m_mean || []).map(Number)),
      rainSumMm: sum((d.precipitation_sum || []).map(Number)),
      et0SumMm: sum((d.et0_fao_evapotranspiration || []).map(Number)),
    };

    return NextResponse.json({ raw: json, features });
  } catch (err) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
