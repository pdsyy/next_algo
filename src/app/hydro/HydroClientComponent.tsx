"use client";
import React, {useCallback, useEffect, useRef, useState} from "react";
import { useLanguage } from "@/context/LanguageProvider";
import AddToCartButton from "@/components/cartPopup/AddToCartButton";
import EarthFooter from "@/app/aero/components/EarthFooter";
import { hydroTranslations, getHydroLanguage } from "./translations";
import { hydroData } from "./data";
import HydroHeader from "./components/HydroHeader";
import HydroVideoComponent from "./components/HydroVideoComponent";
import HydroTrackRecord from "./components/HydroTrackRecord";
import HydroReviews from "./components/HydroReviews";
import HydroCalculator from "./components/HydroCalculator";
import { balance, trade } from "./components/charts";
import { Symbols } from "./components/Symbols";
import "./hydro.css";
import "./blocks.css";
import Image from "next/image";
import results_fw from "./images/results.png"
import PageLoader, {LoaderStage} from "@/app/Pageloader";

const features = [
  ["seven", "streams", "seven_big"],
  ["risk", "gauge", "risk"],
  ["protection", "shield", "protect"],
  ["setup", "chart", "chart"],
  ["news", "filter", "news"],
] as const;
function Icon({ name }: { name: string }) {
  return (
    <svg className="ic" aria-hidden="true">
      <use href={"#hydro-i-" + name} />
    </svg>
  );
}
function Row({ label, value, vertical = false }: { label: string; value: string; vertical?: boolean }) {
  return (
    <div className={vertical ? "row v" : "row"}>
      <span>{label}</span>
      <b>{value}</b>
    </div>
  );
}
export default function HydroClientComponent() {
  const { language: code, t: common } = useLanguage();
  const language = getHydroLanguage(code);
  const lang = useLanguage();
  const tr = lang.t
  const locale = language === "UA" ? "uk" : language.toLowerCase();
  const t = hydroTranslations[language];
  const { hero, workflow, tests, buy } = t;
  const { product, tests: result } = hydroData;
  const [small, setSmall] = useState(false);
  const chart = useRef<HTMLDivElement>(null);
  const handleLoaderDone = useCallback(() => {
    const id = window.location.hash.replace("#", "");
    if (!id) return;

    const element = document.getElementById(id);
    if (!element) return;

    const headerOffset = 80;

    if (element.offsetHeight > window.innerHeight * 0.8) {
      const top = element.getBoundingClientRect().top + window.pageYOffset;
      window.scrollTo({top: top - headerOffset, behavior: "smooth"});
    } else {
      element.scrollIntoView({behavior: "smooth", block: "center"});
    }
  }, []);

  const [heroReady, setHeroReady] = useState(false);
  const [stages, setStages] = useState<Partial<Record<LoaderStage, boolean>>>({});

  useEffect(() => {
    const query = window.matchMedia("(max-width:640px)");
    const update = () => setSmall(query.matches);
    update();
    query.addEventListener("change", update);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((item) => item.isIntersecting)) {
          chart.current?.classList.add("on");
          observer.disconnect();
        }
      },
      { threshold: 0.28 },
    );
    if (chart.current) observer.observe(chart.current);
    return () => {
      query.removeEventListener("change", update);
      observer.disconnect();
    };
  }, []);
  return (
    <div className="product_page hydro-page" lang={locale}>
      <PageLoader stages={stages} ready={heroReady} onDone={handleLoaderDone}/>
      <HydroHeader />
      <Symbols />
      <div className="hydro-design">
        <section className="hero">
          <picture>
            <source media="(max-width:640px)" srcSet="/hydro/img/hero_m.webp" />
            <img
              className="hbg"
              src="/hydro/img/hero.webp"
              srcSet="/hydro/img/hero_mid.webp 2200w, /hydro/img/hero.webp 3840w"
              sizes="(max-width:1000px) 170vw, (max-width:1440px) 1900px, 100vw"
              fetchPriority="high"
              alt={hero.alt}
            />
          </picture>
          <div className="veil" />
          <div className="wrap">
            <div className="htx">
              <h1>{hero.title}</h1>
              <p>{hero.description}</p>
              <div className="ctas">
                <a className="btn" href="#view-live-performance">
                  {hero.viewPerformance}
                </a>
                <a className="btn ghost" href="#explore-strategy">
                  {hero.exploreStrategy}
                </a>
              </div>
              <a className="go" href="#purchase-bot">
                {hero.ready} <b>{hero.get}</b>
              </a>
            </div>
          </div>
        </section>
      </div>
      <section id="about">
        <HydroVideoComponent language={language} />
      </section>
      <div className="hydro-design">
        <section className="sec" id="features">
          <div className="wrap">
            <div className="head">
              <div className="kick">{t.features.label}</div>
              <h2>{t.features.title}</h2>
            </div>
            <div className="bento">
              {features.map(([name, icon, image]) => {
                const item = t.features[name];
                const copy = (
                  <>
                    <h3>
                      <Icon name={icon} />
                      {item.title}
                    </h3>
                    <p>{item.description}</p>
                  </>
                );
                return (
                  <article key={name} className={name === "seven" ? "card big" : "card"}>
                    {name === "seven" ? copy : <div>{copy}</div>}
                    <img src={"/hydro/img/il_" + image + ".webp"} alt="" loading="lazy" />
                  </article>
                );
              })}
            </div>
          </div>
        </section>
        <section className="sec" id="explore-strategy">
          <div className="wrap">
            <div className="head">
              <div className="kick">{workflow.label}</div>
              <h2>{workflow.title}</h2>
              <p>{workflow.description}</p>
            </div>
            <div className="steps">
              {[workflow.level, workflow.entry, workflow.trailing].map((item, i) => (
                <div key={i}>
                  <b>0{i + 1}</b>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
              ))}
            </div>
            <div className="chart" ref={chart} dangerouslySetInnerHTML={{ __html: trade(t, small) }} />
            <div className="card pillc">
              <h3>
                <Icon name="shield" />
                {workflow.prop.title}
              </h3>
              <p>{workflow.prop.description}</p>
            </div>
          </div>
        </section>
      </div>
      <HydroTrackRecord t={{ hydro: t }} language={locale} />
      <HydroReviews language={language} />
      <div className="hydro-design">
        <section className="sec" id="tests">
          <div className="wrap">
            <div className="head">
              <h2>{tests.title}</h2>
            </div>
            <div className="card test">
              <div className="tg">
                <div>
                  <h4>{tests.period}</h4>
                  <Row label={tests.timeframe} value={tests.timeframeValue} />
                  <Row label={tests.dates} value={result.period} />
                </div>
                <div>
                  <h4>{tests.depositProfit}</h4>
                  <div className="two">
                    <Row label={tests.startDeposit} value={result.initial} vertical />
                    <Row label={tests.netProfit} value={result.profit} vertical />
                  </div>
                  <Row label={tests.pairs} value={result.pair} />
                </div>
                <div>
                  <h4>{tests.risk}</h4>
                  <Row label={tests.maxDrawdown} value={result.drawdown} />
                  <h4 className="h2nd">{tests.trades}</h4>
                  <Row label={tests.winTrades} value={result.won} />
                </div>
              </div>


              <Image src={results_fw} alt="" style = {{height:"auto"}}/>



              {/*qwe*/}
            </div>
          </div>
        </section>
        <section className="sec" id="calculator">
          <div className="wrap">
            <div className="head">
              <h2>{t.calculator.title}</h2>
            </div>
            <HydroCalculator locale={locale} />
          </div>
        </section>
        <section className="sec" id="purchase-bot">
          <div className="wrap">
            <div className="card buy">
              <img className="box" src={product.imageSrc} loading="lazy" alt={product.name} />
              <div className="ptx">
                <h3>{product.name}</h3>
                <p>
                  {buy.line1}
                  <br />
                  {buy.line2}
                </p>
                <div className="pst" lang="en">
                  {Object.entries(hydroData.metrics).map(([label, value]) => (
                    <div key={label}>
                      <span>{label}</span>
                      <b>{value}</b>
                    </div>
                  ))}
                </div>
                <div className="cost">
                  <span>{buy.price}</span>
                  <b>
                    {product.unitPrice} <i>USD</i>
                  </b>
                </div>
                <div className="bot_marquee">
                <div className="bot_marquee_group mq">

                          <span className="marquee_text"
                                key={tr.home.botsList[1].name + 6}>{tr.home.botsList[1].oneTimePayment} · {tr.home.botsList[1].lifetimeAccess} · {tr.home.botsList[1].allUpdatesIncluded} · {tr.home.botsList[1].oneTimePayment} · {tr.home.botsList[1].lifetimeAccess} · {tr.home.botsList[1].allUpdatesIncluded}</span>

                </div>
                </div>
                <AddToCartButton className="btn wide" product={{ ...product, subtitle: buy.line1 }}>
                  {buy.buy}
                </AddToCartButton>
              </div>
            </div>
          </div>
        </section>
      </div>
      <EarthFooter />
      <div className="tech_page_footer_list desk_none">
        <a href="/terms-and-conditions" className="footer_menu_item">
          {common.legalFooter.termsAndConditions}
        </a>
        <a href="/software-use-trading-risk-disclosure" className="footer_menu_item">
          {common.legalFooter.softwareUseTradingRiskDisclosure}
        </a>
        <a href="/privacy-policy" className="footer_menu_item">
          {common.legalFooter.privacyPolicy}
        </a>
        <div className="copyrights_algo desk_none_none">@algo 2026</div>
      </div>
    </div>
  );
}
