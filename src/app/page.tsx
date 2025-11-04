"use client";
import React from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Sprout, CloudSun, Droplets, LineChart, Satellite, ShieldCheck, ArrowRight } from "lucide-react";

export default function Home() {
  const [showIntro, setShowIntro] = React.useState(true);
  React.useEffect(() => {
    try {
      const seen = localStorage.getItem("introSeen");
      if (seen === "1") {
        setShowIntro(false);
        return;
      }
    } catch {}
    const t = setTimeout(() => {
      try { localStorage.setItem("introSeen", "1"); } catch {}
      setShowIntro(false);
    }, 2800);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="min-h-screen bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      {showIntro && (
        <IntroScene
          onDone={() => {
            try { localStorage.setItem("introSeen", "1"); } catch {}
            setShowIntro(false);
          }}
        />
      )}
      <Hero />
      <HowItWorks />
      <Features />
      <DataSources />
      <Impact />
      <CTA />
      <Footer />
    </div>
  );
}

function IntroScene({ onDone }: { onDone: () => void }) {
  const [cycle, setCycle] = React.useState(0);
  React.useEffect(() => {
    const i = setInterval(() => setCycle((c) => c + 1), 900);
    return () => clearInterval(i);
  }, []);
  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 1 }}
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-white dark:bg-zinc-950"
    >
      <div className="relative h-64 w-64">
        <motion.svg viewBox="0 0 200 200" className="absolute inset-0 h-full w-full">
          <motion.path
            d="M100 150 C 100 130, 95 120, 95 110 C 95 95, 105 90, 105 75"
            fill="none"
            stroke="#065f46"
            strokeWidth="4"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, ease: "easeInOut" }}
          />
          <motion.circle
            cx="92" cy="78" r="6"
            fill="#10b981"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.4 }}
          />
          <motion.circle
            cx="108" cy="70" r="7"
            fill="#34d399"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 1.0, duration: 0.4 }}
          />
          <motion.ellipse
            cx="100" cy="95" rx="9" ry="5"
            fill="#059669"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 1.2, duration: 0.4 }}
          />
        </motion.svg>
        <motion.div
          className="absolute left-1/2 top-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2"
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, ease: "linear", duration: 1.8 }}
        >
          <div className="relative flex h-12 w-12 items-center justify-center">
            {/* SVG magnifying glass */}
            <svg viewBox="0 0 64 64" className="h-8 w-8">
              <circle cx="28" cy="28" r="14" stroke="#065f46" strokeWidth="4" fill="none" />
              <line x1="38" y1="38" x2="54" y2="54" stroke="#065f46" strokeWidth="4" strokeLinecap="round" />
            </svg>
            <motion.div
              key={cycle}
              initial={{ opacity: 0.3, boxShadow: "0 0 0 0 rgba(16,185,129,0.6)" }}
              animate={{ opacity: [0.3, 0.9, 0.3], boxShadow: ["0 0 0 0 rgba(16,185,129,0.4)", "0 0 0 12px rgba(16,185,129,0)", "0 0 0 0 rgba(16,185,129,0)"] }}
              transition={{ duration: 0.9, ease: "easeOut" }}
              className="absolute inset-0 rounded-full"
            />
          </div>
        </motion.div>
      </div>
      {/* Skip button */}
      <button
        onClick={onDone}
        className="pointer-events-auto absolute top-6 right-6 rounded-full border border-zinc-300 bg-white/80 px-3 py-1 text-xs text-zinc-700 shadow-sm backdrop-blur hover:bg-white dark:border-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-200"
      >
        Skip
      </button>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0] }}
        transition={{ duration: 0.9, repeat: Infinity }}
        className="absolute bottom-16 rounded-full bg-emerald-500/10 px-4 py-1 text-xs text-emerald-700 dark:text-emerald-300"
      >
        Loading
      </motion.div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 2.4, duration: 0.4 }}
        className="absolute inset-0"
        onAnimationComplete={onDone}
      />
    </motion.div>
  );
}

