"use client";
import { useEffect, useRef, useState } from "react";
import { useCart } from "@/components/cartPopup/CartProvider";
import { useLanguage } from "@/context/LanguageProvider";
import { getHydroLanguage, hydroTranslations, type HydroLanguage } from "../translations";

// The Aero page normally receives its header from the shared layout.
// Render the client's navigation only on layouts without a site header.
export default function HydroHeader() {
  const context = useLanguage();
  const language = getHydroLanguage(context.language);
  const { openCart } = useCart();
  const t = hydroTranslations[language];
  const [open, setOpen] = useState(false);
  const [shared, setShared] = useState(true);
  const nav = useRef<HTMLElement>(null);
  useEffect(() => {
    const detect = () =>
      setShared(
        !!document.querySelector(
          "header:not([data-hydro-header]),[role=banner],.header,.header_container,.header_wrapper,#header",
        ),
      );
    detect();
    const observer = new MutationObserver(detect);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!open) return;
    const outside = (e: PointerEvent) => {
      if (!nav.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  if (shared) return null;
  function select(code: HydroLanguage) {
    const api = context as typeof context & {
      setLanguage?: (value: HydroLanguage) => void;
      changeLanguage?: (value: HydroLanguage) => void;
    };
    const choose = api.setLanguage ?? api.changeLanguage;
    if (choose) choose(code);
    else {
      document.cookie = "algo_lang=" + code + "; Max-Age=31536000; Path=/; SameSite=Lax";
      window.location.reload();
    }
    setOpen(false);
  }
  const actions = (
    <>
      <div className="langs" role="group" aria-label={t.header.language}>
        {(["UA", "RU", "EN"] as const).map((code) => (
          <button type="button" key={code} aria-pressed={language === code} onClick={() => select(code)}>
            {code}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="hydro-cart"
        aria-label={t.header.cart}
        onClick={() => {
          setOpen(false);
          openCart();
        }}
      >
        <img className="cart" src="/hydro/img/cart.svg" alt="" />
      </button>
      <a className="btn small" href="/#catalog">
        {t.header.selectBot}
      </a>
    </>
  );
  return (
    <div className="hydro-design">
      <header data-hydro-header="" ref={nav} className={open ? "hdr open" : "hdr"}>
        <a href="/">
          <img className="logo" src="/hydro/img/logo.svg" alt="ALGO" />
        </a>
        <nav className="hdr-menu">
          <a href="/#how-it-works">{t.header.howItWorks}</a>
          <a href="/#advantages">{t.header.advantages}</a>
          <div className="cat">
            <a href="/#catalog">
              {t.header.catalog}
              <img src="/hydro/img/bottom_arrow.svg" alt="" />
            </a>
            <div className="drop">
              {["Aero", "Terra", "Hydro"].map((bot) => (
                <a key={bot} href={"/" + bot.toLowerCase()}>
                  {bot} EA
                </a>
              ))}
            </div>
          </div>
          <a href="#reviews">{t.header.reviews}</a>
          <a href="/#faq">FAQ</a>
        </nav>
        <div className="hdr-right">{actions}</div>
        <button
          type="button"
          className="burger"
          aria-label={t.header.menu}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <i />
          <i />
          <i />
        </button>
        <nav
          className="mob"
          onClick={(e) => {
            if ((e.target as Element).closest("a")) setOpen(false);
          }}
        >
          <a href="#features">{t.menu.inside}</a>
          <a href="#explore-strategy">{t.workflow.title}</a>
          <a href="#view-live-performance">{t.menu.stats}</a>
          <a href="#reviews">{t.header.reviews}</a>
          <a href="#tests">{t.menu.tests}</a>
          <a href="#calculator">{t.calculator.title}</a>
          {actions}
        </nav>
      </header>
    </div>
  );
}
