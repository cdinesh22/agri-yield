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
      lon: String(lon),
      lat: String(lat),
      property: ["phh2o", "soc"].join(","),
      depth: "0-5cm",
    });
    const url = `https://rest.isric.org/soilgrids/v2.0/properties/query?${params.toString()}`;
    const res = await fetchWithTimeout(url, { next: { revalidate: 86400 } });
    if (!res.ok) throw new Error("soil fetch failed");
    const json = await res.json();

    const layers = json?.properties?.layers as any[] | undefined;
    let ph: number | undefined;
    let socTopsoil: number | undefined;
    if (layers) {
      for (const layer of layers) {
        const name = layer?.name;
        const vals = layer?.depths?.[0]?.values;
        if (!vals) continue;
        const meanVal = Number(vals?.mean ?? vals?.Q0_50 ?? vals?.Q0_5);
        if (!Number.isFinite(meanVal)) continue;
        if (name === "phh2o") ph = meanVal;
        if (name === "soc") socTopsoil = meanVal;
      }
    }

    return NextResponse.json({ raw: json, features: { ph, socTopsoil } });
  } catch (err) {
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
