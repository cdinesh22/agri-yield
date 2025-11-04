export default function About() {
  return (
    <div className="relative min-h-[60vh] bg-gradient-to-b from-emerald-50 via-teal-50 to-emerald-100 dark:from-emerald-950 dark:via-zinc-950 dark:to-emerald-950">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -top-24 left-1/2 h-96 w-[1100px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-emerald-300/30 via-teal-200/20 to-transparent blur-3xl dark:from-emerald-700/20 dark:via-teal-600/15 dark:to-transparent" />
        <div className="absolute -bottom-24 left-1/3 h-96 w-[1000px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-sky-300/30 via-cyan-200/20 to-transparent blur-3xl dark:from-sky-700/20 dark:via-cyan-600/15 dark:to-transparent" />
      </div>
      <div className="mx-auto w-full max-w-4xl px-6 sm:px-8 lg:px-10 py-12">
        <h1 className="text-3xl font-extrabold tracking-tight">About AgriYield</h1>
        <p className="mt-3 text-lg text-zinc-700 dark:text-zinc-200">Decision support for growers, agronomists, and planners using weather, soil and satellite signals.</p>

        <section className="mt-8 space-y-3 text-zinc-700 dark:text-zinc-300">
          <h2 className="text-xl font-semibold">What this website does</h2>
          <p>
            AgriYield predicts field‑level yield and recommends irrigation and fertilization actions. It blends recent
            weather, reference ET (ET0), soil indicators, and vegetation indices (NDVI/EVI) to estimate crop vigor and
            likely output. The dashboard lets you try <em>what‑if</em> changes and instantly see expected impact.
          </p>
        </section>

        <section className="mt-8 space-y-3 text-zinc-700 dark:text-zinc-300">
          <h2 className="text-xl font-semibold">How it helps users</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li><strong>Plan smarter:</strong> Test irrigation and fertilizer strategies before spending money.</li>
            <li><strong>React faster:</strong> Track canopy vigor (NDVI/EVI) and weather swings to reduce risk.</li>
            <li><strong>Be efficient:</strong> Align inputs with crop stage to save water and nutrients.</li>
            <li><strong>Keep records:</strong> Predictions are saved locally so you can compare and re‑run later.</li>
          </ul>
        </section>

        <section className="mt-8 space-y-3 text-zinc-700 dark:text-zinc-300">
          <h2 className="text-xl font-semibold">Key features</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>Yield prediction with confidence and a mini trend chart.</li>
            <li><em>What‑if</em> analysis for irrigation and fertilizer with detailed recommendations.</li>
            <li>NDVI/EVI chart with hover tooltips, labels, and NDVI/EVI toggle.</li>
            <li>Location by State ➝ District (manual entry supported), presets save/apply, and local history.</li>
            <li>Export results as CSV or PNG for sharing and reporting.</li>
          </ul>
        </section>

        <section className="mt-8 space-y-3 text-zinc-700 dark:text-zinc-300">
          <h2 className="text-xl font-semibold">How predictions work</h2>
          <p>
            The model consumes recent weather (temperature, rainfall, ET0), topsoil indicators (pH, SOC where available),
            and a 60‑day vegetation index series. It builds a short‑term yield potential and adjusts it with your
            management inputs. Confidence increases when satellite and weather signals are strong and consistent.
          </p>
        </section>

        <section className="mt-8 space-y-3 text-zinc-700 dark:text-zinc-300">
          <h2 className="text-xl font-semibold">Data sources & privacy</h2>
          <ul className="list-disc pl-6 space-y-2">
            <li>Weather/ET0 from public forecast/reanalysis services.</li>
            <li>Soil indicators from public soil grids (where available).</li>
            <li>Vegetation indices proxied with a fallback generator for demos.</li>
            <li>Your form inputs and predictions are stored locally in your browser for convenience.</li>
          </ul>
        </section>

        <section className="mt-8 space-y-3 text-zinc-700 dark:text-zinc-300">
          <h2 className="text-xl font-semibold">Agriculture context</h2>
          <p>
            Yield is a function of water, nutrients, radiation, genetics, and management. Weather drives water demand
            (via ET0) and stress; soil pH and organic carbon affect nutrient availability and water holding; NDVI/EVI
            reflect the canopy status. By combining these signals with your crop and dates, AgriYield provides an
            actionable estimate and stage‑aware tips to optimize operations.
          </p>
        </section>

        <section className="mt-8 space-y-3 text-zinc-700 dark:text-zinc-300">
          <h2 className="text-xl font-semibold">Getting started</h2>
          <ol className="list-decimal pl-6 space-y-2">
            <li>Open the Dashboard and select your crop, state, and district; set area and sowing date.</li>
            <li>Predict yield and review the confidence, trend, and recommendations.</li>
            <li>Use <em>What‑if</em> sliders to explore irrigation/fertilizer changes; save useful presets.</li>
            <li>Export CSV/PNG for sharing or record‑keeping.</li>
          </ol>
        </section>

        <section className="mt-8 text-sm text-zinc-500 dark:text-zinc-400">
          <p>AgriYield is evolving. Predictions are indicative and depend on data quality. Always combine model output with local agronomic expertise.</p>
        </section>
      </div>
    </div>
  );
}
