"use client";
import { useEffect, useRef } from "react";
import { mountCalculator } from "./calculator";
import { hydroData } from "../data";
export default function HydroCalculator({ locale }: { locale: string }) {
  const host = useRef<HTMLDivElement>(null);
  const current = useRef<ReturnType<typeof mountCalculator> | null>(null);
  const initial = useRef(locale);
  useEffect(() => {
    if (!host.current) return;
    const el = document.createElement("div");
    el.className = "yc";
    el.dataset.bot = "hydro";
    el.dataset.img = "/hydro/img/yc/";
    host.current.appendChild(el);
    const instance = mountCalculator(el, initial.current, hydroData.modes);
    current.current = instance;
    return () => {
      instance.destroy();
      current.current = null;
    };
  }, []);
  useEffect(() => {
    current.current?.setLanguage(locale);
  }, [locale]);
  return <div ref={host} />;
}
