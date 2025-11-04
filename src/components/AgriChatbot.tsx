"use client";

import { useEffect, useRef, useState } from "react";
import { MessageCircle, X, SendHorizonal, Sprout, Droplets, Leaf } from "lucide-react";

type ChatMsg = { role: "user" | "assistant"; text: string; ts: number };

function suggest(text: string): string {
  const q = text.toLowerCase();
  if (/(irrigat|water|et0|evap)/.test(q)) {
    return "Irrigation planning tip: align events with ET0 and soil moisture. Prefer smaller, frequent irrigations on light soils; avoid heavy irrigation before forecast rain. Mulching reduces evaporative loss.";
  }
  if (/(fertil|npk|nitrogen|phosph|potash|urea)/.test(q)) {
    return "Fertilizer guidance: split N across growth stages; place P close to roots at sowing; add K to improve stress tolerance. Consider soil test values and pH before deciding rates.";
  }
  if (/(soil|ph|organic|soc)/.test(q)) {
    return "Soil health: pH 6.2–7.5 is ideal for most crops. Low SOC benefits from organics/cover crops/compost to improve water holding and nutrient efficiency.";
  }
  if (/(ndvi|evi|satellit|vegetation)/.test(q)) {
    return "NDVI/EVI interpretation: rising trend indicates improving canopy vigor; sudden drops may signal stress (water, nutrients, pests). Compare with rainfall and management events.";
  }
  if (/(sow|plant|date|window)/.test(q)) {
    return "Sowing window: choose dates that avoid peak heat or heavy rainfall. Good seedbed moisture and soil temperature accelerate emergence and reduce re-sowing risk.";
  }
  if (/(pest|disease|insect|fungus)/.test(q)) {
    return "Pest management: scout weekly, use thresholds before spraying, rotate modes of action, and prioritize IPM (resistant varieties, sanitation, biologicals).";
  }
  if (/(yield|predict|forecast)/.test(q)) {
    return "Yield drivers: genetics × environment × management. Watch water balance (rain vs ET0), nutrient supply by stage, and canopy indices (NDVI/EVI) for early warnings.";
  }
  return "How can I help? I can suggest irrigation splits, fertilizer timing, soil conditioning, reading NDVI/EVI, sowing windows, and general IPM tips.";
}

const QUICK = [
  { label: "Irrigation plan", text: "How should I plan irrigation this week?" },
  { label: "Fertilizer split", text: "What is a good fertilizer split by crop stage?" },
  { label: "NDVI meaning", text: "How do I read NDVI/EVI trends?" },
  { label: "Soil pH/SOC", text: "What to do if pH is low and SOC is poor?" },
];

export default function AgriChatbot() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("agriChatHistory");
      if (raw) setMsgs(JSON.parse(raw));
    } catch {}
  }, []);

  useEffect(() => {
    try { localStorage.setItem("agriChatHistory", JSON.stringify(msgs.slice(-100))); } catch {}
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs]);

  function send(text?: string) {
    const t = (text ?? input).trim(); if (!t) return;
    const user: ChatMsg = { role: "user", text: t, ts: Date.now() };
    const reply: ChatMsg = { role: "assistant", text: suggest(t), ts: Date.now() };
    setMsgs((m) => [...m, user, reply]);
    setInput("");
  }

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 px-4 py-2 text-sm font-semibold text-white shadow-lg hover:shadow-xl active:scale-[.98]"
      >
        <MessageCircle className="h-4 w-4" /> Agri Assistant
      </button>

      {open && (
        <div className="fixed bottom-20 right-5 z-50 w-[min(92vw,380px)] overflow-hidden rounded-xl border border-emerald-500/20 bg-white/90 shadow-2xl backdrop-blur dark:border-emerald-300/10 dark:bg-zinc-900/80">
          <div className="flex items-center justify-between border-b border-zinc-200/60 px-4 py-2 dark:border-zinc-800/60">
            <div className="inline-flex items-center gap-2 text-sm font-semibold">
              <Sprout className="h-4 w-4 text-emerald-600" /> Agriculture Assistant
            </div>
            <button onClick={() => setOpen(false)} className="rounded-full p-1 hover:bg-zinc-100 dark:hover:bg-zinc-800">
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="max-h-80 overflow-auto px-4 py-3 text-sm">
            {msgs.length === 0 && (
              <div className="mb-3 text-zinc-500 dark:text-zinc-400">Ask about irrigation, fertilizer, soil pH/SOC, NDVI/EVI, sowing windows, or pest/IPM.</div>
            )}
            {msgs.map((m, idx) => (
              <div key={idx} className={`mb-2 flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className={`rounded-lg px-3 py-2 ${m.role === "user" ? "bg-emerald-600 text-white" : "bg-zinc-100 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-100"}`}>
                  {m.text}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>
          <div className="border-t border-zinc-200/60 px-3 py-2 dark:border-zinc-800/60">
            <div className="mb-2 flex flex-wrap gap-2">
              {QUICK.map((q) => (
                <button key={q.label} onClick={() => send(q.text)} className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800">
                  <Leaf className="h-3 w-3 text-emerald-600" /> {q.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") send(); }}
                placeholder="Type your question..."
                className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500 dark:border-zinc-700 dark:bg-zinc-900"
              />
              <button onClick={() => send()} className="inline-flex items-center justify-center rounded-md bg-emerald-600 p-2 text-white hover:bg-emerald-700">
                <SendHorizonal className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