function Container({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 sm:px-8 lg:px-10">{children}</div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2 }}
          className="absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-emerald-400/30 blur-3xl dark:bg-emerald-500/20"
        />
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 1.2, delay: 0.2 }}
          className="absolute bottom-0 h-40 w-full bg-gradient-to-t from-emerald-100/60 to-transparent dark:from-emerald-900/20"
        />
      </div>
      <Container>
        <div className="flex min-h-[72svh] flex-col items-center justify-center gap-10 py-20 text-center sm:py-28">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="flex items-center gap-3 rounded-full border border-emerald-200 bg-white/70 px-4 py-1.5 text-sm text-emerald-800 shadow-sm backdrop-blur dark:border-emerald-800/40 dark:bg-emerald-900/40 dark:text-emerald-200"
          >
            <Sprout className="h-4 w-4" /> AI-Powered Crop Yield & Advice
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className="max-w-4xl bg-gradient-to-b from-emerald-700 to-emerald-900 bg-clip-text text-4xl font-extrabold leading-tight text-transparent sm:text-5xl md:text-6xl dark:from-emerald-300 dark:to-emerald-500"
          >
            Predict. Optimize. Grow.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="max-w-2xl text-base leading-relaxed text-zinc-600 sm:text-lg dark:text-zinc-300"
          >
            Forecast yields accurately and get simple, actionable tips for irrigation,
            fertilization, and sowing windows—tailored to your farm.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col items-center gap-3 sm:flex-row"
          >
            <motion.a
              href="#get-started"
              whileHover={{ y: -2, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className="group inline-flex items-center justify-center rounded-full bg-emerald-600 px-6 py-3 text-white shadow-lg transition-colors hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:ring-offset-zinc-900"
            >
              Get Instant Prediction
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </motion.a>
            <motion.a
              href="#how"
              whileHover={{ y: -2, scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              className="inline-flex items-center justify-center rounded-full border border-emerald-300/70 bg-white/70 px-6 py-3 text-emerald-800 backdrop-blur transition-colors hover:bg-emerald-50 dark:border-emerald-800/40 dark:bg-zinc-900/40 dark:text-emerald-200"
            >
              Learn how it works
            </motion.a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            className="relative mt-6 w-full overflow-hidden rounded-2xl border border-zinc-200 bg-white p-2 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-gradient-to-br from-emerald-100 via-white to-emerald-100 dark:from-zinc-800 dark:via-zinc-900 dark:to-zinc-800">
              <DemoChartAnimation />
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}

function DemoChartAnimation() {
  return (
    <div className="absolute inset-0">
      <motion.div
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="absolute bottom-8 left-8 right-8 h-40 rounded-xl bg-white/80 p-4 shadow-md backdrop-blur dark:bg-zinc-800/70"
      >
        <div className="mb-3 flex items-center justify-between text-sm">
          <div className="flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
            <LineChart className="h-4 w-4" /> Seasonal NDVI & Weather
          </div>
          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
            Predicted Yield: 3.8 t/ha
          </span>
        </div>
        <div className="relative h-24 w-full">
          <motion.svg
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.6, ease: "easeInOut" }}
            viewBox="0 0 400 100"
            className="h-full w-full"
          >
            <defs>
              <linearGradient id="grad" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#34d399" stopOpacity="0.6" />
                <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
              </linearGradient>
            </defs>
            <motion.path
              d="M0,70 C50,50 100,60 150,40 C200,20 250,30 300,25 C350,20 380,25 400,20"
              fill="none"
              stroke="#10b981"
              strokeWidth="3"
            />
            <motion.path
              d="M0,70 C50,50 100,60 150,40 C200,20 250,30 300,25 C350,20 380,25 400,20 L400,100 L0,100 Z"
              fill="url(#grad)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            />
          </motion.svg>
        </div>
      </motion.div>
    </div>
  );
}

function HowItWorks() {
  const items = [
    {
      icon: <CloudSun className="h-5 w-5" />,
      title: "Data In",
      desc:
        "Weather, soil, satellite (NDVI/EVI), and your field inputs flow into the feature store.",
    },
    {
      icon: <LineChart className="h-5 w-5" />,
      title: "AI Predicts",
      desc: "Models estimate yield and risk with explainability for confident decisions.",
    },
    {
      icon: <Droplets className="h-5 w-5" />,
      title: "Get Advice",
      desc:
        "Irrigation and fertilizer timing, sowing window and variety suggestions—simple and actionable.",
    },
  ];
  return (
    <section id="how" className="py-16 sm:py-24">
      <Container>
        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.6 }}
          className="text-center text-2xl font-bold sm:text-3xl"
        >
          How it works
        </motion.h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {items.map((it, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              whileHover={{ y: -4, scale: 1.01 }}
              className="rounded-xl border border-emerald-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:border-emerald-800/40 dark:bg-zinc-900"
            >
              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200">
                {it.icon}
                <span className="font-semibold">{it.title}</span>
              </div>
              <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">{it.desc}</p>
            </motion.div>
          ))}
        </div>
      </Container>
    </section>
  );
}

