 import { NextRequest, NextResponse } from "next/server";
 import { generateNdviSeries, ndviStats } from "@/lib/ndvi";
 
 type WeatherFeatures = {
   tempMeanC?: number;
   rainSumMm?: number;
   et0SumMm?: number;
 };
 
 type SoilFeatures = {
   ph?: number; // pH in H2O (0-14)
   socTopsoil?: number; // g/kg or % proxy
 };
 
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
 
 async function fetchWeather(lat: number, lon: number): Promise<WeatherFeatures> {
   try {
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
     const res = await fetchWithTimeout(url, { next: { revalidate: 3600 }, timeoutMs: DEFAULT_TIMEOUT_MS });
     if (!res.ok) throw new Error("weather fetch failed");
     const json = await res.json();
     const d = json?.daily || {};
     const n = Array.isArray(d?.time) ? d.time.length : 0;
     if (!n) return {};
     const mean = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : undefined);
     const sum = (arr: number[]) => (arr.length ? arr.reduce((a, b) => a + b, 0) : undefined);
     const tempMeanC = mean((d.temperature_2m_mean || []).map(Number));
     const rainSumMm = sum((d.precipitation_sum || []).map(Number));
     const et0SumMm = sum((d.et0_fao_evapotranspiration || []).map(Number));
     return { tempMeanC, rainSumMm, et0SumMm };
   } catch (_) {
     return {};
   }
 }
 
 async function fetchSoil(lat: number, lon: number): Promise<SoilFeatures> {
   try {
     const params = new URLSearchParams({
       lon: String(lon),
       lat: String(lat),
       property: ["phh2o", "soc"].join(","),
       depth: "0-5cm",
     });
     const url = `https://rest.isric.org/soilgrids/v2.0/properties/query?${params.toString()}`;
     const res = await fetchWithTimeout(url, { next: { revalidate: 86400 }, timeoutMs: DEFAULT_TIMEOUT_MS });
     if (!res.ok) throw new Error("soil fetch failed");
     const json = await res.json();
     const layers = json?.properties?.layers as any[] | undefined;
     if (!layers) return {};
     let ph: number | undefined;
     let socTopsoil: number | undefined;
     for (const layer of layers) {
       const name = layer?.name;
       const vals = layer?.depths?.[0]?.values;
       if (!vals) continue;
       // Choose representative statistic
       const meanVal = Number(vals?.mean ?? vals?.Q0_50 ?? vals?.Q0_5);
       if (!Number.isFinite(meanVal)) continue;
       if (name === "phh2o") ph = meanVal; // already in pH units
       if (name === "soc") socTopsoil = meanVal; // g/kg
     }
     return { ph, socTopsoil };
   } catch (_) {
     return {};
   }
 }
 
 export async function POST(req: NextRequest) {
   try {
     const body = await req.json().catch(() => ({}));
     const {
       crop = "Wheat",
       areaHa = 1,
       lat = 0,
       lon = 0,
       sowingDate,
       irrigationLevel = 50,
       fertilizerLevel = 50,
     } = body || {};
 
     const [weather, soil] = await Promise.all([
       fetchWeather(Number(lat), Number(lon)),
       fetchSoil(Number(lat), Number(lon)),
     ]);

     // NDVI: try internal API first (it proxies to external if configured), fallback to stub
     let ndviSeries = [] as ReturnType<typeof generateNdviSeries>;
     let ndvi = { mean: undefined as number | undefined, trend: undefined as number | undefined };
     try {
       const base = req.nextUrl.origin;
       const end = new Date();
       const start = new Date(end.getTime() - 60 * 86400000);
       const url = `${base}/api/ndvi?lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lon))}&start=${start.toISOString().slice(0,10)}&end=${end.toISOString().slice(0,10)}`;
       const r = await fetchWithTimeout(url, { timeoutMs: DEFAULT_TIMEOUT_MS });
       if (r.ok) {
         const j = await r.json();
         if (Array.isArray(j?.series)) {
           ndviSeries = j.series;
           if (j?.stats && (typeof j.stats.mean === 'number' || typeof j.stats.trend === 'number')) {
             ndvi = j.stats;
           } else {
             ndvi = ndviStats(ndviSeries as any);
           }
         }
       }
     } catch (_) {}
     if (!ndviSeries?.length) {
       ndviSeries = generateNdviSeries({ sowingDate: sowingDate || undefined, seed: Math.abs(Math.floor((Number(lat) * 1000) ^ (Number(lon) * 1000))) % 1000, days: 60 });
       ndvi = ndviStats(ndviSeries);
     }
 
     // Baseline per crop
     const base = crop === "Rice" ? 3.5 : crop === "Maize" ? 4.2 : crop === "Soybean" ? 2.8 : 3.0;
     const irrigationBoost = (Number(irrigationLevel) - 50) * 0.01; // -0.5..+0.5
     const fertilizerBoost = (Number(fertilizerLevel) - 50) * 0.008; // -0.4..+0.4
 
     // Weather adjustments
     let weatherAdj = 0;
     if (typeof weather.tempMeanC === "number") {
       // Penalize extreme mean temps
       const diffFromOpt = Math.abs(weather.tempMeanC - 22);
       weatherAdj += -Math.min(0.6, diffFromOpt * 0.02);
     }
     if (typeof weather.rainSumMm === "number") {
       // Bonus for moderate rainfall, penalty if too low/high over the window
       const rain = weather.rainSumMm;
       const ideal = 50; // mm over recent window
       weatherAdj += 0.004 * Math.max(-50, Math.min(50, ideal - Math.abs(rain - ideal))); // approx -0.2..+0.2
     }
     if (typeof weather.et0SumMm === "number") {
       // High ET0 indicates water stress; small penalty
       weatherAdj += -Math.min(0.2, Math.max(0, (weather.et0SumMm - 35) * 0.005));
     }
 
     // Soil adjustments
     let soilAdj = 0;
     if (typeof soil.ph === "number") {
       const ph = soil.ph;
       const phPenalty = Math.abs(ph - 6.5) * 0.05; // farther from neutral => penalty
       soilAdj += -Math.min(0.5, phPenalty);
     }
     if (typeof soil.socTopsoil === "number") {
       // SOC as fertility proxy (g/kg), cap benefit
       const soc = soil.socTopsoil;
       soilAdj += Math.min(0.3, Math.max(-0.1, (soc - 10) * 0.005));
     }
 
     const latAdj = Math.max(0, 1 - Math.abs(Number(lat)) / 90) * 0.1; // small latitude adjustment
 
     // NDVI adjustments: upward trend -> bonus; very low mean -> penalty
     let ndviAdj = 0;
     if (typeof ndvi.trend === "number") {
       ndviAdj += Math.max(-0.2, Math.min(0.2, ndvi.trend * 0.6));
     }
     if (typeof ndvi.mean === "number" && ndvi.mean < 0.35) {
       ndviAdj -= 0.15;
     }

     const predicted = base + irrigationBoost + fertilizerBoost + weatherAdj + soilAdj + latAdj + ndviAdj;
     const predictedYieldTPerHa = Math.max(0.6, Number(predicted.toFixed(2)));
 
     // Confidence: higher if we had real features available
     const featureCoverage = [
       weather.tempMeanC,
       weather.rainSumMm,
       weather.et0SumMm,
       soil.ph,
       soil.socTopsoil,
       ndvi.mean,
       ndvi.trend,
     ].filter((v) => typeof v === "number").length;
     const confidence = Math.min(0.95, 0.6 + featureCoverage * 0.06);
 
     const recs: string[] = [];
     if (typeof weather.rainSumMm === "number" && weather.rainSumMm < 30) {
       recs.push("Low recent rainfall: schedule irrigation within 3 days if no rain is forecast.");
     }
     if (typeof soil.ph === "number" && (soil.ph < 5.8 || soil.ph > 7.5)) {
       recs.push("Soil pH suboptimal: consider soil amendments (lime/gypsum) after harvest.");
     }
     if (fertilizerLevel < 40) recs.push("Increase nitrogen split; avoid application before heavy rain.");
     if (typeof ndvi.trend === "number" && ndvi.trend < -0.05) {
       recs.push("NDVI trending down: check for water stress or pest/disease; irrigate if rainfall is low.");
     }
     if (sowingDate) recs.push("Monitor growth stage and align fertigation with crop stage.");
     if (recs.length === 0) recs.push("Maintain plan; monitor NDVI and weekly rainfall/ET trends.");
 
     return NextResponse.json({
       predictedYieldTPerHa,
       confidence,
       recommendations: recs,
       features: {
         weather,
         soil,
         ndvi: { stats: ndvi, series: ndviSeries },
       },
     });
   } catch (err) {
     return NextResponse.json({ error: "Bad Request" }, { status: 400 });
   }
 }
