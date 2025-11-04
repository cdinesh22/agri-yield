"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import en from "./messages/en.json";
import hi from "./messages/hi.json";
import te from "./messages/te.json";
import ta from "./messages/ta.json";
import kn from "./messages/kn.json";
import mr from "./messages/mr.json";

type Locale = "en" | "hi" | "te" | "ta" | "kn" | "mr";

type Dict = Record<string, string>;

const DICTS: Record<Locale, Dict> = { en, hi, te, ta, kn, mr } as const;

function getInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem("locale") as Locale | null;
    if (saved && DICTS[saved]) return saved;
  } catch {}
  if (typeof navigator !== "undefined") {
    const nav = navigator.language?.slice(0, 2) as Locale;
    if (nav && DICTS[nav]) return nav;
  }
  return "en";
}

const LangCtx = createContext<{ locale: Locale; setLocale: (l: Locale) => void; t: (k: string) => string }>({
  locale: "en",
  setLocale: () => {},
  t: (k: string) => k,
});

export function useI18n() {
  return useContext(LangCtx);
}

export default function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<Locale>("en");
  useEffect(() => { setLocale(getInitialLocale()); }, []);
  useEffect(() => { try { localStorage.setItem("locale", locale); } catch {} }, [locale]);

  const dict = useMemo(() => DICTS[locale] || DICTS.en, [locale]);
  const t = (key: string) => dict[key] ?? DICTS.en[key] ?? key;

  const value = useMemo(() => ({ locale, setLocale, t }), [locale]);

  return <LangCtx.Provider value={value}>{children}</LangCtx.Provider>;
}
