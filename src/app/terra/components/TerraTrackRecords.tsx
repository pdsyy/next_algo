'use client';

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import './TerraTrackRecord.css';


export type AccountKey = 'legacy' | 'terra70k' | 'current';
export interface GainPoint {
    date: string;
    gain: number;
}
interface AccountData {
    bot: 'terra';
    accountUrl: string | null;
    account: AccountKey;
    points: GainPoint[];
}
export type TerraAccountLabels = Partial<Record<AccountKey, { title: ReactNode; description: ReactNode }>>;
export interface TerraTrackRecordTranslations {
    aero: {
        statistics: {
            label: ReactNode;
            title: ReactNode;
            description: ReactNode;
            accounts?: Partial<Record<AccountKey | 'darwinex', { title: ReactNode; description: ReactNode }>>;
            archivedTitle: ReactNode;
            archivedDescription: ReactNode;
            archivedDescriptionTerra: ReactNode;
            openMyfxbook: ReactNode;
        };
        portfolio: {
            elements: ReactNode;
            title: ReactNode;
            deposit: ReactNode;
            myfxbook: ReactNode;
        };
    };
}
export interface TerraTrackRecordProps {
    t: TerraTrackRecordTranslations;
    language?: string;
    deposit?: string;
    // Optional tab overrides; independent of the existing t.terra translations.
    accountLabels?: TerraAccountLabels;
}
function isMyfxbookUrl(value: unknown): value is string {
    if (typeof value !== 'string') return false;
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && !url.username && !url.password && !url.port
            && (url.hostname === 'www.myfxbook.com' || url.hostname === 'myfxbook.com');
    } catch { return false; }
}
function isAccountData(value: unknown): value is AccountData {
    if (typeof value !== 'object' || value === null) return false;
    const data = value as Record<string, unknown>;
    return data.bot === 'terra'
        && (data.accountUrl === null || isMyfxbookUrl(data.accountUrl))
        && (data.account === 'legacy' || data.account === 'current' || data.account === 'terra70k')
        && Array.isArray(data.points)
        && data.points.every((point: unknown) => {
            if (typeof point !== 'object' || point === null) return false;
            const p = point as Record<string, unknown>;
            if (typeof p.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(p.date)
                || typeof p.gain !== 'number' || !Number.isFinite(p.gain)) return false;
            const date = new Date(`${p.date}T00:00:00Z`);
            return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === p.date;
        });
}

// Terra IDs and URLs are configured on the server in api/myfxbook/terra/accounts.mjs.
// The tab order and initial selection match the supplied Terra screenshot.
const accounts = [
    { key: 'legacy' },
    { key: 'terra70k' },
    { key: 'current' },
] as const;
const messages = {
    en: { gain: 'Account activity', loading: 'Loading account data…', error: 'Account data is temporarily unavailable.', empty: 'No chart data is available for this account.', retry: 'Try again', chart: 'Account growth, %', account: 'Account', accounts: { legacy: { title: 'Archived MT4', description: '2+ years · real account' }, terra70k: { title: 'Terra 70k', description: 'archive' }, current: { title: 'Current MT5', description: 'real account' } } },
    ru: { gain: 'Динамика счета', loading: 'Загружаем данные счёта…', error: 'Данные счёта временно недоступны.', empty: 'Для этого счёта пока нет данных графика.', retry: 'Повторить', chart: 'Доходность счёта, %', account: 'Счёт', accounts: { legacy: { title: 'Архивный MT4', description: '2+ года · реальный счёт' }, terra70k: { title: 'Terra 70k', description: 'архив' }, current: { title: 'Текущий MT5', description: 'реальный счёт' } } },
    ua: { gain: 'Динаміка рахунку', loading: 'Завантажуємо дані рахунку…', error: 'Дані рахунку тимчасово недоступні.', empty: 'Для цього рахунку поки немає даних графіка.', retry: 'Повторити', chart: 'Дохідність рахунку, %', account: 'Рахунок', accounts: { legacy: { title: 'Архівний MT4', description: '2+ роки · реальний рахунок' }, terra70k: { title: 'Terra 70k', description: 'архів' }, current: { title: 'Поточний MT5', description: 'реальний рахунок' } } },
};
type ChartText = (typeof messages)[keyof typeof messages];
interface GrowthChartProps { points: GainPoint[]; text: ChartText; locale: string; }