function Features() {
  const items = [
    {
      icon: <Satellite className="h-5 w-5" />,
      title: "Satellite + Weather",
      desc: "NDVI/EVI with forecast GDD, rainfall, and heat stress.",
    },
    {
      icon: <ShieldCheck className="h-5 w-5" />,
      title: "Explainable",
      desc: "See why a recommendation is made using SHAP-style insights.",
    },
    {
      icon: <Sprout className="h-5 w-5" />,
      title: "What-if Scenarios",
      desc: "Adjust irrigation or fertilizer plans and preview yield impact.",
    },
  ];
  return (
    <section className="py-16 sm:py-24">
      <Container>
        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.6 }}
          className="text-center text-2xl font-bold sm:text-3xl"
        >
          Powerful, yet simple
        </motion.h2>
        <div className="mt-10 grid gap-6 sm:grid-cols-3">
          {items.map((it, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              whileHover={{ y: -6, scale: 1.02 }}
              className="group relative overflow-hidden rounded-xl border border-zinc-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-emerald-200/40 blur-2xl transition group-hover:scale-110 dark:bg-emerald-900/30" />
              <div className="mb-3 inline-flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                {it.icon}
                <span className="font-semibold">{it.title}</span>
              </div>
              <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">{it.desc}</p>
            </motion.div>
          ))}
        </div>
      </Container>
    </section>
  );
}

function DataSources() {
  const sources = ["Open-Meteo", "NASA POWER", "SoilGrids", "Sentinel-2", "FAO"];
  return (
    <section className="py-16 sm:py-24">
      <Container>
        <motion.h2
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ duration: 0.6 }}
          className="text-center text-2xl font-bold sm:text-3xl"
        >
          Trusted data sources
        </motion.h2>
        <div className="mt-8 grid grid-cols-2 place-items-center gap-4 sm:grid-cols-5">
          {sources.map((s, i) => (
            <motion.div
              key={s}
              initial={{ opacity: 0, y: 6 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.3, delay: i * 0.05 }}
              whileHover={{ y: -3, scale: 1.01 }}
              className="w-full rounded-lg border border-zinc-200 bg-white px-4 py-3 text-center text-sm text-zinc-700 shadow-sm transition-shadow hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
            >
              {s}
            </motion.div>
          ))}
        </div>
      </Container>
    </section>
  );
}

function Impact() {
  const stats = [
    { label: "Yield lift", value: "+12%" },
    { label: "Water saved", value: "-18%" },
    { label: "Fertilizer optimized", value: "-10%" },
  ];
  return (
    <section className="py-16 sm:py-24">
      <Container>
        <div className="grid gap-6 sm:grid-cols-3">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              whileHover={{ y: -4, scale: 1.01 }}
              className="rounded-xl border border-emerald-200 bg-white p-6 text-center shadow-sm transition-shadow hover:shadow-md dark:border-emerald-800/40 dark:bg-zinc-900"
            >
              <div className="text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">{s.value}</div>
              <div className="mt-1 text-sm text-zinc-600 dark:text-zinc-300">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </Container>
    </section>
  );
}

function CTA() {
  return (
    <section id="get-started" className="py-16 pb-24">
      <Container>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-100 via-white to-emerald-100 p-8 text-center shadow-xl dark:border-emerald-800/40 dark:from-zinc-800 dark:via-zinc-900 dark:to-zinc-800"
        >
          <motion.div
            initial={{ scale: 0.98, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="relative z-10"
          >
            <h3 className="text-2xl font-bold sm:text-3xl">Start optimizing your next harvest</h3>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-300">
              Create your field, enter sowing date and crop, and get instant predictions and
              recommendations.
            </p>
            <div className="mt-6 flex items-center justify-center">
              <motion.a
                href="/dashboard"
                whileHover={{ y: -2, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
                className="group inline-flex items-center justify-center rounded-full bg-emerald-600 px-6 py-3 text-white shadow-lg transition-colors hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:ring-offset-zinc-900"
              >
                Get Started
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </motion.a>
            </div>
          </motion.div>
          <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-emerald-300/40 blur-2xl dark:bg-emerald-900/30" />
        </motion.div>
      </Container>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-zinc-200 py-8 text-center text-sm text-zinc-600 dark:border-zinc-800 dark:text-zinc-400">
      <div className="mx-auto w-full max-w-6xl px-6 sm:px-8 lg:px-10">
        <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
          <div className="font-semibold text-zinc-800 dark:text-zinc-200">AgriYield</div>
          <div className="opacity-80">© {new Date().getFullYear()} All rights reserved.</div>
        </div>
      </div>
    </footer>
  );
}
