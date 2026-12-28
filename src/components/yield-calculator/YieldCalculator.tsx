"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLanguage } from "@/context/LanguageProvider";
import {
  bots,
  deposits,
  labels,
  titles,
  resolveLanguage,
  period,
  money,
  estimate,
  type Bot,
  type Mode,
} from "./settings";
import { mountScene } from "./scene";
import "./calculator.css";

export type CalculatorProps = {
  /** Kept for existing callers. The selected bot now determines the rate table. */
  name?: string;
  startPercentage?: number | string;
  locale?: string;
  embedded?: boolean;
  id?: string;
};

const initialYears = 3;
const names = { aero: "Aero", terra: "Terra", hydro: "Hydro" };

function Picture({ file, layer }: { file: string; layer: string }) {
  return <img className={"awyc-" + layer} src={"/calculators/" + file} draggable={false} alt="" />;
}

function Wave() {
  return (
    <svg viewBox="0 0 1200 20" preserveAspectRatio="none">
      <path d="M0 10 Q75 -4 150 10 T300 10 T450 10 T600 10 T750 10 T900 10 T1050 10 T1200 10 V20 H0z" />
    </svg>
  );
}

function Landscape({ bot }: { bot: Bot }) {
  const emblem = <Picture file={bot + ".png"} layer="em" />;
  const sea = <Picture file="aero_sea.webp" layer="sea" />;
  return (
    <div className="awyc-fx" aria-hidden="true">
      {bot === "hydro" ? (
        <>
          <Picture file="hydro_bg.jpg" layer="bg" />
          <div className="awyc-w">
            <Wave />
            <Wave />
          </div>
          <canvas className="awyc-gl" />
          {emblem}
        </>
      ) : bot === "terra" ? (
        <>
          <Picture file="terra_moss.webp" layer="ms" />
          <i className="awyc-hl" />
          <canvas className="awyc-tr" />
          <Picture file="terra_moss_front.webp" layer="ms" />
          <canvas className="awyc-gl" />
          {emblem}
        </>
      ) : (
        <>
          <Picture file="aero_sky.webp" layer="sky" />
          {sea}
          {sea}
          <canvas className="awyc-gl" />
          {emblem}
          {sea}
          <canvas className="awyc-gl" />
        </>
      )}
    </div>
  );
}

function useShownAmount(target: number) {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  useEffect(() => {
    const start = current.current;
    if (start === target) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      current.current = target;
      setShown(target);
      return;
    }
    const since = performance.now();
    let frame: number;
    function update(now: number) {
      const progress = Math.max(0, Math.min(1, (now - since) / 350));
      current.current = target + (start - target) * (1 - progress) ** 3;
      setShown(Math.round(current.current / 10) * 10);
      if (progress < 1) frame = requestAnimationFrame(update);
    }
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return shown;
}

export default function YieldCalculator({
  bot,
  locale: override,
  embedded = false,
  id,
}: CalculatorProps & { bot: Bot }) {
  const { language } = useLanguage()!;
  const locale = resolveLanguage(override ?? language);
  const t = labels[locale];
  const [mode, setMode] = useState<Mode>(1);
  const [deposit, setDeposit] = useState(10000);
  const [years, setYears] = useState(initialYears);
  const { total, drawdown } = estimate(bot, mode, deposit, years);
  const shown = useShownAmount(total);
  const term = period(years, locale);
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof mountScene> | null>(null);
  useEffect(() => {
    if (!host.current) return;
    const instance = mountScene(host.current, initialYears, setYears);
    scene.current = instance;
    return () => {
      instance.dispose();
      scene.current = null;
    };
  }, [bot]);
  useEffect(() => {
    scene.current?.setYears(years);
  }, [years, bot]);

  const calculator = (
    <div className="awyc awyc-free" id={embedded ? id : undefined} ref={host} data-bot={bot} lang={locale}>
      <Landscape bot={bot} />
      <div className="awyc-tk" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((n) => (
          <span key={n}>{period(n, locale)}</span>
        ))}
      </div>
      <div className="awyc-ob" aria-hidden="true">
        <span>
          <b>{money(shown, locale)}</b>
          <small>
            {t.after}
            {term}
          </small>
        </span>
      </div>
      <div className="awyc-pn">
        <small>{t.sum}</small>
        <div className="awyc-dp" role="group" aria-label={t.sum}>
          {deposits.map((d) => (
            <button key={d} type="button" aria-pressed={deposit === d} onClick={() => setDeposit(d)}>
              {money(d, locale)}
            </button>
          ))}
        </div>
        <small>{t.mode}</small>
        <div className="awyc-md" role="group" aria-label={t.mode}>
          {bots[bot].m.map(([percent], i) => (
            <button key={percent} type="button" aria-pressed={mode === i} onClick={() => setMode(i as Mode)}>
              {t.modes[i]}
              <small>
                +{percent}
                {t.per}
              </small>
            </button>
          ))}
        </div>
        <div className="awyc-rs">
          <small>{t.res}</small>
          <b>{money(shown, locale)}</b>
          <em>
            +{money(Math.max(0, shown - deposit), locale)}
            {t.profit}
          </em>
          <small>{t.dd.replace("%", drawdown + "%")}</small>
        </div>
      </div>
      <label className="awyc-tm">
        <span>
          <span>{t.term}</span>
          <b>{term}</b>
        </span>
        <input
          aria-label={t.term}
          aria-valuetext={term + ", " + money(total, locale)}
          type="range"
          min={0.5}
          max={5}
          step={0.5}
          value={years}
          style={{ "--p": ((years - 0.5) / 4.5) * 100 + "%" } as CSSProperties}
          onChange={(e) => setYears(e.currentTarget.valueAsNumber)}
        />
        <span className="awyc-en">
          <span>{t.half}</span>
          <span>{period(5, locale)}</span>
        </span>
      </label>
    </div>
  );
  return embedded ? (
    calculator
  ) : (
    <section id={id} className="awyc-section" lang={locale}>
      <h2>
        {titles[locale]} {names[bot]}
      </h2>
      {calculator}
    </section>
  );
}