const signed = (n: number) => `${n > 0 ? '+' : ''}${n.toFixed(2)}%`;
const time = (date: string) => Date.parse(`${date}T00:00:00Z`);

function niceTicks(lo: number, hi: number, count: number) {
    const raw = (hi - lo) / count || 1;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const norm = raw / mag;
    const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10) * mag;
    const ticks: number[] = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) ticks.push(Number(v.toFixed(10)));
    return { ticks, decimals: step >= 1 ? 0 : Math.min(2, Math.ceil(-Math.log10(step))) };
}

const DURATION = 1100;
const ease = (p: number) => 1 - Math.pow(1 - p, 3);

function GrowthChart({ points, text, locale }: GrowthChartProps) {
    const gradient = useId().replace(/:/g, '');
    const svgRef = useRef<SVGSVGElement | null>(null);
    const [hover, setHover] = useState<number | null>(null);
    const [progress, setProgress] = useState(0);
    // Реальные размеры в пикселях: viewBox = размер блока, поэтому текст не растягивается
    const [size, setSize] = useState({ w: 0, h: 0 });
    const width = size.w || 600, height = size.h || 270;
    const compact = width < 500;
    const left = 20, right = width - (compact ? 56 : 64), top = compact ? 72 : 85, bottom = height - (compact ? 34 : 40);
    const fontSize = compact ? 11 : 12;
    useEffect(() => {
        const svg = svgRef.current;
        if (!svg) return;
        const measure = () => setSize(prev => {
            const w = svg.clientWidth, h = svg.clientHeight;
            return prev.w === w && prev.h === h ? prev : { w, h };
        });
        measure();
        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(measure);
        observer.observe(svg);
        return () => observer.disconnect();
    }, []);
    const geometry = useMemo(() => {
        const firstPoint = points[0];
        const lastPoint = points[points.length - 1];
        if (!firstPoint || !lastPoint) return null;
        let lo = 0, hi = 0;
        for (const point of points) { lo = Math.min(lo, point.gain); hi = Math.max(hi, point.gain); }
        const span = hi - lo || 1;
        lo -= span * .06; hi += span * .1;
        const first = time(firstPoint.date), last = time(lastPoint.date);
        const xt = (t: number) => first === last ? (left + right) / 2 : left + (t - first) / (last - first) * (right - left);
        const x = (date: string) => xt(time(date));
        const y = (gain: number) => bottom - (gain - lo) / (hi - lo) * (bottom - top);
        return { x, xt, y, lo, hi, first, last };
    }, [points, left, right, top, bottom]);

    // Анимация: стартует, когда график появился в окне (или сразу без IntersectionObserver).
    // График перемонтируется при смене счёта (key), поэтому при переключении запускается заново.
    useEffect(() => {
        const svg = svgRef.current;
        if (!svg) return;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setProgress(1); return; }
        let raf = 0;
        let observer: IntersectionObserver | null = null;
        const run = () => {
            const t0 = performance.now();
            const step = (now: number) => {
                const p = Math.min(1, (now - t0) / DURATION);
                setProgress(p);
                if (p < 1) raf = requestAnimationFrame(step);
            };
            raf = requestAnimationFrame(step);
        };
        if (typeof IntersectionObserver === 'undefined') run();
        else {
            observer = new IntersectionObserver(entries => {
                if (entries.some(entry => entry.isIntersecting)) { observer?.disconnect(); run(); }
            }, { threshold: .35 });
            observer.observe(svg);
        }
        return () => { cancelAnimationFrame(raf); observer?.disconnect(); };
    }, []);

    const firstPoint = points[0];
    const end = points[points.length - 1];
    if (!geometry || !firstPoint || !end) return null;
    const { x, xt, y, lo, hi, first, last } = geometry;
    const { ticks, decimals } = niceTicks(lo, hi, 6);
    const done = progress >= 1;

    // Точки, нарисованные к текущему моменту (последняя интерполируется для плавности)
    const cutoff = first + (last - first) * ease(progress);
    const drawn: Array<{ t: number; gain: number }> = [];
    for (let i = 0; i < points.length; i++) {
        const p = points[i];
        if (!p) continue;
        const t = time(p.date);
        if (i === 0 || t <= cutoff) { drawn.push({ t, gain: p.gain }); continue; }
        const prev = points[i - 1];
        if (prev) {
            const pt = time(prev.date);
            const k = t === pt ? 1 : (cutoff - pt) / (t - pt);
            drawn.push({ t: cutoff, gain: prev.gain + (p.gain - prev.gain) * k });
        }
        break;
    }
    const head = drawn[drawn.length - 1] ?? { t: first, gain: firstPoint.gain };
    const path = drawn.map((p, i) => `${i ? 'L' : 'M'}${xt(p.t)},${y(p.gain)}`).join(' ');

    const dateLabel = (date: string) => new Date(time(date)).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
    const active = hover === null || !done ? null : points[hover];
    const labelCount = compact ? 4 : 5;
    const monthLabel = (date: string) => new Date(time(date)).toLocaleDateString(locale, { month: 'short', year: '2-digit', timeZone: 'UTC' });

    /* Границы подписи в пикселях (учитываем выравнивание: первая — start, последняя — end) */
    const labelBox = (i: number): [number, number, string] | null => {
        const point = points[i];
        if (!point) return null;
        const label = monthLabel(point.date);
        const w = label.length * fontSize * .62;
        const cx = x(point.date);
        return i === 0 ? [cx, cx + w, label]
            : i === points.length - 1 ? [cx - w, cx, label]
                : [cx - w / 2, cx + w / 2, label];
    };

    /* Подписи оси X: равномерно по времени, без наложений */
    const indexes = (() => {
        const lastIdx = points.length - 1;
        const result: number[] = [0];
        const accepted: Array<[number, number, string]> = [];
        const firstBox = labelBox(0);
        if (firstBox) accepted.push(firstBox);

        /* Последняя подпись показывается всегда */
        const lastBox = lastIdx > 0 ? labelBox(lastIdx) : null;
        if (lastBox) { accepted.push(lastBox); result.push(lastIdx); }

        /* Средние подписи: только если не пересекаются с уже выбранными */
        for (let k = 1; k < labelCount - 1; k++) {
            const target = first + (last - first) * k / (labelCount - 1);
            let nearest = 0, best = Infinity;
            for (let i = 0; i < points.length; i++) {
                const p = points[i];
                if (!p) continue;
                const d = Math.abs(time(p.date) - target);
                if (d < best) { best = d; nearest = i; }
            }
            if (result.includes(nearest)) continue;
            const box = labelBox(nearest);
            if (!box) continue;
            const clash = accepted.some(a => (box[0] < a[1] + 10 && box[1] > a[0] - 10) || a[2] === box[2]);
            if (clash) continue;
            accepted.push(box);
            result.push(nearest);
        }
        return result.sort((a, b) => a - b);
    })();

    function pointer(event: ReactPointerEvent<SVGSVGElement>) {
        if (!done) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (!rect.width) return;
        const px = (event.clientX - rect.left) / rect.width * width;
        let closest = 0;
        for (let i = 1; i < points.length; i++) {
            const candidate = points[i], current = points[closest];
            if (candidate && current && Math.abs(x(candidate.date) - px) < Math.abs(x(current.date) - px)) closest = i;
        }
        setHover(closest);
    }
    return <>
        <div className="stat"><small>{text.gain}</small><strong>{signed(head.gain)}</strong></div>
        <svg ref={svgRef} className="atr-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={text.chart}
             tabIndex={0} onPointerMove={pointer} onPointerLeave={() => setHover(null)} onBlur={() => setHover(null)}
             onKeyDown={event => {
                 if (!done || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                 event.preventDefault();
                 setHover(i => event.key === 'Home' ? 0 : event.key === 'End' ? points.length - 1 : Math.max(0, Math.min(points.length - 1, (i ?? points.length - 1) + (event.key === 'ArrowRight' ? 1 : -1))));
             }}>
            <defs><linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#318767" stopOpacity=".22"/><stop offset="100%" stopColor="#318767" stopOpacity="0"/></linearGradient></defs>
            {ticks.map(value => <g key={value}><line x1={left} x2={right} y1={y(value)} y2={y(value)} stroke="#dedee2" strokeDasharray="3 4"/><text x={right + 10} y={y(value) + 4} fill="#858891" fontSize={fontSize}>{value.toFixed(decimals)}%</text></g>)}
            <path d={`${path} L${xt(head.t)},${bottom} L${xt(first)},${bottom} Z`} fill={`url(#${gradient})`}/>
            <path className="atr-line" d={path} fill="none" stroke="#318767" strokeWidth="2.2" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
            <circle cx={xt(head.t)} cy={y(head.gain)} r="9" fill="#318767" opacity=".16"/><circle cx={xt(head.t)} cy={y(head.gain)} r="4" fill="#318767"/>
            {indexes.map(i => { const point = points[i]; return point ? <text key={i} x={x(point.date)} y={height - 12} textAnchor={i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle'} fill="#858891" fontSize={fontSize}>{monthLabel(point.date)}</text> : null; })}
            {active && <g><line x1={x(active.date)} x2={x(active.date)} y1={70} y2={bottom} stroke="#c9cbd0"/><circle cx={x(active.date)} cy={y(active.gain)} r="5" fill="white" stroke="#318767" strokeWidth="2"/></g>}
        </svg>
        {active && <div className="atr-tooltip" role="status" style={{ left: `clamp(80px, ${x(active.date) / width * 100}%, calc(100% - 80px))` }}>{dateLabel(active.date)} · {signed(active.gain)}</div>}
    </>;
}

export default function TerraTrackRecord({ t, language = 'en', deposit = '$160,000', accountLabels }: TerraTrackRecordProps) {
    const [selected, setSelected] = useState(1);
    const [result, setResult] = useState<AccountData | null>(null);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [retry, setRetry] = useState(0);
    const root = useRef<HTMLElement | null>(null);
    const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
    const uid = useId();
    const account = accounts[selected] ?? accounts[1];
    const normalizedLanguage = language.toLowerCase();
    const text = normalizedLanguage === 'ru' ? messages.ru : normalizedLanguage === 'ua' || normalizedLanguage === 'uk' ? messages.ua : messages.en;
    const locale = normalizedLanguage === 'ru' ? 'ru-RU' : ['ua', 'uk'].includes(normalizedLanguage) ? 'uk-UA' : 'en-US';
    const statistics = t.aero.statistics, portfolio = t.aero.portfolio;
    const points = result?.account === account.key ? result.points : [];
    const showChart = !loading && !failed && points.length > 0;
    const accountUrl = result?.account === account.key ? result.accountUrl : null;

    useEffect(() => {
        const controller = new AbortController();
        setLoading(true); setFailed(false); setResult(null);
        fetch(`/api/myfxbook/terra?account=${account.key}`, { signal: controller.signal })
            .then(async response => {
                if (!response.ok) throw new Error('Request failed');
                const data: unknown = await response.json();
                if (!isAccountData(data) || data.account !== account.key) throw new Error('Invalid response');
                if (!controller.signal.aborted) setResult(data);
            }).catch(() => { if (!controller.signal.aborted) setFailed(true); })
            .finally(() => { if (!controller.signal.aborted) setLoading(false); });
        return () => controller.abort();
    }, [account.key, retry]);

    useEffect(() => {
        const section = root.current;
        if (!section) return;
        const media = matchMedia('(prefers-reduced-motion: reduce)');
        const reset = () => section?.querySelectorAll<HTMLElement>('.tilt').forEach(el => { el.style.transform = ''; });
        const move = (event: PointerEvent) => {
            if (media.matches || event.pointerType === 'touch') return;
            section.querySelectorAll('.coin').forEach(coin => {
                const rect = coin.getBoundingClientRect();
                const dx = Math.max(-1, Math.min(1, (event.clientX - rect.left - rect.width / 2) / (innerWidth * .45)));
                const dy = Math.max(-1, Math.min(1, (event.clientY - rect.top - rect.height / 2) / (innerHeight * .6)));
                const tilt = coin.querySelector<HTMLElement>('.tilt');
                if (tilt) tilt.style.transform = `rotateX(${-dy * 22}deg) rotateY(${dx * 22}deg)`;
            });
        };
        section.addEventListener('pointermove', move, { passive: true });
        section.addEventListener('pointerleave', reset);
        media.addEventListener('change', reset);
        return () => { section.removeEventListener('pointermove', move); section.removeEventListener('pointerleave', reset); media.removeEventListener('change', reset); };
    }, []);

    return <section className="atr atr--terra" ref={root}>
        <div className="sec"><div className="fit">
            <div className="top"><div className="eyebrow">{statistics.label}</div><h2>{statistics.title}</h2><p className="sub">{statistics.description}</p></div>
            <div className="stack">
                {['l', 'r'].map(side => <div className={`coin ${side}`} aria-hidden="true" key={side}><div className="tilt"><div className="face"/><div className="glare"/></div></div>)}
                <div className="card">
                    <div className="tabs" role="tablist" aria-label={text.account}>
                        <span className="pill" aria-hidden="true" style={{ transform: `translateX(${selected * 100}%)` }}/>
                        {accounts.map((item, i) => <button type="button" key={item.key} className="tab" role="tab" ref={el => { tabRefs.current[i] = el; }}
                                                           id={`${uid}-tab-${i}`} aria-controls={`${uid}-panel`} aria-selected={selected === i} tabIndex={selected === i ? 0 : -1}
                                                           onClick={() => setSelected(i)} onKeyDown={event => {
                            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
                            event.preventDefault();
                            const next = event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (i + (event.key === 'ArrowRight' ? 1 : 2)) % 3;
                            setSelected(next); tabRefs.current[next]?.focus();
                        }}><b>{(accountLabels?.[item.key] ?? text.accounts[item.key]).title}</b><span>{(accountLabels?.[item.key] ?? text.accounts[item.key]).description}</span></button>)}
                    </div>
                    <div className="note-wrap" data-open={account.key === 'legacy' || account.key === "terra70k"} aria-hidden={account.key === 'current'}><div className="note-clip"><div className="note"><div className="note-head"><span className="ic" aria-hidden="true">ⓘ</span><b>{statistics.archivedTitle}</b></div><p>{statistics.archivedDescriptionTerra}</p></div></div></div>
                    <div className="frame" role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-tab-${selected}`} aria-busy={loading} tabIndex={0}>
                        <div className="well" id="view-live-performance">
                            {!showChart && <div className="stat"><small>{text.gain}</small><strong>—</strong></div>}
                            {accountUrl && <a className="open" href={accountUrl} target="_blank" rel="noopener noreferrer">{statistics.openMyfxbook}</a>}
                            {loading ? <div className="atr-state" role="status">{text.loading}</div> : failed ? <div className="atr-state" role="alert">{text.error}<button type="button" onClick={() => setRetry(value => value + 1)}>{text.retry}</button></div> : points.length ? <GrowthChart key={account.key} points={points} text={text} locale={locale}/> : <div className="atr-state" role="status">{text.empty}</div>}
                        </div>
                    </div>
                </div>
                <div className="bottom"><div><div className="k">{portfolio.elements}</div><div className="t">{portfolio.title}</div></div><div className="dep"><div className="k">{portfolio.deposit}</div><div className="v">{deposit}</div></div><a className="btn" href="https://www.myfxbook.com/members/alg0_o/portfolio-trading-elements/12203984" target="_blank" rel="noopener noreferrer">{portfolio.myfxbook}</a></div>
            </div>
        </div></div>
    </section>;
}