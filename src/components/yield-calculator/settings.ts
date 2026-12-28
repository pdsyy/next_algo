// Per mode: [annual return %, drawdown %]. The middle mode is selected initially.
export const bots = {
  aero: {
    comp: true,
    m: [
      [20, 5],
      [40, 10],
      [60, 15],
    ],
  },
  terra: {
    comp: true,
    m: [
      [10, 9],
      [20, 17],
      [30, 26],
    ],
  },
  hydro: {
    comp: false,
    m: [
      [27, 13],
      [55, 25],
      [82, 38],
    ],
  },
} as const;
export type Bot = keyof typeof bots;
export const deposits = [1000, 5000, 10000, 25000, 50000];
export const titles = {
  ru: "Рассчитайте доходность",
  uk: "Розрахуйте дохідність",
  en: "Calculate the return on",
};
export const labels = {
  ru: {
    modes: ["Спокойный", "Сбалансированный", "Активный"],
    sum: "Начальная сумма",
    mode: "Режим",
    per: "% в год",
    res: "Расчёт по средней доходности",
    term: "Срок инвестиции",
    half: "полгода",
    years: ["год", "года", "лет"],
    part: "года",
    after: "через ",
    profit: " прибыли",
    dd: "Просадка в этом режиме до %",
  },
  uk: {
    modes: ["Спокійний", "Збалансований", "Активний"],
    sum: "Початкова сума",
    mode: "Режим",
    per: "% на рік",
    res: "Розрахунок за середньою дохідністю",
    term: "Термін інвестування",
    half: "пів року",
    years: ["рік", "роки", "років"],
    part: "року",
    after: "через ",
    profit: " прибутку",
    dd: "Просадка в цьому режимі до %",
  },
  en: {
    modes: ["Conservative", "Balanced", "Active"],
    sum: "Initial amount",
    mode: "Mode",
    per: "% per year",
    res: "Estimate based on average returns",
    term: "Investment term",
    half: "6 months",
    years: ["year", "years", "years"],
    part: "years",
    after: "in ",
    profit: " profit",
    dd: "Drawdown in this mode up to %",
  },
} as const;
export type Locale = keyof typeof labels;
export type Mode = 0 | 1 | 2;
export function resolveLanguage(value: string): Locale {
  const code = value.toLowerCase().split(/[-_]/)[0];
  return code === "uk" || code === "ua" ? "uk" : code === "ru" ? "ru" : "en";
}
export function estimate(bot: Bot, mode: Mode, deposit: number, years: number) {
  const plan = bots[bot];
  const [percent, drawdown] = plan.m[mode];
  const rate = percent / 100;
  const value = deposit * (plan.comp ? Math.pow(1 + rate, years) : 1 + rate * years);
  // Same rounding as the client demo.
  const total = value >= 1000 ? Math.round(value / 10) * 10 : Math.round(value);
  return { total, profit: total - deposit, drawdown };
}
export function money(value: number, locale: Locale) {
  return "$" + String(value).replace(/\B(?=(\d{3})+(?!\d))/g, locale === "en" ? "," : "\u00a0");
}
export function period(n: number, locale: Locale) {
  const t = labels[locale];
  if (n === 0.5) return t.half;
  if (n % 1) return (locale === "en" ? String(n) : String(n).replace(".", ",")) + "\u00a0" + t.part;
  return n + "\u00a0" + t.years[n === 1 ? 0 : n < 5 ? 1 : 2];
}
