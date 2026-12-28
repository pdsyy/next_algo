// Логика калькулятора Aero — перенесена 1:1 из исходной страницы (цифры и формулы не менялись).

export type Goal = 'risk' | 'dd' | 'year';
export type Profit = 'keep' | 'out';

// [risk %, return/yr (compound), max drawdown, return/yr (simple)]
export const TABLE: number[][] = [[0, 0, 0, 0], [1.0, 10.1, 2.6, 9.7], [2.0, 21.5, 5.2, 19.6], [3.0, 34.0, 8.0, 29.5], [4.0, 47.7, 10.7, 39.4], [5.0, 62.7, 13.3, 49.3], [6.0, 79.1, 16.0, 59.2], [7.0, 97.2, 18.6, 69.1], [8.0, 116.3, 21.4, 78.7], [9.0, 138.0, 23.5, 88.7], [10.0, 161.8, 26.5, 98.8]];
const STOPS: number[] = [42.18, 43.39, 49.97, 52.3, 60.01, 67.37, 67.8, 68.66, 68.92, 71.28, 71.95, 75.03, 75.13, 75.7, 78.69, 80.37, 80.96, 80.96, 86.61, 87.24, 90.5, 90.74, 91.0, 91.55, 91.8, 92.12, 92.31, 92.41, 92.48, 94.02, 95.94, 97.34, 97.52, 98.38, 100.92, 101.42, 102.47, 103.34, 104.47, 104.75, 105.3, 107.75, 107.91, 108.21, 109.13, 109.43, 110.05, 110.42, 110.87, 110.93, 111.72, 111.72, 112.08, 113.1, 113.58, 114.0, 115.37, 116.41, 116.9, 117.67, 118.01, 118.15, 119.3, 120.78, 121.61, 121.92, 122.21, 123.46, 124.21, 124.66, 124.73, 125.33, 125.81, 126.11, 126.44, 127.13, 127.25, 127.46, 128.38, 128.42, 129.16, 129.22, 129.66, 130.22, 130.72, 130.93, 131.14, 131.14, 131.18, 131.9, 131.93, 132.68, 133.19, 133.36, 133.86, 134.29, 134.33, 134.53, 135.8, 136.24, 136.3, 136.36, 137.45, 139.12, 139.22, 139.38, 139.42, 139.9, 140.8, 140.91, 141.49, 142.89, 143.97, 144.26, 144.56, 145.02, 145.52, 146.39, 146.84, 152.01, 152.24, 153.91, 155.19, 155.42, 157.91, 166.68, 167.52, 172.35, 176.03, 185.98, 196.23, 205.53, 208.42, 218.86, 219.21, 223.7, 257.03, 266.65, 370.15];

export const MIN_R = 0.5;
export const MAX_R = TABLE[TABLE.length - 1][0];
export const DEP_CHIPS = [1000, 2500, 5000, 10000, 25000, 50000];
export const INITIAL_VALS: Record<Goal, number> = {risk: 2, dd: 5.0, year: 21.5};

const YB: Record<Profit, { col: number; min: number; max: number }> = {
    keep: {col: 1, min: 5.5, max: 161.5},
    out: {col: 3, min: 5.0, max: 98.5},
};

export interface GoalCfg {
    col?: number;
    min: number;
    max: number;
    step: number
}

export function goalCfg(goal: Goal, prof: Profit): GoalCfg {
    if (goal === 'risk') return {min: MIN_R, max: MAX_R, step: 0.1};
    if (goal === 'dd') return {col: 2, min: 1.5, max: 26.5, step: 0.5};
    const y = YB[prof];
    return {col: y.col, min: y.min, max: y.max, step: 0.5};
}

export function clampYear(v: number, prof: Profit) {
    return Math.max(YB[prof].min, Math.min(YB[prof].max, v));
}

function at(r: number, k: number) {
    r = Math.max(0, Math.min(MAX_R, r));
    for (let i = 1; i < TABLE.length; i++) {
        if (r <= TABLE[i][0]) {
            const a = TABLE[i - 1], b = TABLE[i];
            return a[k] + (b[k] - a[k]) * (r - a[0]) / (b[0] - a[0]);
        }
    }
    return TABLE[TABLE.length - 1][k];
}

