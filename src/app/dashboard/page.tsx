"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useMotionValue, animate } from "framer-motion";
import { Sprout, Loader2, ArrowRight, MapPin, Calendar, Droplets, FlaskConical } from "lucide-react";

type PredictionResponse = {
  predictedYieldTPerHa: number;
  confidence: number;
  recommendations: string[];
  features?: {
    weather?: { tempMeanC?: number; rainSumMm?: number; et0SumMm?: number };
    soil?: { ph?: number; socTopsoil?: number };
  };
};

function CountUp({ value, duration = 0.8, decimals = 2 }: { value: number; duration?: number; decimals?: number }) {
  const mv = useMotionValue(0);
  const [display, setDisplay] = useState<string>(value.toFixed(decimals));
  useEffect(() => {
    mv.set(0);
    const controls = animate(mv, value, { duration, ease: "easeOut" });
    const unsub = mv.on("change", (v) => setDisplay((v as number).toFixed(decimals)));
    return () => { controls.stop(); unsub(); };
  }, [value]);
  return <span>{display}</span>;
}

export default function Dashboard() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const lastPayloadRef = useRef<any | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const [whatIfIrrigation, setWhatIfIrrigation] = useState<number | null>(null);
  const [whatIfFertilizer, setWhatIfFertilizer] = useState<number | null>(null);
  const [whatIfLoading, setWhatIfLoading] = useState(false);
  const [whatIfResult, setWhatIfResult] = useState<PredictionResponse | null>(null);
  const [toast, setToast] = useState<{ message: string; kind: "success" | "error" } | null>(null);
  const [yieldHistory, setYieldHistory] = useState<number[]>([]);
  const [ndviMode, setNdviMode] = useState<"NDVI" | "EVI">("NDVI");
  const [ndviHover, setNdviHover] = useState<{ i: number; x: number; y: number; v: number } | null>(null);
  const [presets, setPresets] = useState<{ name: string; data: any }[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<string>("");
  const [predictionHistory, setPredictionHistory] = useState<Array<{ ts: number; key: string; payload: any; result: PredictionResponse }>>([]);
  const [indiaData, setIndiaData] = useState<Record<string, { centroid: [number, number]; districts: Record<string, [number, number]> }>>({});
  const states = useMemo(() => Object.keys(indiaData), [indiaData]);
  const [stateName, setStateName] = useState<string>("");
  const districts = useMemo(() => (stateName ? Object.keys(indiaData[stateName]?.districts || {}) : []), [stateName, indiaData]);
  const [districtName, setDistrictName] = useState<string>("");
  const [districtKnown, setDistrictKnown] = useState<boolean | null>(null);
  const resultCardRef = useRef<HTMLDivElement | null>(null);
  const districtSuggestions = useMemo(() => {
    const q = (districtName || "").toLowerCase().trim();
    if (!q) return [] as string[];
    return districts.filter(d => d.toLowerCase().includes(q)).slice(0, 8);
  }, [districtName, districts]);
  const [mandalsData, setMandalsData] = useState<Record<string, [number, number]>>({});
  const [mandalName, setMandalName] = useState<string>("");
  const [mandalKnown, setMandalKnown] = useState<boolean | null>(null);
  const mandalSuggestions = useMemo(() => {
    const keys = Object.keys(mandalsData || {});
    const q = (mandalName || "").toLowerCase().trim();
    if (!q) return [] as string[];
    return keys.filter(k => k.toLowerCase().includes(q)).slice(0, 8);
  }, [mandalsData, mandalName]);

  // Deterministic tiny jitter around state centroid for districts missing coordinates
  function jitterFromName(name: string): [number, number] {
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
    const dx = ((h & 0xff) / 255 - 0.5) * 0.8; // ~±0.4 deg
    const dy = (((h >> 8) & 0xff) / 255 - 0.5) * 0.8;
    return [dy, dx];
  }

  function haversine(a: [number, number], b: [number, number]) {
    const toRad = (x: number) => (x * Math.PI) / 180;
    const R = 6371;
    const dLat = toRad(b[0] - a[0]);
    const dLon = toRad(b[1] - a[1]);
    const lat1 = toRad(a[0]);
    const lat2 = toRad(b[0]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }

  async function useMyLocation() {
    try {
      if (!("geolocation" in navigator)) { showToast("Geolocation not supported", "error"); return; }
      const position: GeolocationPosition = await new Promise((resolve, reject) => navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 8000 }));
      const lat = position.coords.latitude; const lon = position.coords.longitude;
      let bestState = stateName; let bestDistrict = districtName; let bestDist = Infinity;
      const statesList = Object.keys(indiaData || {});
      for (const s of statesList) {
        const dmap = (indiaData as any)[s]?.districts || {} as Record<string, [number, number]>;
        for (const d of Object.keys(dmap)) {
          const dist = haversine([lat, lon], dmap[d]);
          if (dist < bestDist) { bestDist = dist; bestState = s; bestDistrict = d; }
        }
      }
      if (bestState) setStateName(bestState);
      if (bestDistrict) setDistrictName(bestDistrict);
      setDistrictKnown(true);
      try {
        const stateSlug = bestState.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        const distSlug = bestDistrict.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
        const url = `/data/${stateSlug}/${distSlug}-mandals.json`;
        const resp = await fetch(url, { cache: "force-cache" });
        if (resp.ok) {
          const json = await resp.json();
          const mandals = (json?.mandals || {}) as Record<string, [number, number]>;
          setMandalsData(mandals);
          let bestMandal = ""; let bestM = Infinity;
          for (const m of Object.keys(mandals)) {
            const dist = haversine([lat, lon], mandals[m]);
            if (dist < bestM) { bestM = dist; bestMandal = m; }
          }
          if (bestMandal) { setMandalName(bestMandal); setMandalKnown(true); }
        }
      } catch {}
      showToast("Location filled from GPS", "success");
    } catch (e: any) {
      showToast(e?.message || "Could not access GPS", "error");
    }
  }

  // Load India dataset (prefer consolidated file, fallback to legacy)
  useEffect(() => {
    (async () => {
      try {
        const urls = [
          "/data/india-states-districts.json",
          "/data/india-districts.json"
        ];
        for (const url of urls) {
          try {
            const resp = await fetch(url, { cache: "force-cache" });
            if (!resp.ok) continue;
            const json = await resp.json();
            setIndiaData(json);
            const keys = Object.keys(json);
            if (keys.length && !stateName) setStateName(keys[0]);
            break;
          } catch {}
        }
      } catch {}
    })();
  }, []);

  // Keep district selection valid when state changes
  useEffect(() => {
    if (!stateName) return;
    const ds = Object.keys(indiaData[stateName]?.districts || {});
    if (!districtName && ds.length) setDistrictName("");
    setDistrictKnown(null);
    setMandalsData({});
    setMandalName("");
    setMandalKnown(null);
  }, [stateName, indiaData]);

  // Try to load a full list for the chosen state if an extended dataset exists in /data
  useEffect(() => {
    if (!stateName) return;
    const slug = stateName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    (async () => {
      try {
        const url = `/data/${slug}-districts.json`;
        const resp = await fetch(url, { cache: "force-cache" });
        if (!resp.ok) return;
        const ext = await resp.json();
        const extState = ext[stateName];
        if (!extState) return;
        setIndiaData((prev) => ({
          ...prev,
          [stateName]: {
            centroid: extState.centroid || prev[stateName]?.centroid,
            districts: { ...(prev[stateName]?.districts || {}), ...(extState.districts || {}) },
          },
        }));
      } catch {}
    })();
  }, [stateName]);

  // Load mandals for the chosen district if available: /data/<state>/<district>-mandals.json
  useEffect(() => {
    if (!stateName || !districtName) { setMandalsData({}); return; }
    const stateSlug = stateName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    const distSlug = districtName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    (async () => {
      try {
        const url = `/data/${stateSlug}/${distSlug}-mandals.json`;
        const resp = await fetch(url, { cache: "force-cache" });
        if (!resp.ok) { setMandalsData({}); return; }
        const json = await resp.json();
        const data = (json?.mandals || {}) as Record<string, [number, number]>;
        setMandalsData(data);
      } catch { setMandalsData({}); }
    })();
  }, [stateName, districtName]);

  // Prefill from localStorage
  useEffect(() => {
    try {
      const raw = localStorage.getItem("dashboardForm");
      if (!raw) return;
      const saved = JSON.parse(raw);
      const f = formRef.current;
      if (!f) return;
      if (saved.crop) (f.elements.namedItem("crop") as HTMLSelectElement).value = saved.crop;
      if (saved.areaHa) (f.elements.namedItem("areaHa") as HTMLInputElement).value = String(saved.areaHa);
      if (saved.stateName) setStateName(saved.stateName);
      if (saved.districtName) setDistrictName(saved.districtName);
      if (saved.sowingDate) (f.elements.namedItem("sowingDate") as HTMLInputElement).value = saved.sowingDate;
      if (saved.irrigationType) (f.elements.namedItem("irrigationType") as HTMLSelectElement).value = saved.irrigationType;
      if (saved.fertility) (f.elements.namedItem("fertility") as HTMLSelectElement).value = saved.fertility;
      if (saved.soilType) (f.elements.namedItem("soilType") as HTMLSelectElement).value = saved.soilType;
    } catch {}
  }, []);

  // Load yield history & field presets
  useEffect(() => {
    try {
      const ph = JSON.parse(localStorage.getItem("yieldHistory") || "[]");
      if (Array.isArray(ph)) setYieldHistory(ph.slice(-30));
    } catch {}
    try {
      const p = JSON.parse(localStorage.getItem("fieldPresets") || "[]");
      if (Array.isArray(p)) setPresets(p);
    } catch {}
    try {
      const hist = JSON.parse(localStorage.getItem("predictionHistory") || "[]");
      if (Array.isArray(hist)) setPredictionHistory(hist);
    } catch {}
  }, []);

  function showToast(message: string, kind: "success" | "error" = "success") {
    setToast({ message, kind });
    setTimeout(() => setToast(null), 2500);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    const form = e.currentTarget;
    const formData = new FormData(form);

    const stateNameForm = stateName;
    const districtNameForm = districtName;
    let locTuple: [number, number] | undefined = undefined;
    if (mandalName && mandalsData && mandalsData[mandalName]) {
      locTuple = mandalsData[mandalName];
    }
    if (!locTuple) {
      locTuple = (indiaData as any)?.[stateNameForm]?.districts?.[districtNameForm] as [number, number] | undefined;
    }
    if (!locTuple) {
      const sc = (indiaData as any)?.[stateNameForm]?.centroid as [number, number] | undefined;
      if (sc) {
        const [jy, jx] = jitterFromName(mandalName || districtNameForm || stateNameForm);
        locTuple = [sc[0] + jy, sc[1] + jx];
      }
    }
    const irrigationType = String(formData.get("irrigationType") || "Rainfed");
    const fertility = String(formData.get("fertility") || "Medium");
    const soilType = String(formData.get("soilType") || "Alluvial");
    const irrigationLevel = irrigationType === "Rainfed" ? 35 : irrigationType === "Canal" ? 60 : 80;
    const fertilizerLevel = fertility === "Low" ? 35 : fertility === "High" ? 70 : 50;
    const payload = {
      crop: String(formData.get("crop") || ""),
      areaHa: Number(formData.get("areaHa") || 1),
      lat: Number(locTuple?.[0] ?? 0),
      lon: Number(locTuple?.[1] ?? 0),
      sowingDate: String(formData.get("sowingDate") || ""),
      irrigationLevel,
      fertilizerLevel,
      stateName: stateNameForm,
      districtName: districtNameForm,
      mandalName,
      irrigationType,
      fertility,
      soilType,
    };

    // Basic validation
    if (!(payload.areaHa > 0)) {
      setLoading(false);
      setError("Area must be greater than 0");
      return;
    }
    if (!locTuple) {
      setLoading(false);
      setError("Please select a valid state and district in India");
      return;
    }
    if (!payload.sowingDate) {
      setLoading(false);
      setError("Please select a sowing date");
      return;
    }

    try {
      const res = await fetch("/api/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data = (await res.json()) as PredictionResponse;
      setResult(data);
      lastPayloadRef.current = payload;
      setWhatIfIrrigation(payload.irrigationLevel);
      setWhatIfFertilizer(payload.fertilizerLevel);
      setWhatIfResult(null);
      // persist form
      try { localStorage.setItem("dashboardForm", JSON.stringify(payload)); } catch {}
      // append to yield history
      try {
        const next = [...yieldHistory, data.predictedYieldTPerHa].slice(-30);
        setYieldHistory(next);
        localStorage.setItem("yieldHistory", JSON.stringify(next));
      } catch {}
      // store full prediction history
      try {
        const key = `${payload.crop}|${payload.stateName ?? ''}|${payload.districtName ?? ''}|${payload.mandalName ?? ''}`;
        const entry = { ts: Date.now(), key, payload, result: data };
        const hist = [...predictionHistory, entry].slice(-200);
        setPredictionHistory(hist);
        localStorage.setItem("predictionHistory", JSON.stringify(hist));
      } catch {}
      showToast("Prediction ready", "success");
    } catch (err: any) {
      setError(err?.message || "Something went wrong");
      showToast(err?.message || "Prediction failed", "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-emerald-50 via-teal-50 to-emerald-100 text-zinc-900 dark:text-zinc-100 dark:bg-gradient-to-b dark:from-emerald-950 dark:via-zinc-950 dark:to-emerald-950">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 left-1/2 h-96 w-[1100px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-emerald-300/30 via-teal-200/20 to-transparent blur-3xl dark:from-emerald-700/20 dark:via-teal-600/15 dark:to-transparent" />
        <div className="absolute -bottom-24 left-1/3 h-96 w-[1000px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-sky-300/30 via-cyan-200/20 to-transparent blur-3xl dark:from-sky-700/20 dark:via-cyan-600/15 dark:to-transparent" />
        <div className="absolute -bottom-20 right-0 h-72 w-[700px] rounded-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-rose-300/20 via-pink-200/10 to-transparent blur-3xl dark:from-rose-700/15 dark:via-pink-700/10 dark:to-transparent" />
      </div>
      <div className="mx-auto w-full max-w-6xl px-6 sm:px-8 lg:px-10 py-10">
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/70 px-3 py-1 text-sm text-emerald-800 shadow-sm backdrop-blur dark:border-emerald-800/40 dark:bg-emerald-900/40 dark:text-emerald-200">
            <Sprout className="h-4 w-4" /> Dashboard
          </div>

        {/* Field presets manager */}
        <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
          <select
            value={selectedPreset}
            onChange={(e) => setSelectedPreset(e.target.value)}
            className="rounded-md border border-zinc-300 bg-white px-2 py-1 dark:border-zinc-700 dark:bg-zinc-800"
          >
            <option value="">Select preset…</option>
            {presets.map((p) => (
              <option key={p.name} value={p.name}>{p.name}</option>
            ))}
          </select>
          <button
            onClick={() => {
              const f = formRef.current; if (!f) return;
              const fd = new FormData(f);
              const data = {
                crop: String(fd.get("crop")||""),
                areaHa: Number(fd.get("areaHa")||1),
                stateName,
                districtName,
                sowingDate: String(fd.get("sowingDate")||""),
                irrigationType: String(fd.get("irrigationType")||"Rainfed"),
                fertility: String(fd.get("fertility")||"Medium"),
                soilType: String(fd.get("soilType")||"Alluvial"),
              };
              const name = prompt("Preset name?")?.trim(); if (!name) return;
              const next = presets.filter(p=>p.name!==name).concat({ name, data });
              setPresets(next);
              try { localStorage.setItem("fieldPresets", JSON.stringify(next)); } catch {}
              setSelectedPreset(name);
              showToast("Preset saved", "success");
            }}
            className="rounded-full border border-emerald-300 bg-white px-3 py-1 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800/40 dark:bg-zinc-900 dark:text-emerald-300"
          >Save preset</button>
          <button
            onClick={() => {
              const p = presets.find(x=>x.name===selectedPreset); if (!p) return;
              const f = formRef.current; if (!f) return;
              (f.elements.namedItem("crop") as HTMLSelectElement).value = p.data.crop;
              (f.elements.namedItem("areaHa") as HTMLInputElement).value = String(p.data.areaHa);
              setStateName(p.data.stateName || stateName);
              setDistrictName(p.data.districtName || "");
              (f.elements.namedItem("sowingDate") as HTMLInputElement).value = p.data.sowingDate;
              (f.elements.namedItem("irrigationType") as HTMLSelectElement).value = p.data.irrigationType;
              (f.elements.namedItem("fertility") as HTMLSelectElement).value = p.data.fertility;
              (f.elements.namedItem("soilType") as HTMLSelectElement).value = p.data.soilType;
              showToast("Preset applied", "success");
            }}
            className="rounded-full border border-zinc-300 bg-white px-3 py-1 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >Apply preset</button>
        </div>
          <h1 className="mt-3 text-2xl font-bold sm:text-3xl">Field Prediction & What-if</h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">Enter field details to get an instant prediction and actionable tips (uses live weather and soil data).</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Form */}
          <motion.form
            onSubmit={onSubmit}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            whileHover={{ y: -2, scale: 1.002 }}
            className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
            ref={formRef}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="text-sm font-medium">Crop</label>
                <select name="crop" required className="mt-1 w-full rounded-md border border-zinc-300 bg-white p-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 hover:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-800">
                  <option value="Wheat">Wheat</option>
                  <option value="Rice">Rice</option>
                  <option value="Maize">Maize</option>
                  <option value="Soybean">Soybean</option>
                  <option value="Cotton">Cotton</option>
                  <option value="Groundnut">Groundnut</option>
                  <option value="Sugarcane">Sugarcane</option>
                  <option value="Sorghum">Sorghum</option>
                  <option value="Pearl Millet">Pearl Millet</option>
                  <option value="Mustard">Mustard</option>
                  <option value="Barley">Barley</option>
                  <option value="Sunflower">Sunflower</option>
                  <option value="Chickpea">Chickpea</option>
                  <option value="Pigeonpea">Pigeonpea</option>
                  <option value="Potato">Potato</option>
                  <option value="Tomato">Tomato</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium">Area (ha)</label>
                <input name="areaHa" type="number" min={0.1} step={0.1} defaultValue={1} required className="mt-1 w-full rounded-md border border-zinc-300 bg-white p-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 hover:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-800" />
              </div>

              <div>
                <label className="text-sm font-medium inline-flex items-center gap-1"><MapPin className="h-4 w-4" /> State</label>
                <select value={stateName} onChange={(e)=>setStateName(e.target.value)} required className="mt-1 w-full rounded-md border border-zinc-300 bg-white p-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 hover:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-800">
                  {states.map((s)=> (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="relative">
                <label className="text-sm font-medium">District</label>
                <input
                  type="text"
                  value={districtName}
                  onChange={(e)=>{
                    const v = e.target.value; setDistrictName(v);
                    const exists = !!(indiaData[stateName]?.districts && indiaData[stateName].districts[v]);
                    setDistrictKnown(v ? exists : null);
                  }}
                  placeholder="Enter district name"
                  required
                  className="mt-1 w-full rounded-md border border-zinc-300 bg-white p-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 hover:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-800"
                />
                {districtKnown === false && (
                  <div className="mt-1 text-xs text-amber-600 dark:text-amber-400">District not found in dataset for {stateName}. We'll still predict using state location.</div>
                )}
                {districtSuggestions.length > 0 && (
                  <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-auto rounded-md border border-zinc-200 bg-white shadow-md dark:border-zinc-700 dark:bg-zinc-900">
                    {districtSuggestions.map((s) => (
                      <li key={s}>
                        <button
                          type="button"
                          onClick={() => { setDistrictName(s); setDistrictKnown(true); }}
                          className="block w-full px-3 py-1.5 text-left text-sm hover:bg-emerald-50 dark:hover:bg-emerald-900/20"
                        >{s}</button>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-2">
                  <button type="button" onClick={useMyLocation} className="rounded-full border border-emerald-300 bg-white px-3 py-1 text-xs text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800/40 dark:bg-zinc-900 dark:text-emerald-300">Use my location</button>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium inline-flex items-center gap-1"><Calendar className="h-4 w-4" /> Sowing Date</label>
                <input name="sowingDate" type="date" required className="mt-1 w-full rounded-md border border-zinc-300 bg-white p-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 hover:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-800" />
              </div>

              <div>
                <label className="text-sm font-medium inline-flex items-center gap-1"><Droplets className="h-4 w-4" /> Irrigation Type</label>
                <select name="irrigationType" className="mt-1 w-full rounded-md border border-zinc-300 bg-white p-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 hover:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-800">
                  <option>Rainfed</option>
                  <option>Canal</option>
                  <option>Borewell</option>
                </select>
              </div>

              <div>
                <label className="text-sm font-medium inline-flex items-center gap-1"><FlaskConical className="h-4 w-4" /> Fertility Level</label>
                <select name="fertility" className="mt-1 w-full rounded-md border border-zinc-300 bg-white p-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 hover:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-800">
                  <option>Low</option>
                  <option>Medium</option>
                  <option>High</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="text-sm font-medium">Soil Type</label>
                <select name="soilType" className="mt-1 w-full rounded-md border border-zinc-300 bg-white p-2 text-sm transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 hover:border-emerald-400 dark:border-zinc-700 dark:bg-zinc-800">
                  <option>Alluvial</option>
                  <option>Black (Regur)</option>
                  <option>Red</option>
                  <option>Laterite</option>
                  <option>Desert</option>
                  <option>Mountain/Forest</option>
                </select>
              </div>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <motion.button
                type="submit"
                disabled={loading}
                whileHover={{ y: -1, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                className="inline-flex items-center justify-center rounded-full bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow transition-colors hover:bg-emerald-700 disabled:opacity-60"
              >
                {loading ? (<><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Predicting...</>) : (<><ArrowRight className="mr-2 h-4 w-4" /> Predict Yield</>)}
              </motion.button>
              {error && <div className="text-sm text-red-600">{error}</div>}
            </div>
          </motion.form>

          {/* Result */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
            whileHover={{ y: -2, scale: 1.002 }}
            className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
            ref={resultCardRef}
          >
            {!result ? (
              <div className="text-sm text-zinc-600 dark:text-zinc-300">Prediction output will appear here.</div>
            ) : (
              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <div className="relative">
                    <div className="pointer-events-none absolute -inset-3 -z-10 rounded-xl bg-gradient-to-r from-emerald-400/20 via-teal-400/10 to-cyan-400/20 blur-2xl" />
                    <div className="text-4xl font-extrabold tracking-tight text-emerald-700 transition-colors dark:text-emerald-400">
                      <CountUp value={result.predictedYieldTPerHa} /> t/ha
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${(result.confidence * 100).toFixed(0)}%` }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500"
                      />
                    </div>
                    <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{(result.confidence * 100).toFixed(0)}% model confidence</div>
                    {(() => {
                      const key = `${(lastPayloadRef.current||{}).crop||''}|${(lastPayloadRef.current||{}).stateName||''}|${(lastPayloadRef.current||{}).districtName||''}|${(lastPayloadRef.current||{}).mandalName||''}`;
                      const peers = predictionHistory.filter(h => h.key === key).slice(-5);
                      const mean = peers.length ? peers.reduce((s, h)=> s + h.result.predictedYieldTPerHa, 0) / peers.length : null;
                      const adjusted = mean != null ? 0.7*result.predictedYieldTPerHa + 0.3*mean : null;
                      return adjusted != null ? (
                        <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">Adjusted (smoothed): <span className="font-semibold">{adjusted.toFixed(2)} t/ha</span>{peers.length?` (based on ${peers.length} recent runs)`:''}</div>
                      ) : null;
                    })()}
                  </div>
                  <div className="flex items-center gap-3 text-sm text-zinc-600 dark:text-zinc-400">
                    <button
                      onClick={() => {
                        try {
                          if (!result) return;
                          const csv = [
                            ["metric","value"],
                            ["predictedYieldTPerHa", String(result.predictedYieldTPerHa)],
                            ["confidence", String(result.confidence)],
                            ["areaHa", String((lastPayloadRef.current||{}).areaHa ?? "")],
                            ["stateName", String((lastPayloadRef.current||{}).stateName ?? "")],
                            ["districtName", String((lastPayloadRef.current||{}).districtName ?? "")],
                            ["mandalName", String((lastPayloadRef.current||{}).mandalName ?? "")],
                            ["sowingDate", String((lastPayloadRef.current||{}).sowingDate ?? "")],
                          ].map(r=>r.join(",")).join("\n");
                          const blob = new Blob([csv], { type: "text/csv" });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url; a.download = "prediction.csv"; a.click();
                          URL.revokeObjectURL(url);
                        } catch {}
                      }}
                      className="rounded-full border border-zinc-300 bg-white px-2 py-1 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800"
                    >Export CSV</button>
                    <button
                      onClick={async ()=>{
                        const node = resultCardRef.current; if (!node) return;
                        try {
                          // load dom-to-image via CDN lazily
                          if (!(window as any).domtoimage) {
                            await new Promise<void>((resolve, reject) => {
                              const s = document.createElement('script');
                              s.src = 'https://cdn.jsdelivr.net/npm/dom-to-image-more@3.3.7/dist/dom-to-image-more.min.js';
                              s.onload = () => resolve();
                              s.onerror = () => reject(new Error('Failed to load exporter'));
                              document.head.appendChild(s);
                            });
                          }
                          const dataUrl = await (window as any).domtoimage.toPng(node);
                          const a = document.createElement('a'); a.href = dataUrl; a.download = 'prediction.png'; a.click();
                        } catch {}
                      }}
                      className="rounded-full border border-zinc-300 bg-white px-2 py-1 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800"
                    >Export PNG</button>
                  </div>
                </div>
                {/* Compact delta stats */}
                {yieldHistory.length > 0 && (
                  <div className="mt-2 flex items-center gap-4 text-xs text-zinc-600 dark:text-zinc-400">
                    {(() => {
                      const prev = yieldHistory[yieldHistory.length-1];
                      const delta = result.predictedYieldTPerHa - prev;
                      const pct = prev ? (delta/prev)*100 : 0;
                      return (
                        <>
                          <span>Δ vs last: <span className={delta>=0?"text-emerald-600 dark:text-emerald-400":"text-rose-600"}>{delta>=0?"+":""}{delta.toFixed(2)} t/ha</span></span>
                          <span>({pct>=0?"+":""}{pct.toFixed(1)}%)</span>
                        </>
                      );
                    })()}
                  </div>
                )}
                {/* Yield mini-chart with confidence band */}
                {yieldHistory.length > 1 && (
                  <svg viewBox="0 0 200 60" className="mt-3 h-16 w-full">
                    {(() => {
                      const series = yieldHistory;
                      const n = series.length;
                      const min = Math.min(...series);
                      const max = Math.max(...series);
                      const scaleY = (v: number) => {
                        const r = max - min || 1; return 60 - ((v - min) / r) * 50 - 5;
                      };
                      const path = series.map((v,i)=>`$${''}{i===0?'M':'L'}${(i/(n-1||1))*200},${scaleY(v)}`).join(' ');
                      const band = result ? (1 - Math.min(Math.max(result.confidence,0),1)) * 0.3 : 0.15;
                      const last = series[n-1];
                      const low = Math.max(last*(1-band), 0);
                      const high = last*(1+band);
                      const x0 = ((n-1)/(n-1||1))*200;
                      return (
                        <>
                          <path d={path} stroke="#10b981" strokeWidth="2" fill="none" />
                          <line x1={x0} y1={scaleY(low)} x2={x0} y2={scaleY(high)} stroke="#10b981" strokeDasharray="2 2" />
                        </>
                      );
                    })()}
                  </svg>
                )}
                <div className="mt-4">
                  <div className="text-sm font-medium">Recommendations</div>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
                    {result.recommendations.map((r, idx) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                </div>
                {/* What-if panel */}
                <details className="mt-5 rounded-md border border-zinc-200 p-3 text-sm dark:border-zinc-800">
                  <summary className="cursor-pointer select-none font-medium hover:text-emerald-700 dark:hover:text-emerald-300">What-if analysis (irrigation & fertilizer)</summary>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="text-sm font-medium">Irrigation Level (0-100)</label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={whatIfIrrigation ?? 50}
                        onChange={(e) => setWhatIfIrrigation(Number(e.target.value))}
                        className="mt-2 w-full"
                      />
                      <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{whatIfIrrigation ?? 50}</div>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Fertilizer Level (0-100)</label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={whatIfFertilizer ?? 50}
                        onChange={(e) => setWhatIfFertilizer(Number(e.target.value))}
                        className="mt-2 w-full"
                      />
                      <div className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{whatIfFertilizer ?? 50}</div>
                    </div>
                  </div>
                  <div className="mt-3">
                    <motion.button
                      onClick={async () => {
                        if (!lastPayloadRef.current) return;
                        setWhatIfLoading(true);
                        setError(null);
                        try {
                          const body = {
                            ...lastPayloadRef.current,
                            irrigationLevel: whatIfIrrigation ?? lastPayloadRef.current.irrigationLevel,
                            fertilizerLevel: whatIfFertilizer ?? lastPayloadRef.current.fertilizerLevel,
                          };
                          const res = await fetch("/api/predict", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify(body),
                          });
                          if (!res.ok) throw new Error(`Request failed: ${res.status}`);
                          const data = (await res.json()) as PredictionResponse;
                          setWhatIfResult(data);
                        } catch (err: any) {
                          setError(err?.message || "Something went wrong");
                        } finally {
                          setWhatIfLoading(false);
                        }
                      }}
                      whileHover={{ y: -1, scale: 1.01 }}
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center justify-center rounded-full bg-emerald-600 px-4 py-2 text-white shadow transition-colors hover:bg-emerald-700 disabled:opacity-60"
                      disabled={whatIfLoading}
                      type="button"
                    >
                      {whatIfLoading ? "Simulating..." : "Simulate"}
                    </motion.button>
                  </div>
                  {whatIfResult && (
                    <div className="mt-4 rounded-md border border-zinc-200 p-3 dark:border-zinc-800">
                      <div className="text-sm">What-if predicted yield: <span className="font-semibold">{whatIfResult.predictedYieldTPerHa.toFixed(2)} t/ha</span></div>
                      <div className="text-xs text-zinc-600 dark:text-zinc-400">Confidence: {(whatIfResult.confidence * 100).toFixed(0)}%</div>
                      <div className="mt-2 text-sm">
                        Delta vs current: <span className="font-semibold">
                          {((whatIfResult.predictedYieldTPerHa - result.predictedYieldTPerHa) >= 0 ? "+" : "") + (whatIfResult.predictedYieldTPerHa - result.predictedYieldTPerHa).toFixed(2)} t/ha
                        </span>
                      </div>
                      <div className="mt-2 text-sm font-medium">Detailed recommendations</div>
                      {(() => {
                        const tips: string[] = [];
                        const dY = (whatIfResult.predictedYieldTPerHa - result.predictedYieldTPerHa);
                        const irr0 = lastPayloadRef.current?.irrigationLevel ?? 50;
                        const fert0 = lastPayloadRef.current?.fertilizerLevel ?? 50;
                        const irr1 = whatIfIrrigation ?? irr0;
                        const fert1 = whatIfFertilizer ?? fert0;
                        const irrDelta = irr1 - irr0;
                        const fertDelta = fert1 - fert0;
                        if (dY > 0.1) tips.push(`Projected gain of ${dY.toFixed(2)} t/ha — your tweaks appear beneficial.`);
                        if (dY < -0.1) tips.push(`Projected loss of ${Math.abs(dY).toFixed(2)} t/ha — consider reverting part of the changes.`);
                        if (irrDelta > 10) tips.push("Irrigation increased significantly: split into smaller, more frequent events to reduce runoff.");
                        if (irrDelta < -10) tips.push("Irrigation reduced: monitor soil moisture closely; consider mulching to conserve water.");
                        if (fertDelta > 10) tips.push("Fertilizer increased: align with crop stage; add micronutrients only if soil tests indicate.");
                        if (fertDelta < -10) tips.push("Fertilizer reduced: ensure minimum N supply around tillering/flowering; use foliar feed if deficiency signs appear.");
                        if ((result?.features?.weather?.rainSumMm ?? 0) > 100) tips.push("High rainfall window: avoid heavy N before heavy rain; use stabilized N sources where possible.");
                        if ((result?.features?.soil?.ph ?? 7) < 5.8) tips.push("Acidic soil: consider liming plan and select acid-tolerant varieties.");
                        if ((result?.features?.soil?.socTopsoil ?? 0) < 8) tips.push("Low SOC: incorporate organics/cover crops to improve water holding and nutrient efficiency.");
                        return (
                          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-700 dark:text-zinc-300">
                            {tips.length ? tips.map((t, i) => <li key={i}>{t}</li>) : <li>No additional changes suggested based on current what-if settings.</li>}
                          </ul>
                        );
                      })()}
                    </div>
                  )}
                </details>
                {/* Recent history */}
                {predictionHistory.length > 0 && (
                  <details className="mt-4 rounded-md border border-zinc-200 p-3 text-sm dark:border-zinc-800">
                    <summary className="cursor-pointer select-none font-medium hover:text-emerald-700 dark:hover:text-emerald-300">Recent predictions</summary>
                    <ul className="mt-2 space-y-2">
                      {predictionHistory.slice(-5).reverse().map((h, idx)=> (
                        <li key={idx} className="flex items-center justify-between gap-3">
                          <div className="text-xs text-zinc-600 dark:text-zinc-400">
                            <span className="font-medium">{h.payload.crop}</span> · {h.payload.stateName}/{h.payload.districtName}{h.payload.mandalName?`/${h.payload.mandalName}`:''} · {new Date(h.ts).toLocaleString()} · {h.result.predictedYieldTPerHa.toFixed(2)} t/ha
                          </div>
                          <button
                            className="rounded-full border border-zinc-300 px-2 py-0.5 text-xs hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900"
                            onClick={() => {
                              const f = formRef.current; if (!f) return;
                              (f.elements.namedItem("crop") as HTMLSelectElement).value = h.payload.crop;
                              (f.elements.namedItem("areaHa") as HTMLInputElement).value = String(h.payload.areaHa);
                              setStateName(h.payload.stateName || stateName);
                              setDistrictName(h.payload.districtName || "");
                              setMandalName(h.payload.mandalName || "");
                              (f.elements.namedItem("sowingDate") as HTMLInputElement).value = h.payload.sowingDate;
                              (f.elements.namedItem("irrigationType") as HTMLSelectElement).value = h.payload.irrigationType;
                              (f.elements.namedItem("fertility") as HTMLSelectElement).value = h.payload.fertility;
                              (f.elements.namedItem("soilType") as HTMLSelectElement).value = h.payload.soilType;
                            }}
                          >Load</button>
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                {result.features && (
                  <details className="mt-4 rounded-md border border-zinc-200 p-3 text-sm dark:border-zinc-800">
                    <summary className="cursor-pointer select-none font-medium hover:text-emerald-700 dark:hover:text-emerald-300">Data used (weather & soil)</summary>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div>
                        <div className="text-xs uppercase tracking-wide text-zinc-500">Weather (past 14d + next 7d)</div>
                        <ul className="mt-1 space-y-1">
                          <li>Mean Temp: {result.features?.weather?.tempMeanC ?? '—'} °C</li>
                          <li>Rainfall Sum: {result.features?.weather?.rainSumMm ?? '—'} mm</li>
                          <li>ET0 Sum: {result.features?.weather?.et0SumMm ?? '—'} mm</li>
                        </ul>
                      </div>
                      <div>
                        <div className="text-xs uppercase tracking-wide text-zinc-500">Soil (0–5 cm)</div>
                        <ul className="mt-1 space-y-1">
                          <li>pH (H₂O): {result.features?.soil?.ph ?? '—'}</li>
                          <li>SOC (g/kg): {result.features?.soil?.socTopsoil ?? '—'}</li>
                        </ul>
                      </div>
                      <div className="sm:col-span-2">
                        <div className="flex items-center justify-between">
                          <div className="text-xs uppercase tracking-wide text-zinc-500">{ndviMode} (last 60 days)</div>
                          <div className="flex items-center gap-2 text-[11px]">
                            <button onClick={()=>setNdviMode("NDVI")} className={`rounded px-2 py-0.5 ${ndviMode==='NDVI'?'bg-emerald-600 text-white':'bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200'}`}>NDVI</button>
                            <button onClick={()=>setNdviMode("EVI")} className={`rounded px-2 py-0.5 ${ndviMode==='EVI'?'bg-emerald-600 text-white':'bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200'}`}>EVI</button>
                          </div>
                        </div>
                        <div className="mt-1 flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
                          <span>Mean: {result.features as any && (result as any).features?.ndvi?.stats?.mean?.toFixed ? (result as any).features.ndvi.stats.mean.toFixed(2) : '—'}</span>
                          <span>Trend: {result.features as any && (result as any).features?.ndvi?.stats?.trend?.toFixed ? (result as any).features.ndvi.stats.trend.toFixed(3) : '—'}</span>
                        </div>
                        {((result as any).features?.ndvi?.series?.length ?? 0) > 0 && (
                          <svg viewBox="0 0 200 60" className="mt-2 h-20 w-full"
                               onMouseMove={(e:any)=>{
                                 const rect = e.currentTarget.getBoundingClientRect();
                                 const x = e.clientX - rect.left; const n = ((result as any).features.ndvi.series as any[]).length;
                                 const i = Math.max(0, Math.min(n-1, Math.round((x/rect.width)*(n-1||1))));
                                 const s = (result as any).features.ndvi.series as { ndvi:number }[];
                                 const v0 = s[i]?.ndvi ?? 0; const v = ndviMode==='NDVI' ? v0 : Math.max(0, Math.min(1, 1.25*v0 - 0.125));
                                 const y = 60 - v*55 - 2;
                                 setNdviHover({ i, x: (i/(n-1||1))*200, y, v});
                               }}
                               onMouseLeave={()=>setNdviHover(null)}>
                            {(() => {
                              const raw = (result as any).features.ndvi.series as { ndvi:number }[];
                              const data = raw.map(p=> ndviMode==='NDVI'? p.ndvi : Math.max(0, Math.min(1, 1.25*p.ndvi - 0.125)));
                              const n = data.length;
                              const path = data.map((v,i)=>{
                                const x = (i/(n-1||1))*200; const y = 60 - v*55 - 2; return `${i===0?'M':'L'}${x},${y}`;
                              }).join(' ');
                              return (
                                <>
                                  <path d={path} stroke="#10b981" strokeWidth="2" fill="none" strokeDasharray="400" >
                                  </path>
                                  <animate xlinkHref="#" attributeName="stroke-dashoffset" from="400" to="0" dur="0.9s" fill="freeze" />
                                  {/* x-axis ticks at start/mid/end */}
                                  <line x1="0" y1="58" x2="200" y2="58" stroke="#e5e7eb" className="dark:stroke-zinc-700" />
                                  <text x="0" y="59" dy="-2" fontSize="8" className="fill-zinc-500">-60d</text>
                                  <text x="98" y="59" dy="-2" fontSize="8" className="fill-zinc-500">-30d</text>
                                  <text x="190" y="59" dy="-2" fontSize="8" className="fill-zinc-500">now</text>
                                  {ndviHover && (
                                    <>
                                      <line x1={ndviHover.x} y1={0} x2={ndviHover.x} y2={60} stroke="#a7f3d0" strokeDasharray="2 2" />
                                      <circle cx={ndviHover.x} cy={ndviHover.y} r="3" fill="#10b981" />
                                      <text x={Math.min(180, Math.max(0, ndviHover.x + 4))} y={Math.max(10, ndviHover.y - 6)} fontSize="9" className="fill-zinc-600">{ndviMode}: {ndviHover.v.toFixed(2)}</text>
                                    </>
                                  )}
                                </>
                              );
                            })()}
                          </svg>
                        )}
                      </div>
                    </div>
                  </details>
                )}
              </div>
            )}
          </motion.div>
        </div>
      </div>
      {toast && (
        <div className={`fixed bottom-5 right-5 z-50 rounded-md px-4 py-2 text-sm shadow-lg ${toast?.kind === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}`}>
          {toast?.message}
        </div>
      )}
    </div>
  );
}
