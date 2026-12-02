export interface AeroStep {
  /** Текст шага. `код` в обратных кавычках → <code>, \n → <br> */
  t: string;
  /** Мелкая подпись под шагом */
  s?: string;
}

export interface AeroSection {
  kicker: string;
  title: string;
  sub: string;
  steps: AeroStep[];
}

export interface AeroVideo {
  /** YouTube id */
  yt: string;
  poster: string;
  dur: string;
}

export interface AeroParam {
  id: string;
  name: string;
  def?: string;
  desc: string;
  hint?: string;
  calc?: string;
}

export interface AeroParamGroup {
  id: string;
  letter: string;
  title: string;
  items: AeroParam[];
}

export interface AeroSetupT {
  common: { inShort: string; play: string; defaultLabel: string };
  hero: {
    kicker: string;
    title: string;
    lead: string;
    roadmap: { title: string; desc: string }[];
  };
  videos: { vps: AeroVideo; terminal: AeroVideo; aero: AeroVideo };
  vps: AeroSection;
  terminal: AeroSection & { dlDesc: string; dlBtn: string; chipBroker: string };
  bot: AeroSection & {
    chipHedging: string;
    licLabel: string;
    copy: string;
    linkParams: string;
    linkRisk: string;
  };
  params: {
    kicker: string;
    title: string;
    sub: string;
    groups: AeroParamGroup[];
    faq: { id: string; letter: string; title: string; items: { q: string; a: string }[] };
    riskWarn: { label: string; text: string };
  };
  risk: {
    kicker: string;
    title: string;
    sub: string;
    next: string;
    /** строки калькулятора; плейсхолдеры {min} {r} {rec} {eff} {max} */
    calc: Record<string, string>;
  };
  tips: {
    kicker: string;
    title: string;
    sub: string;
    items: { title: string; text: string; path?: string }[];
  };
}
