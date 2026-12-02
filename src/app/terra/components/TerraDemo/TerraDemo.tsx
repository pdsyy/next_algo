'use client';

import { memo, useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import styles from './TerraDemo.module.css';
import { rangeCandles, scaleCandles } from './terraDemoData';
import {useLanguage} from "@/context/LanguageProvider";

/* ------------------------------------------------------------------ *
 *  Типы переводов: t.terra.trade
 * ------------------------------------------------------------------ */
export interface TerraStageText {
  title: string;
  copy: string;
}

export interface TerraTrade {
  eyebrow: string;
  title: string;
  intro: string;
  rangeAria: string;
  stepsAria: string;
  chartTitle: string;
  badge: string;
  resistance: string;
  support: string;
  entry: string;
  exit: string;
  /** Плейсхолдеры {current} и {total} */
  stepCount: string;
  stages: { zones: TerraStageText; entry: TerraStageText; exit: TerraStageText };
  scale: {
    step: string;
    title: string;
    copy: string;
    chartTitle: string;
    levels: string;
    stopLoss: string;
    totalTp: string;
    rebound: string;
    noteBefore: string;
    noteStrong: string;
  };
}

export interface TerraDemoProps {
  /** Объект переводов текущего языка (нужен только t.terra.trade) */

  showHeader?: boolean;
}

type StageKey = 'zones' | 'entry' | 'exit';
type IconName = StageKey | 'additions';
type Mark = HTMLElement | SVGElement;

/* ------------------------------------------------------------------ *
 *  Геометрия графиков (координаты viewBox из исходного демо)
 * ------------------------------------------------------------------ */
const RANGE_BOX = { x: 49, y: 388, w: 1166, h: 290 };
const SCALE_BOX = { x: 475, y: 706, w: 707, h: 259 };

const ENTRY_INDEX = 80;
const EXIT_INDEX = rangeCandles.length - 1;
const RANGE_RIGHT = RANGE_BOX.x + RANGE_BOX.w;

const STAGE_KEYS: StageKey[] = ['zones', 'entry', 'exit'];
const STAGE_DURATIONS = [3800, 2800, 2900];

const SCALE_DURATION = 17600;
const SCALE_LOW_COUNT = 38;
const SCALE_LOW_Y = 937;
// [y уровня, момент появления (мс)]
const SCALE_LEVELS: [number, number][] = [
  [765.125, 850],
  [804.5, 3400],
  [843.875, 3750],
  [883.25, 4250],
  [922.625, 13950],
];
// [from, to, start, end] — движение общего TP
const SCALE_EXIT_MOVES: [number, number, number, number][] = [
  [731, 814, 10650, 12100],
  [814, 827, 12300, 13000],
  [827, 865.4, 13500, 14600],
];

const scalePos = (y: number) => ((y - SCALE_BOX.y) / SCALE_BOX.h) * 100 + '%';
const between = (value: number, start: number, end: number) => Math.max(0, Math.min(1, (value - start) / (end - start)));
const ease = (p: number) => p * p * (3 - 2 * p);
const cx = (...names: Array<string | false | null | undefined>) => names.filter(Boolean).join(' ');

/* Центр тела свечи считаем по данным пути — без getBBox, работает и на сервере. */
function pathCenter(d: string) {
  const tokens = d.match(/[a-zA-Z]|-?\d*\.?\d+/g) || [];
  const argc: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, Z: 0 };
  let x = 0;
  let y = 0;
  let cmd = '';
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const add = (px: number, py: number) => {
    minX = Math.min(minX, px);
    maxX = Math.max(maxX, px);
    minY = Math.min(minY, py);
    maxY = Math.max(maxY, py);
  };
  for (let i = 0; i < tokens.length;) {
    if (/[a-zA-Z]/.test(tokens[i])) cmd = tokens[i++];
    const up = cmd.toUpperCase();
    const rel = cmd !== up;
    const n = argc[up];
    if (!n) {
      if (i < tokens.length && !/[a-zA-Z]/.test(tokens[i])) i++;
      continue;
    }
    const a = tokens.slice(i, i + n).map(Number);
    i += n;
    if (up === 'H') x = rel ? x + a[0] : a[0];
    else if (up === 'V') y = rel ? y + a[0] : a[0];
    else if (up === 'C') {
      for (let k = 0; k < 6; k += 2) add(rel ? x + a[k] : a[k], rel ? y + a[k + 1] : a[k + 1]);
      x = rel ? x + a[4] : a[4];
      y = rel ? y + a[5] : a[5];
    } else {
      x = rel ? x + a[0] : a[0];
      y = rel ? y + a[1] : a[1];
    }
    add(x, y);
  }
  return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
}

