"use client";

import Link from "next/link";
import { useI18n } from "../i18n/LanguageProvider";

const LANGS: { code: any; label: string }[] = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "te", label: "తెలుగు" },
  { code: "ta", label: "தமிழ்" },
  { code: "kn", label: "ಕನ್ನಡ" },
  { code: "mr", label: "मराठी" },
];

export default function NavBar() {
  const { t, locale, setLocale } = useI18n();
  return (
    <header className="sticky top-0 z-50">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-b from-emerald-500/10 via-emerald-400/5 to-transparent" />
      <div className="backdrop-blur supports-[backdrop-filter]:bg-white/70 dark:supports-[backdrop-filter]:bg-zinc-900/70 border-b border-white/30 dark:border-white/10 shadow-[0_10px_30px_-15px_rgba(16,185,129,0.3)]">
        <div className="mx-auto w-full max-w-6xl px-6 sm:px-8 lg:px-10 h-16 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-600 to-teal-500 px-3 py-1.5 text-sm font-semibold text-white shadow hover:shadow-md active:scale-[.98]">
            <span>{t("app.name")}</span>
          </Link>
          <nav className="flex items-center gap-2 text-sm">
            <Link href="/dashboard" className="rounded-full px-3 py-1.5 text-zinc-800 hover:text-emerald-700 hover:bg-emerald-100/70 dark:text-zinc-200 dark:hover:text-emerald-300 dark:hover:bg-emerald-900/20 transition-colors">{t("nav.dashboard")}</Link>
            <Link href="/about" className="rounded-full px-3 py-1.5 text-zinc-800 hover:text-emerald-700 hover:bg-emerald-100/70 dark:text-zinc-200 dark:hover:text-emerald-300 dark:hover:bg-emerald-900/20 transition-colors">{t("nav.about")}</Link>
            <Link href="/docs" className="rounded-full px-3 py-1.5 text-zinc-800 hover:text-emerald-700 hover:bg-emerald-100/70 dark:text-zinc-200 dark:hover:text-emerald-300 dark:hover:bg-emerald-900/20 transition-colors">{t("nav.docs")}</Link>
            <div className="ml-2 inline-flex items-center gap-2 rounded-full border border-zinc-200/60 bg-white/70 px-2 py-1 text-xs dark:border-zinc-800/60 dark:bg-zinc-900/60">
              <span className="hidden sm:inline text-zinc-600 dark:text-zinc-300">{t("nav.language")}</span>
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as any)}
                className="rounded-md bg-transparent px-1 py-0.5 outline-none"
              >
                {LANGS.map((l) => (
                  <option key={l.code} value={l.code}>{l.label}</option>
                ))}
              </select>
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
}
