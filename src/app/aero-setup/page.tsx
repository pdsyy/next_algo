'use client';

import Image from 'next/image';
import { Fragment, useMemo, useRef, useState, type ReactNode } from 'react';
import type { AeroSetupT, AeroVideo } from './types';
import {
  DEP_CHIPS,
  INITIAL_VALS,
  MAX_R,
  clampYear,
  compute,
  fmt,
  goalCfg,
  num,
  parseDep,
  pct,
  rp,
  usd,
  type Goal,
  type Profit,
} from './aeroCalc';
import './aero-setup.css';
import {useLanguage} from "@/context/LanguageProvider";

const MT5_URL = 'https://download.mql5.com/cdn/web/metaquotes.software.corp/mt5/mt5setup.exe';
const LICENSE_URL = 'https://vwqretlvkrravzguxydw.functions.eu-west-2.nhost.run/v1';

/* `код` → <code>, \n → <br> */
function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').map((line, i) => (
        <Fragment key={i}>
          {i > 0 && <br />}
          {line.split('`').map((part, j) => (j % 2 ? <code key={j}>{part}</code> : part))}
        </Fragment>
      ))}
    </>
  );
}

/* ───────────── видео: постер → YouTube по клику ───────────── */
function Player({ video, title, playLabel }: { video: AeroVideo; title: string; playLabel: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="player">
      {playing ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${video.yt}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
          title={title}
          allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
          allowFullScreen
        />
      ) : (
        <button
          className="cover"
          type="button"
          aria-label={playLabel}
          style={{ backgroundImage: `url(${video.poster})` }}
          onClick={() => setPlaying(true)}
        >
          <span className="play">
            <svg viewBox="0 0 24 24" width="30" height="30">
              <path d="M7 4.5v15l12-7.5z" fill="#fff" />
            </svg>
          </span>
          <span className="dur">{video.dur}</span>
        </button>
      )}
    </div>
  );
}

