export type NdviPoint = { date: string; ndvi: number };

// Stub NDVI generator: produces a smooth seasonal curve with noise, bounded [0, 1]
export function generateNdviSeries(opts: {
  days?: number;
  seed?: number;
  sowingDate?: string;
} = {}): NdviPoint[] {
  const days = opts.days ?? 60;
  const seed = opts.seed ?? 42;
  const sowing = opts.sowingDate ? new Date(opts.sowingDate).getTime() : Date.now() - days * 86400000;
  let rnd = mulberry32(seed);
  const out: NdviPoint[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const t = new Date(Date.now() - i * 86400000);
    const phase = ((t.getTime() - sowing) / 86400000) / 90; // ~90-day growth cycle
    const baseline = Math.max(0, Math.min(1, 0.2 + 0.8 * Math.sin(Math.max(0, phase) * Math.PI)));
    const noise = (rnd() - 0.5) * 0.08;
    const ndvi = Math.max(0, Math.min(1, baseline + noise));
    out.push({ date: t.toISOString().slice(0, 10), ndvi });
  }
  return out;
}

export function ndviStats(series: NdviPoint[]) {
  if (!series.length) return { mean: undefined as number | undefined, trend: undefined as number | undefined };
  const mean = series.reduce((a, p) => a + p.ndvi, 0) / series.length;
  // Simple linear regression slope over normalized time [0..1]
  const n = series.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
  for (let i = 0; i < n; i++) {
    const x = i / (n - 1 || 1);
    const y = series[i].ndvi;
    sumX += x; sumY += y; sumXY += x * y; sumXX += x * x;
  }
  const denom = n * sumXX - sumX * sumX;
  const trend = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
  return { mean, trend };
}

function mulberry32(a: number) {
  return function() {
    let t = (a += 0x6D2B79F5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967295;
  };
}