const ENTRY = pathCenter(rangeCandles[ENTRY_INDEX][1]);
const EXIT = pathCenter(rangeCandles[EXIT_INDEX][1]);
const rangePct = (v: number, start: number, size: number) => ((v - start) / size) * 100 + '%';

/* ------------------------------------------------------------------ *
 *  Иконки этапов
 * ------------------------------------------------------------------ */
const ICON_PATHS: Record<IconName, string> = {
  zones: 'M3.9 3.89844H20.1C20.3387 3.89844 20.5676 3.99326 20.7364 4.16204C20.9052 4.33082 21 4.55974 21 4.79844V19.1984C21 19.4371 20.9052 19.6661 20.7364 19.8348C20.5676 20.0036 20.3387 20.0984 20.1 20.0984H3.9C3.66131 20.0984 3.43239 20.0036 3.2636 19.8348C3.09482 19.6661 3 19.4371 3 19.1984V4.79844C3 4.55974 3.09482 4.33082 3.2636 4.16204C3.43239 3.99326 3.66131 3.89844 3.9 3.89844V3.89844ZM4.8 5.69844V18.2984H19.2V5.69844H4.8ZM7.5 12.8984H9.3V16.4984H7.5V12.8984ZM11.1 7.49844H12.9V16.4984H11.1V7.49844ZM14.7 10.1984H16.5V16.4984H14.7V10.1984Z',
  entry: 'M6.69705 18.4838L5.51855 17.3055L15.048 7.77604H10.3931V6.10938H17.8931V13.6094H16.2265V8.95452L6.69705 18.4838Z',
  exit: 'M5.70039 3.89844V18.2984H20.1004V20.0984H3.90039V3.89844H5.70039ZM19.4641 6.86214L20.7367 8.13474L15.6004 13.271L12.9004 10.5719L9.03669 14.4347L7.76409 13.1621L12.9004 8.02584L15.6004 10.7249L19.4641 6.86214V6.86214Z',
  additions: 'M11.1002 11.0992V5.69922H12.9002V11.0992H18.3002V12.8992H12.9002V18.2992H11.1002V12.8992H5.7002V11.0992H11.1002Z',
};

function StageIcon({ name }: { name: IconName }) {
  return (
    <svg width="29" height="29" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d={ICON_PATHS[name]} fill="#045445" />
    </svg>
  );
}

const ChartGlyph = () => (
  <svg viewBox="0 0 24 24" width="17" height="17">
    <path d="M5 19V5m0 14h14M8 15l4-4 3 2 5-6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Candle = ({ wick, body, down }: { wick: string; body: string; down: boolean }) => {
  const tone = down ? '#6E7A74A6' : '#22332C';
  return (
    <g className={styles.candle}>
      <path d={wick} stroke={tone} fill="none" />
      <path d={body} fill={tone} stroke={tone} />
    </g>
  );
};

/* ------------------------------------------------------------------ *
 *  График 1 — сделка внутри диапазона
 * ------------------------------------------------------------------ */