/* ───────────── шаг: заголовок + видео + «Коротко» ───────────── */
function StepSection({
  id,
  data,
  video,
  chips,
  inShort,
  playLabel,
  before,
  cardExtra,
}: {
  id: string;
  data: AeroSetupT['vps'];
  video: AeroVideo;
  chips: ReactNode;
  inShort: string;
  playLabel: string;
  before?: ReactNode;
  cardExtra?: ReactNode;
}) {
  return (
    <section className="step" id={id}>
      <div className="wrap">
        <div className="head">
          <div>
            <div className="kicker">{data.kicker}</div>
            <h2>{data.title}</h2>
            <p className="sub">{data.sub}</p>
          </div>
        </div>
        {before}
        <div className="grid">
          <div>
            <Player key={video.yt} video={video} title={data.title} playLabel={playLabel} />
            <div className="meta">{chips}</div>
          </div>
          <div className="card">
            <h3>{inShort}</h3>
            <ol className="steps">
              {data.steps.map((s, i) => (
                <li key={i}>
                  <Rich text={s.t} />
                  {s.s && <small>{s.s}</small>}
                </li>
              ))}
            </ol>
            {cardExtra}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────── копирование адреса лицензии ───────────── */
function CopyBox({ label, btn, value }: { label: string; btn: string; value: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const [done, setDone] = useState(false);
  const copy = async () => {
    const el = ref.current;
    if (el) { el.select(); el.setSelectionRange(0, 999); }
    try {
      if (navigator.clipboard) await navigator.clipboard.writeText(value);
      else document.execCommand('copy');
    } catch {
      document.execCommand('copy');
    }
    setDone(true);
    setTimeout(() => setDone(false), 1400);
  };
  return (
    <div className="copy">
      <div className="l">{label}</div>
      <div className="row">
        <input ref={ref} readOnly value={value} />
        <button type="button" onClick={copy}>{done ? '✓' : btn}</button>
      </div>
    </div>
  );
}

/* ───────────── калькулятор риска ───────────── */
function RiskCalculator({ c }: { c: Record<string, string> }) {
  const [depStr, setDepStr] = useState('10 000');
  const [goal, setGoal] = useState<Goal>('risk');
  const [prof, setProf] = useState<Profit>('keep');
  const [vals, setVals] = useState<Record<Goal, number>>(INITIAL_VALS);

  const dep = parseDep(depStr);
  const cfg = goalCfg(goal, prof);
  const val = vals[goal];
  const r = useMemo(() => compute(dep, goal, val, prof), [dep, goal, val, prof]);
  const has = dep > 0;

  const notes = useMemo(() => {
    const out: { tone: 'good' | 'warn' | 'bad'; title: string; text: string }[] = [];
    const maxS = rp(MAX_R);
    if (!has) {
      out.push({ tone: 'warn', title: c.n_empty_t, text: fmt(c.n_empty, { min: usd(compute(1, 'risk', 2, 'keep').min) }) });
      return out;
    }
    if (r.overMax) out.push({ tone: 'warn', title: fmt(c.n_max_t, { max: maxS }), text: fmt(c.n_max, { max: maxS }) });
    if (r.underMin) out.push({ tone: 'warn', title: c.n_min_t, text: c.n_min });
    if (r.low) {
      out.push({
        tone: 'bad',
        title: c.n_low_t,
        text: fmt(r.beyond ? c.n_low_x : c.n_low, { r: rp(r.set), min: usd(r.min), eff: rp(r.eff), max: maxS }),
      });
    } else if (r.small) {
      out.push({
        tone: 'warn',
        title: r.eff < r.set ? c.n_small_t_lo : c.n_small_t_hi,
        text: fmt(c.n_small, { r: rp(r.set), eff: rp(r.eff), rec: usd(r.rec) }),
      });
    } else {
      out.push({ tone: 'good', title: c.n_ok_t, text: fmt(c.n_ok, { r: rp(r.set), rec: usd(r.rec) }) });
    }
    return out;
  }, [c, has, r]);

  const pos = Math.min(100, (r.set / MAX_R) * 100);
  const pre = r.beyond ? c.more + ' ' : '';
  const goals: Goal[] = ['risk', 'dd', 'year'];
  const profs: Profit[] = ['keep', 'out'];

  const changeProf = (k: Profit) => {
    setProf(k);
    setVals((v) => ({ ...v, year: clampYear(v.year, k) }));
  };

  return (
    <>
      <div className="calc">
        <div className="pnl">
          <div className="fld">
            <label className="lbl" htmlFor="aero-c-dep">{c.dep}</label>
            <div className="money">
              <span>$</span>
              <input
                id="aero-c-dep"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={depStr}
                onChange={(e) => setDepStr(e.target.value)}
                onBlur={() => { if (dep > 0) setDepStr(num(dep)); }}
              />
            </div>
            <div className="chips">
              {DEP_CHIPS.map((v) => (
                <button
                  key={v}
                  type="button"
                  className={has && num(dep) === num(v) ? 'on' : undefined}
                  onClick={() => setDepStr(num(v))}
                >
                  {num(v)}
                </button>
              ))}
            </div>
          </div>

          <div className="fld">
            <span className="lbl" id="aero-c-goal-l">{c.goal}</span>
            <div className="seg" role="group" aria-labelledby="aero-c-goal-l">
              {goals.map((k) => (
                <button key={k} type="button" aria-pressed={goal === k} onClick={() => setGoal(k)}>
                  {c['g_' + k]}
                </button>
              ))}
            </div>
            <div className="slider">
              <input
                type="range"
                min={cfg.min}
                max={cfg.max}
                step={cfg.step}
                value={val}
                aria-labelledby="aero-c-goal-l"
                style={{ backgroundSize: `${((val - cfg.min) / (cfg.max - cfg.min)) * 100}% 100%` }}
                onChange={(e) => { const v = +e.target.value; setVals((s) => ({ ...s, [goal]: v })); }}
              />
              <output>{rp(val)}</output>
            </div>
            <p className="hnt">{c['h_' + goal]}</p>
          </div>

          <div className="fld">
            <span className="lbl" id="aero-c-prof-l">{c.prof}</span>
            <div className="seg" role="group" aria-labelledby="aero-c-prof-l">
              {profs.map((k) => (
                <button key={k} type="button" aria-pressed={prof === k} onClick={() => changeProf(k)}>
                  {c['p_' + k]}
                </button>
              ))}
            </div>
            <p className="hnt">{c['h_' + prof]}</p>
          </div>
        </div>

        <div className="pnl ans" aria-live="polite">
          <div className="res">
            <div>
              <div className="lbl">{c.set}</div>
              <div className="big">
                {String(r.set).replace(/\.0$/, '')}
                <small>%</small>
              </div>
            </div>
            <div className="side">
              <b>{has ? r.lot.toFixed(2) : '—'}</b>
              <span>{c.lot}</span>
              <span>{has && !r.low ? c.step : ''}</span>
            </div>
          </div>

          <div className="scale" aria-hidden="true">
            <div className="pin" style={{ left: `${Math.max(4, Math.min(96, pos))}%` }}>{rp(r.set)}</div>
            <div className="track"><div className="fill" style={{ width: `${pos}%` }} /></div>
            <div className="tick first" style={{ left: '0%' }}>0</div>
            <div className="tick" style={{ left: '20%' }}>2%<em>{c.t2}</em></div>
            <div className="tick" style={{ left: '50%' }}>5%<em>{c.t5}</em></div>
            <div className="tick last" style={{ left: '100%' }}>10%<em>{c.t10}</em></div>
          </div>

          <div className="stats">
            <div className="stat">
              <span className="lbl">{c.s_year}</span>
              <span className="v">{has ? `${pre}+${pct(r.year)}` : '—'}</span>
            </div>
            <div className="stat neg">
              <span className="lbl">{c.s_dd}</span>
              <span className="per">{c.s_dd_p}</span>
              <span className="v">{has ? `${pre}\u2212${pct(r.dd)}` : '—'}</span>
            </div>
          </div>

          <div className="notes">
            {notes.map((n, i) => (
              <div key={i} className={`note ${n.tone}`}>
                <b>{n.title}</b>
                {n.text}
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className="cfoot">{c.foot}</p>
    </>
  );
}

const TIP_ICONS = [
  <><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" /></>,
  <path d="M5 12h14M12 5l7 7-7 7" />,
  <path d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  <><path d="M12 3v3M12 18v3M4.2 7.5l2.6 1.5M17.2 15l2.6 1.5M4.2 16.5l2.6-1.5M17.2 9l2.6-1.5" /><circle cx="12" cy="12" r="3.5" /></>,
];

const ROAD_HREFS = ['#vps', '#terminal', '#bot', '#params'];

/* ───────────── страница ───────────── */
export default function Page() {
  const { t } = useLanguage();
  const a = t.aeroSetup as AeroSetupT;
  const { common, hero, videos, params, risk, tips } = a;

  return (
    <div className="aero">
      <section className="hero">
        <div className="wrap">
          <div>
            <div className="kicker">{hero.kicker}</div>
            <h1>{hero.title}</h1>
            <p className="lead">{hero.lead}</p>
            <div className="road">
              {hero.roadmap.map((s, i) => (
                <a key={i} href={ROAD_HREFS[i]}>
                  <div className="n">{String(i + 1).padStart(2, '0')}</div>
                  <div className="t">{s.title}</div>
                  <div className="d">{s.desc}</div>
                </a>
              ))}
            </div>
          </div>
          <Image className="box" src="/aero-setup/img/box.png" alt="" width={672} height={700} priority />
        </div>
      </section>

      {/* 01 VPS */}
      <StepSection
        id="vps"
        data={a.vps}
        video={videos.vps}
        inShort={common.inShort}
        playLabel={common.play}
        chips={
          <>
            <span className="chip">Windows</span>
            <span className="chip">MacBook</span>
            <span className="chip">Zomro · Hyonix · FXVM</span>
          </>
        }
      />

      {/* 02 TERMINAL */}
      <StepSection
        id="terminal"
        data={a.terminal}
        video={videos.terminal}
        inShort={common.inShort}
        playLabel={common.play}
        chips={
          <>
            <span className="chip">MetaTrader 5</span>
            <span className="chip">{a.terminal.chipBroker}</span>
          </>
        }
        before={
          <div className="dl" style={{ marginTop: 28 }}>
            <Image className="ic" src="/aero-setup/img/mt5.png" alt="MetaTrader 5" width={180} height={180} />
            <div>
              <div className="nm">mt5setup.exe</div>
              <div className="ds">{a.terminal.dlDesc}</div>
            </div>
            <a className="btn" href={MT5_URL} rel="noopener">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
              </svg>
              {a.terminal.dlBtn}
            </a>
          </div>
        }
      />

      {/* 03 BOT */}
      <StepSection
        id="bot"
        data={a.bot}
        video={videos.aero}
        inShort={common.inShort}
        playLabel={common.play}
        chips={
          <>
            <span className="chip">XAUUSD · D1</span>
            <span className="chip">{a.bot.chipHedging}</span>
          </>
        }
        cardExtra={
          <>
            <CopyBox label={a.bot.licLabel} btn={a.bot.copy} value={LICENSE_URL} />
            <div className="links">
              <a className="btn ghost" href="#params">{a.bot.linkParams}</a>
              <a className="btn ghost" href="#risk">{a.bot.linkRisk}</a>
            </div>
          </>
        }
      />

      {/* ПАРАМЕТРЫ */}
      <section className="step" id="params">
        <div className="wrap">
          <div className="kicker">{params.kicker}</div>
          <h2>{params.title}</h2>
          <p className="sub">{params.sub}</p>

          <nav className="pnav">
            {[...params.groups, params.faq].map((g) => (
              <a key={g.id} href={`#${g.id}`}>{g.title}</a>
            ))}
          </nav>

          <div className="pgroups">
            {params.groups.map((g) => (
              <div className="pgrp" id={g.id} key={g.id}>
                <div className="pgrp-h">
                  <span className="lt">{g.letter}</span>
                  <h3>{g.title}</h3>
                </div>
                {g.items.map((it) => (
                  <div className="prm" id={`prm-${it.id}`} key={it.id}>
                    <div className="pn">
                      <div className="nm">{it.name}</div>
                      {it.def != null && (
                        <div className="def">{common.defaultLabel} <b>{it.def}</b></div>
                      )}
                    </div>
                    <div className="pd">
                      <div><Rich text={it.desc} /></div>
                      {it.hint && <div className="hint"><Rich text={it.hint} /></div>}
                      {it.calc && <a className="to-calc" href="#risk">{it.calc}</a>}
                    </div>
                  </div>
                ))}
              </div>
            ))}

            <div className="pgrp" id={params.faq.id}>
              <div className="pgrp-h">
                <span className="lt">{params.faq.letter}</span>
                <h3>{params.faq.title}</h3>
              </div>
              {params.faq.items.map((q, i) => (
                <details className="qa" key={i}>
                  <summary>{q.q}</summary>
                  <div className="ans">{q.a}</div>
                </details>
              ))}
            </div>
          </div>

          <div className="riskwarn">
            <b>{params.riskWarn.label}</b> {params.riskWarn.text}
          </div>
        </div>
      </section>

      {/* КАЛЬКУЛЯТОР */}
      <section className="step" id="risk">
        <div className="wrap">
          <div className="kicker">{risk.kicker}</div>
          <h2>{risk.title}</h2>
          <p className="sub">{risk.sub}</p>
          <RiskCalculator c={risk.calc} />
          <div className="calc-next">
            <a className="btn ghost" href="#prm-RiskPercent">{risk.next}</a>
          </div>
        </div>
      </section>

      {/* СОВЕТЫ */}
      <section className="step" id="tips">
        <div className="wrap">
          <div className="kicker">{tips.kicker}</div>
          <h2>{tips.title}</h2>
          <p className="sub">{tips.sub}</p>
          <div className="tips">
            {tips.items.map((tip, i) => (
              <div className="tip" key={i}>
                <div className="i">
                  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    {TIP_ICONS[i]}
                  </svg>
                </div>
                <h4>{tip.title}</h4>
                <p>{tip.text}</p>
                {tip.path && <div className="path"><Rich text={tip.path} /></div>}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