const r1 = (x: number) => Math.round(x * 10) / 10;
const MED = STOPS[STOPS.length >> 1];
const lotFor = (dep: number, risk: number, s: number) =>
    Math.floor(dep * risk / 100 / (s * 100) * 100 + 1e-9) / 100;

function sizing(dep: number, set: number) {
    let sum = 0, up = 0;
    for (let i = 0; i < STOPS.length; i++) {
        const raw = lotFor(dep, set, STOPS[i]);
        const lot = Math.max(0.01, raw);
        sum += lot * STOPS[i] * 100 / dep * 100;
        if (raw < 0.01) up++;
    }
    return {eff: sum / STOPS.length, up: up / STOPS.length};
}

function recDep(set: number) {
    for (let d = Math.ceil(MED * 100 / set / 500) * 500; d < 5000000; d += 500) {
        const z = sizing(d, set);
        if (z.up <= 0.1 && z.eff >= 0.9 * set) return d;
    }
    return Infinity;
}

function pick(dep: number, goal: Goal, v: number, col: number) {
    let best: number | null = null;
    for (let k = Math.round(MIN_R * 10); k <= Math.round(MAX_R * 10); k++) {
        const s = k / 10;
        const y = at(dep > 0 ? sizing(dep, s).eff : s, col);
        if (goal === 'year') {
            if (y >= v - 0.05) return {set: s, ok: true};
        } else if (y <= v + 0.05) best = s;
    }
    return goal === 'year'
        ? {set: MAX_R, ok: false}
        : best === null ? {set: MIN_R, ok: false} : {set: best, ok: true};
}

export interface CalcResult {
    set: number;
    lot: number;
    eff: number;
    up: number;
    low: boolean;
    small: boolean;
    beyond: boolean;
    overMax: boolean;
    underMin: boolean;
    year: number;
    dd: number;
    min: number;
    rec: number;
}

export function compute(dep: number, goal: Goal, val: number, prof: Profit): CalcResult {
    const yc = YB[prof === 'out' ? 'out' : 'keep'].col;
    let want: number;
    let p: { set: number; ok: boolean } | null = null;
    if (goal === 'risk') want = val;
    else {
        p = pick(dep, goal, val, goal === 'year' ? yc : goalCfg(goal, prof).col!);
        want = p.set;
    }
    const set = r1(Math.max(MIN_R, Math.min(MAX_R, want)));
    const z = dep > 0 ? sizing(dep, set) : {eff: set, up: 0};
    const eff = z.eff;
    return {
        set,
        lot: dep > 0 ? Math.max(0.01, lotFor(dep, set, MED)) : 0,
        eff,
        up: z.up,
        low: dep > 0 && z.up >= 0.5,
        small: dep > 0 && (z.up > 0.1 || Math.abs(eff - set) > 0.1 * set),
        beyond: eff > MAX_R + 0.05,
        overMax: p ? (goal === 'year' && !p.ok) : want > MAX_R + 1e-9,
        underMin: p ? (goal === 'dd' && !p.ok) : want < MIN_R - 1e-9,
        year: at(eff, yc),
        dd: at(eff, 2),
        min: Math.ceil(MED * 100 / set / 100) * 100,
        rec: recDep(set),
    };
}

export const num = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
export const usd = (n: number) => '$' + num(n);
export const pct = (n: number) => (Math.round(n * 10) / 10).toFixed(1) + '%';
export const rp = (n: number) => String(r1(n)).replace(/\.0$/, '') + '%';
export const parseDep = (s: string) => {
    const v = parseFloat(s.replace(/[^\d.]/g, ''));
    return isFinite(v) ? Math.min(v, 100000000) : 0;
};
/** подстановка {плейсхолдеров} */
export const fmt = (s: string, p?: Record<string, string>) => {
    if (!p) return s;
    for (const q in p) s = s.split('{' + q + '}').join(p[q]);
    return s;
};