const RangeChart = memo(function RangeChart({ tr }: { tr: TerraTrade }) {
  const vars = {
    '--entry-x': rangePct(ENTRY.x, RANGE_BOX.x, RANGE_BOX.w),
    '--entry-y': rangePct(ENTRY.y, RANGE_BOX.y, RANGE_BOX.h),
    '--exit-x': rangePct(EXIT.x, RANGE_BOX.x, RANGE_BOX.w),
    '--exit-y': rangePct(EXIT.y, RANGE_BOX.y, RANGE_BOX.h),
  } as CSSProperties;
  return (
    <div data-ref="rangeView" className={cx(styles.chartView, styles.rangeView)} style={vars}>
      <div className={cx(styles.chartBand, styles.upper)}><span>{tr.resistance}</span></div>
      <div className={cx(styles.chartBand, styles.lower)}><span>{tr.support}</span></div>
      <svg
        className={styles.chartSvg}
        viewBox={`${RANGE_BOX.x} ${RANGE_BOX.y} ${RANGE_BOX.w} ${RANGE_BOX.h}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect
          data-ref="outcome"
          className={styles.mark}
          rx="4"
          fill="#d4e6d7"
          fillOpacity=".48"
          x={ENTRY.x}
          y={EXIT.y}
          width={RANGE_RIGHT - ENTRY.x}
          height={ENTRY.y - EXIT.y}
        />
        <path data-ref="rangeEntry" className={cx(styles.mark, styles.entryLine)} d={`M${ENTRY.x} ${ENTRY.y}H${RANGE_RIGHT}`} />
        <path data-ref="rangeExit" className={cx(styles.mark, styles.exitLine)} d={`M${ENTRY.x} ${EXIT.y}H${RANGE_RIGHT}`} />
        <g data-ref="rangeCandles">
          {rangeCandles.map(([wick, body, down], i) => (
            <Candle key={i} wick={wick} body={body} down={down} />
          ))}
        </g>
      </svg>
      <span data-ref="rangeEntryPoint" className={cx(styles.mark, styles.point, styles.rangeEntryPoint)} aria-hidden="true" />
      <span data-ref="rangeExitPoint" className={cx(styles.mark, styles.point, styles.rangeExitPoint)} aria-hidden="true" />
      <span data-ref="rangeEntryLabel" className={cx(styles.mark, styles.chartChip, styles.rangeEntryLabel)}>{tr.entry}</span>
      <span data-ref="rangeExitLabel" className={cx(styles.mark, styles.chartChip, styles.rangeExitLabel)}>{tr.exit}</span>
    </div>
  );
});

/* ------------------------------------------------------------------ *
 *  График 2 — доборы
 * ------------------------------------------------------------------ */
const ScaleChart = memo(function ScaleChart({ tr }: { tr: TerraTrade }) {
  const clipId = 'terra-clip-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <div data-ref="scaleView" className={cx(styles.chartView, styles.scaleView)}>
      <svg
        className={styles.chartSvg}
        viewBox={`${SCALE_BOX.x} ${SCALE_BOX.y} ${SCALE_BOX.w} ${SCALE_BOX.h}`}
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId}>
            <rect data-ref="projectionReveal" x="1014" y="706" width="0" height="247" />
          </clipPath>
        </defs>
        <path
          data-ref="scaleProjection"
          className={cx(styles.mark, styles.levelLine, styles.scaleProjection)}
          clipPath={`url(#${clipId})`}
          d="M1014 937C1064 937 1096 901 1123 890S1153 870 1171 865.4"
        />
        <g data-ref="scaleCandles">
          {scaleCandles.map(([wick, body, down], i) => (
            <Candle key={i} wick={wick} body={body} down={down} />
          ))}
        </g>
        <path data-ref="scaleRebound" className={cx(styles.mark, styles.scaleRebound)} />
      </svg>

      <div data-ref="scaleConnector" className={styles.scaleConnector} aria-hidden="true" />

      {SCALE_LEVELS.map(([y], i) => (
        <div
          key={i}
          data-guide=""
          data-entry={i === 0 ? '' : undefined}
          className={cx(styles.mark, styles.scaleLevel)}
          style={{ '--level-y': scalePos(y) } as CSSProperties}
        >
          <span className={styles.point} />
          <span className={styles.scaleLevelNumber}>#{i + 1}</span>
        </div>
      ))}

      <div data-ref="scaleExit" className={cx(styles.mark, styles.scaleTarget)}>
        <span className={cx(styles.chartChip, styles.scaleExitLabel)}>{tr.scale.totalTp}</span>
      </div>
      <div className={styles.scaleStop}>
        <span className={cx(styles.chartChip, styles.scaleStopLabel)}>{tr.scale.stopLoss}</span>
      </div>
      <span data-ref="scaleReboundLabel" className={cx(styles.mark, styles.scaleReboundLabel)}>{tr.scale.rebound}</span>
    </div>
  );
});

export default function TerraDemo({ showHeader = true }: TerraDemoProps) {
  const { t } = useLanguage();
  const tr = t.terra.trade;
  const scaleTitleId = 'terra-scale-title-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');

  const rootRef = useRef<HTMLDivElement>(null);
  const explanationRef = useRef<HTMLElement>(null);
  const [stage, setStage] = useState<{ index: number; manual: boolean }>({ index: 0, manual: false });
  const previousStageRef = useRef(stage);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;

    const refs: Record<string, Mark> = {};
    root.querySelectorAll<Mark>('[data-ref]').forEach((node) => { refs[node.dataset.ref as string] = node; });
    const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-step]'));
    const guides = Array.from(root.querySelectorAll<HTMLElement>('[data-guide]'));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const players: Array<{ destroy: () => void }> = [];
    let observer: IntersectionObserver | null = null;

    const mark = (active: boolean, ...names: string[]) => {
      for (const name of names) refs[name].classList.toggle(styles.visible, active);
    };

    const candleReveal = (host: Mark) => {
      const nodes = Array.from(host.children);
      let shown = 0;
      return (count: number) => {
        const start = Math.min(shown, count);
        const end = Math.max(shown, count);
        for (let i = start; i < end; i++) nodes[i].classList.toggle(styles.visible, i < count);
        shown = count;
      };
    };
    const revealRange = candleReveal(refs.rangeCandles);
    const revealScale = candleReveal(refs.scaleCandles);

    /* --- график 1 --- */
    function renderRange(phase: number, progress: number) {
      const grow = Math.min(1, progress / 0.81);
      const entryStageEnd = ENTRY_INDEX + 2;
      const count = phase === 0
        ? 6 + Math.floor((ENTRY_INDEX - 6) * grow)
        : phase === 1
          ? ENTRY_INDEX + 1 + Math.floor(grow)
          : entryStageEnd + Math.floor((rangeCandles.length - entryStageEnd) * grow);
      revealRange(count);
      mark(phase >= 1, 'rangeEntry', 'rangeEntryPoint', 'rangeEntryLabel');
      mark(count > EXIT_INDEX, 'outcome', 'rangeExit', 'rangeExitPoint', 'rangeExitLabel');
      buttons[phase].style.setProperty('--progress', String(progress));
    }

    function selectRangeStage(index: number, manual: boolean) {
      setStage((prev) => (prev.index === index && prev.manual === manual ? prev : { index, manual }));
      buttons.forEach((button, i) => button.style.setProperty('--progress', i < index ? '1' : '0'));
    }

    /* --- график 2 --- */
    const scaleGuides = SCALE_LEVELS.map(([, startsAt], i) => ({ node: guides[i], startsAt }));

    function drawScaleLine(node: Mark, time: number, startsAt: number, endsAt: number) {
      const draw = ease(between(time, startsAt, endsAt));
      node.style.setProperty('--draw', String(draw));
      node.classList.toggle(styles.isDrawn, draw > 0.92);
    }

    function renderScale(_phase: number, progress: number) {
      const time = progress * SCALE_DURATION;
      const descending = Math.floor(SCALE_LOW_COUNT * between(time, 780, 9450));
      const recovering = Math.floor((scaleCandles.length - SCALE_LOW_COUNT) * between(time, 16250, 17400));
      revealScale(descending + recovering);

      scaleGuides.forEach(({ node, startsAt }) => {
        drawScaleLine(node, time, startsAt, startsAt + 550);
        node.classList.toggle(styles.visible, time >= startsAt);
      });

      let connectorEnd = SCALE_LEVELS[0][0];
      for (const [index, [y, startsAt]] of SCALE_LEVELS.entries()) {
        if (index === 0 || time < startsAt) continue;
        const previousY = SCALE_LEVELS[index - 1][0];
        connectorEnd = previousY + (y - previousY) * ease(between(time, startsAt, startsAt + 300));
      }
      (refs.scaleConnector as HTMLElement).style.top = scalePos(SCALE_LEVELS[0][0]);
      (refs.scaleConnector as HTMLElement).style.height = ((connectorEnd - SCALE_LEVELS[0][0]) / SCALE_BOX.h) * 100 + '%';

      let exitY = SCALE_EXIT_MOVES[0][0];
      for (const [from, to, start, end] of SCALE_EXIT_MOVES) {
        exitY += (to - from) * ease(between(time, start, end));
      }
      (refs.scaleExit as HTMLElement).style.setProperty('--level-y', scalePos(exitY));
      drawScaleLine(refs.scaleExit, time, 6900, 7750);
      mark(time >= 6900, 'scaleExit');

      refs.projectionReveal.setAttribute('width', String(160 * ease(between(time, 9220, 9900))));
      mark(time >= 9220 && time < 16450, 'scaleProjection');

      const bracketTop = SCALE_LOW_Y - (SCALE_LOW_Y - 797) * ease(between(time, 14550, 15100))
        + (exitY - 797) * ease(between(time, 15300, 15900));
      refs.scaleRebound.setAttribute('d', 'M1050 ' + bracketTop + 'h9V' + SCALE_LOW_Y + 'h-9');
      refs.scaleReboundLabel.style.setProperty('--rebound-y', scalePos((bracketTop + SCALE_LOW_Y) / 2));
      mark(time >= 14550 && time < 16450, 'scaleRebound');
      mark(time >= 15550 && time < 16450, 'scaleReboundLabel');
      mark(time >= 13850, 'scaleNote');
    }

    /* --- проигрыватель --- */
    function createPlayer(
      durations: number[],
      render: (phase: number, progress: number) => void,
      selectStage: (index: number, manual: boolean) => void = () => {},
    ) {
      const finalPhase = durations.length - 1;
      let phase = 0;
      let elapsed = 0;
      let lastTime: number | null = null;
      let frame: number | null = null;
      let running = false;
      let finished = false;
      let interrupted = false;

      function show(index: number, progress: number, manual = false) {
        phase = index;
        selectStage(index, manual);
        render(index, progress);
      }

      function tick(time: number) {
        frame = null;
        if (!running) return;
        if (lastTime !== null) elapsed += Math.max(0, time - lastTime);
        lastTime = time;
        const progress = Math.min(1, elapsed / durations[phase]);
        render(phase, progress);
        if (progress === 1) {
          if (phase === finalPhase) {
            running = false;
            finished = true;
            return;
          }
          elapsed = 0;
          show(phase + 1, 0);
        }
        frame = requestAnimationFrame(tick);
      }

      function pause() {
        if (running && lastTime !== null) elapsed += Math.max(0, performance.now() - lastTime);
        running = false;
        lastTime = null;
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
      }

      function select(index: number, manual = false) {
        interrupted = true;
        pause();
        show(index, 1, manual);
      }

      const onReducedChange = (event: MediaQueryListEvent) => { if (event.matches) select(finalPhase); };
      reduced.addEventListener('change', onReducedChange);
      if (reduced.matches) select(finalPhase);
      else show(0, 0);

      return {
        start() {
          if (running || interrupted || finished || reduced.matches) return;
          running = true;
          lastTime = performance.now();
          frame = requestAnimationFrame(tick);
        },
        pause,
        select,
        destroy() {
          pause();
          reduced.removeEventListener('change', onReducedChange);
        },
      };
    }

    const rangePlayer = createPlayer(STAGE_DURATIONS, renderRange, selectRangeStage);
    const scalePlayer = createPlayer([SCALE_DURATION], renderScale);
    players.push(rangePlayer, scalePlayer);

    const clickHandlers = buttons.map((button, i) => {
      const handler = () => rangePlayer.select(i, true);
      button.addEventListener('click', handler);
      return handler;
    });

    // Observe the plots separately: the whole section can be taller than a mobile screen.
    const observed = [
      { node: refs.rangeView, player: rangePlayer, visible: false },
      { node: refs.scaleView, player: scalePlayer, visible: false },
    ];
    const syncPlayback = () => {
      for (const item of observed) {
        if (item.visible && !document.hidden) item.player.start();
        else item.player.pause();
      }
    };
    const checkVisibility = () => {
      for (const item of observed) {
        const rect = item.node.getBoundingClientRect();
        const width = Math.max(0, Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0));
        const height = Math.max(0, Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0));
        item.visible = rect.width > 0 && rect.height > 0 && width * height / (rect.width * rect.height) >= 0.5;
      }
      syncPlayback();
    };

    if (typeof window.IntersectionObserver === 'function') {
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          const item = observed.find(({ node }) => node === entry.target);
          if (item) item.visible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
        }
        syncPlayback();
      }, { threshold: 0.5 });
      observed.forEach(({ node }) => observer!.observe(node));
    } else {
      // Older browsers still wait for visibility rather than starting off screen.
      window.addEventListener('scroll', checkVisibility, { passive: true, capture: true });
      window.addEventListener('resize', checkVisibility);
      checkVisibility();
    }
    document.addEventListener('visibilitychange', syncPlayback);

    return () => {
      players.forEach((player) => player.destroy());
      if (observer) observer.disconnect();
      window.removeEventListener('scroll', checkVisibility, true);
      window.removeEventListener('resize', checkVisibility);
      document.removeEventListener('visibilitychange', syncPlayback);
      buttons.forEach((button, i) => button.removeEventListener('click', clickHandlers[i]));
      root.querySelectorAll('.' + styles.visible).forEach((node) => node.classList.remove(styles.visible));
    };
  }, []);

  /* Короткое «проявление» карточки при смене этапа */
  useEffect(() => {
    if (previousStageRef.current === stage) return undefined;
    previousStageRef.current = stage;
    const node = explanationRef.current;
    if (!node || !node.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const animation = node.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' });
    return () => animation.cancel();
  }, [stage]);

  const current = STAGE_KEYS[stage.index];
  const stageText = tr.stages[current];
  const stepCount = tr.stepCount
    .replace('{current}', String(stage.index + 1))
    .replace('{total}', String(STAGE_KEYS.length));

  return (
    <div className={styles.root} ref={rootRef}>
      {showHeader && (
        <header className={styles.hero}>
          <p className={styles.eyebrow}>
            {tr.eyebrow}
          </p>
          <h2 className={styles.title}>{tr.title}</h2>
          <p className={styles.intro}>{tr.intro}</p>
        </header>
      )}

      {/* --- Сделка внутри диапазона --- */}
      <section className={styles.demo} aria-label={tr.rangeAria}>
        <nav className={styles.steps} aria-label={tr.stepsAria}>
          {STAGE_KEYS.map((key, i) => (
            <button
              key={key}
              type="button"
              data-step=""
              className={styles.step}
              aria-current={stage.index === i ? 'step' : undefined}
            >
              <span className={styles.stepN}>{String(i + 1).padStart(2, '0')}</span>
              <span>{tr.stages[key].title}</span>
              <span className={styles.rail} />
            </button>
          ))}
        </nav>
        <div className={styles.scene}>
          <div className={styles.terminal}>
            <div className={styles.terminalHead}>
              <span className={styles.chartTitle}>
                <span className={styles.chartIcon} aria-hidden="true"><ChartGlyph /></span>
                <span>{tr.chartTitle}</span>
              </span>
              <span className={styles.badge}>{tr.badge}</span>
            </div>
            <div className={cx(styles.plotArea, styles.marketPlot)}>
              <RangeChart tr={tr} />
            </div>
            <div className={styles.terminalFoot}>
              <div className={styles.legend}>
                <span><i className={styles.sand} /> {tr.resistance}</span>
                <span><i /> {tr.support}</span>
              </div>
            </div>
          </div>

          <aside
            className={styles.explanation}
            ref={explanationRef}
            aria-live={stage.manual ? 'polite' : 'off'}
            aria-atomic="true"
          >
            <div className={styles.stepCount}>{stepCount}</div>
            <div className={styles.stageGlyph} aria-hidden="true"><StageIcon name={current} /></div>
            <h3 className={styles.stageTitle}>{stageText.title}</h3>
            <p>{stageText.copy}</p>
          </aside>
        </div>
      </section>

      {/* --- Доборы --- */}
      <section className={cx(styles.demo, styles.demoScale)} aria-labelledby={scaleTitleId}>
        <div className={styles.scene}>
          <div className={styles.terminal}>
            <div className={styles.terminalHead}>
              <span className={styles.chartTitle}>
                <span className={styles.chartIcon} aria-hidden="true"><ChartGlyph /></span>
                <span>{tr.scale.chartTitle}</span>
              </span>
              <span className={styles.badge}>{tr.badge}</span>
            </div>
            <div className={cx(styles.plotArea, styles.marketPlot)}>
              <ScaleChart tr={tr} />
            </div>
            <div className={cx(styles.terminalFoot, styles.scaleFoot)}>
              <div className={styles.legend}>
                <span><i aria-hidden="true" /> {tr.scale.levels}</span>
                <span><i className={styles.stopSwatch} aria-hidden="true" /> {tr.scale.stopLoss}</span>
              </div>
              <span data-ref="scaleNote" className={cx(styles.mark, styles.scaleNote)}>
                {tr.scale.noteBefore}<strong>{tr.scale.noteStrong}</strong>
              </span>
            </div>
          </div>
          <aside className={styles.explanation}>
            <div className={styles.stepCount}>{tr.scale.step}</div>
            <div className={styles.stageGlyph} aria-hidden="true"><StageIcon name="additions" /></div>
            <h3 className={styles.stageTitle} id={scaleTitleId}>{tr.scale.title}</h3>
            <p>{tr.scale.copy}</p>
          </aside>
        </div>
      </section>
    </div>
  );
}
