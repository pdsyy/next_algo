// Adapted from the client's scenes. React owns the form, the calculation and the text.
// Only classes, coordinates, canvas pixels and pointer capture are updated here.
import { scenes as A } from "./alive";
import { createTree } from "./tree";

export function mountScene(el, initialYears, onTerm) {
  const MIN = 0.5,
    MAX = 5,
    S = { yrs: initialYears };
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const controller = new AbortController();
  const { signal } = controller;
  let still = reduce.matches,
    frame = 0,
    visible = false,
    pointer = null,
    disposed = false;
  const bot = el.dataset.bot,
    terra = bot === "terra",
    aero = bot === "aero",
    hydro = bot === "hydro";
  const TREE = terra ? createTree() : null;
  let vis = false,
    age = initialYears,
    hand = null,
    last = "",
    gl = null,
    clock = 0,
    before = 0,
    stir = 0,
    fall = 4,
    leaf = 0,
    ratio = 0,
    slow = 16,
    seen = 0,
    tried = 0,
    sharp = 0,
    woke = false;
  const q = (s) => el.querySelector(s),
    all = (s) => Array.from(el.querySelectorAll(s));
  const pic = q(".awyc-em"),
    tag = q(".awyc-ob span");
  let geo = {};
  // colour of the Hydro water: deep, body, light in the waves, tint of the reflection; mood = how much the gorge above gets darker
  var WATER = { cD: rgb("#06223A"), cM: rgb("#1C5E86"), cS: rgb("#66B9DC"), cR: rgb("#B9D9E8"), mood: 0.12 };
  function rgb(h) {
    return [1, 3, 5].map(function (i) {
      return parseInt(h.substr(i, 2), 16) / 255;
    });
  }
  // Terra: one and the same tree (tree.js) grows on the mossy hill; its height is the term
  function high(t) {
    return geo.th * (0.19 + (0.81 * (t - MIN)) / (MAX - MIN));
  }
  function tree() {
    var w = el.clientWidth,
      h = geo.h,
      nar = geo.nar,
      iw = nar ? h * 1.78 : Math.max(w, h * 1.74),
      ih = (iw * 2) / 3,
      r = Math.min(2, window.devicePixelRatio || 1),
      cv = q(".awyc-tr"),
      x = cv.getContext("2d");
    var ix = Math.min(0, Math.max(w - iw, w * (nar ? 0.525 : 0.34) - iw * 0.35)),
      iy = Math.min(0, Math.max(h - ih, h * (nar ? 0.9 : 0.765) - ih * 0.8));
    geo.tx = ix + iw * 0.35;
    geo.by = iy + ih * 0.8;
    geo.th = geo.by - h * (nar ? 0.1 : 0.075);
    geo.mr = [ix, iy, iw, ih];
    all(".awyc-ms").forEach(function (e) {
      e.style.width = iw + "px";
      e.style.left = ix + "px";
      e.style.top = iy + "px";
    });
    var H = high(age),
      key = [w, h, r, age.toFixed(3)].join();
    if (key !== last) {
      last = key;
      if (cv.width !== Math.round(w * r) || cv.height !== Math.round(h * r)) {
        cv.width = Math.round(w * r);
        cv.height = Math.round(h * r);
      }
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, cv.width, cv.height);
      var g = x.createRadialGradient(0, 0, 0, 0, 0, 1),
        sw = 30 + H * 0.34;
      g.addColorStop(0, "rgba(14,26,10,.55)");
      g.addColorStop(1, "rgba(14,26,10,0)");
      x.setTransform(sw * r, 0, 0, sw * 0.16 * r, geo.tx * r, (geo.by + 3) * r);
      x.fillStyle = g;
      x.fillRect(-1, -1, 2, 2);
      TREE.draw(x, geo.tx, geo.by + 6, H + 6, age, r);
      geo.es = nar ? 46 + 5.2 * age : 62 + 7.6 * age;
      geo.em = TREE.badge(x, geo.tx, geo.by + 6, H + 6, age, r, pic, geo.es);
      geo.fresh = true;
    }
    var y = geo.by - H,
      tw = tag.offsetWidth,
      tt = tag.offsetHeight,
      x0 = nar ? 66 : 100,
      R = nar ? w - tw - 12 : Math.min(w - 374 - tw - 10, geo.tx + geo.th * 0.56),
      hl = q(".awyc-hl");
    hl.style.left = x0 + "px";
    hl.style.top = y + "px";
    hl.style.width = R - x0 + "px";
    geo.hl = [x0, R, y, 0];
    geo.H = H;
    tag.style.left = R + "px";
    tag.style.top = Math.max(tt / 2 + 10, y) + "px";
    all(".awyc-tk span").forEach(function (t, i) {
      t.style.bottom = h - geo.by + high(i + 1) + "px";
      t.classList.toggle("awyc-on", i + 1 <= age + 0.02);
    });
  }
  // Aero: a sea of clouds rises and carries the emblem; the pictures drift slowly while the block is on screen
  function clouds() {
    var w = el.clientWidth,
      h = geo.h,
      nar = geo.nar,
      d = clock,
      k = age / MAX,
      y = h * (1 - geo.lf[0] - k * geo.lf[1]),
      W = Math.max(w * 1.3, h * 1.95),
      x = Math.min(w * (nar ? 0.42 : 0.34), w - (nar ? 10 : 374) - tag.offsetWidth - (nar ? 46 : 74)),
      m = nar ? 76 : 112,
      sw =
        -(Math.sin(12.535 - d * 0.62) * 0.0125 + Math.sin(28.617 + d * 0.47) * 0.0065) *
        0.62 *
        (1 + 1.1 * stir) *
        W,
      up = y - m * 0.15 + sw,
      sea = all(".awyc-sea"),
      P = [];
    function put(z, X, cx, Y, f) {
      P.push([X - z * (f ? 1 - cx : cx), Y - ((z * 2) / 3) * 0.379, z, f ? 1 : 0]);
    } // the cloud edge lies at 38 % of the picture height
    put(W * 0.98, x + Math.sin(d / 23) * w * 0.012, 0.52, y - 2 - 6 * k, true);
    put(W * 1.1, x - Math.sin(d / 19) * w * 0.01, 0.33, y + 22 + 12 * k);
    put(W * 1.5, x + Math.sin(d / 15) * w * 0.012, 0.645, y + m * (gl ? 0.2 : 0.13));
    if (gl) {
      gl[0].draw(w, h, ratio, { t: d, stir: stir, front: 0, A: P[0], B: P[1], wi: [x, y, 60] });
      gl[1].draw(w, h, ratio, {
        t: d,
        stir: stir,
        front: 1,
        A: P[2],
        B: P[2],
        wi: [x, y + m * 0.46, nar ? 30 : 48],
      });
    } else
      P.forEach(function (p, i) {
        sea[i].style.width = p[2] + "px";
        sea[i].style.transform =
          "translate3d(" + p[0].toFixed(1) + "px," + p[1].toFixed(1) + "px,0)" + (p[3] ? " scaleX(-1)" : "");
      });
    pic.style.width = m + "px";
    pic.style.transform =
      "translate3d(" +
      (x - m / 2) +
      "px," +
      (up - pic.offsetHeight / 2).toFixed(1) +
      "px,0) rotate(" +
      (Math.sin(d * 0.53) * 1.3 * (1 + stir)).toFixed(2) +
      "deg)";
    label(x + m / 2 + (nar ? 8 : 18), y - m * 0.16);
  }
  function label(x, y) {
    const limit = el.clientWidth - (geo.nar ? 10 : 374) - tag.offsetWidth;
    tag.style.left = Math.min(x, limit) + "px";
    tag.style.top = y + "px";
    all(".awyc-tk span").forEach(function (t, i) {
      t.classList.toggle("awyc-on", i + 1 <= age + 0.02);
    });
  }
  function power() {
    return (Math.min(MAX, Math.max(MIN, age)) - MIN) / (MAX - MIN);
  } // 0..1, how long the term is
  function heavy() {
    var v = Math.min(1, Math.max(0, (age - 2.9) / 1.5));
    return v * v * (3 - 2 * v);
  } // Terra: the crown gains weight after the third year
  // Hydro: the lake rises and carries the emblem; the longer the term, the faster and stronger the waterfall
  function lake() {
    var w = el.clientWidth,
      h = geo.h,
      nar = geo.nar,
      d = clock,
      y = h * (1 - geo.lf[0] - (age / MAX) * geo.lf[1]),
      m = nar ? 80 : 118,
      eh = m * 0.871,
      x = Math.min(w * (nar ? 0.4 : 0.285), w - (nar ? 10 : 374) - tag.offsetWidth - (nar ? 48 : 81)),
      wl = y + (nar ? 15 : 24),
      sw =
        (Math.sin(d * 1.05) * 0.6 + Math.sin(d * 0.67 + 1) * 0.5) *
        (nar ? 2.2 : 3.4) *
        (1 + 1.6 * stir) *
        (1 + 0.35 * power()),
      z = Math.max(w / 1536, h / 1024),
      W = WATER,
      bx = nar ? Math.min(0, Math.max(w - 1536 * z, x - 0.275 * 1536 * z)) : (w - 1536 * z) / 2,
      k = power(); // on a narrow block the picture moves so that the waterfall stands behind the emblem
    q(".awyc-bg").style.objectPosition = bx + "px 100%";
    el.style.setProperty("--lvl", h - y + "px");
    if (gl)
      gl[0].draw(w, h, ratio, {
        t: d,
        ft: fall,
        flow: k,
        stir: stir,
        L: y,
        mood: W.mood,
        cD: W.cD,
        cM: W.cM,
        cS: W.cS,
        cR: W.cR,
        em: [x, wl + sw * 0.5, m],
        bgr: [bx, h - 1024 * z, 1536 * z, 1024 * z],
      });
    pic.style.width = m + "px";
    pic.style.transform =
      "translate3d(" +
      (x - m / 2) +
      "px," +
      (wl + sw - eh * 0.86).toFixed(1) +
      "px,0) rotate(" +
      (Math.sin(d * 0.8) * 1.7 * (1 + 1.4 * stir)).toFixed(2) +
      "deg)";
    label(x + m / 2 + (nar ? 8 : 22), Math.max(tag.offsetHeight / 2 + 10, wl - eh * 0.56));
  }
  function hill() {
    // Terra on the graphics card: moss, tree and drops in the wind
    tree();
    if (!gl) return;
    if (geo.fresh) {
      geo.fresh = false;
      if (!gl[0].tex("tree", q(".awyc-tr"))) return flat();
    }
    var f = A.drop(clock),
      e = geo.em || [0, 0];
    gl[0].draw(el.clientWidth, geo.h, ratio, {
      t: clock,
      stir: stir,
      mr: geo.mr,
      tr: [geo.tx, geo.by, geo.H, heavy()],
      lt: leaf,
      hl: geo.hl,
      emb: [e[0], e[1], geo.es / 2, 0],
      dew: A.DEW,
      fd: f[0],
      fs: f[1],
    });
  }
  function show() {
    if (disposed || !geo.h || !el.clientWidth) return;
    terra ? hill() : aero ? clouds() : lake();
    if (
      gl &&
      !gl.every(function (g) {
        return g.ok;
      })
    )
      flat();
  }
  function flat() {
    gl?.forEach((g) => g.dispose());
    gl = null;
    el.classList.remove("awyc-alive");
    last = "";
    show();
  }
  // one loop for all bots; it runs only while the block is on screen
  function loop(now) {
    if (!vis || disposed) {
      before = 0;
      return;
    }
    var dt = before ? Math.min(0.05, (now - before) / 1000) : 0.016,
      to = hand === null ? S.yrs : hand,
      was = age;
    if (gl && before && now - before < 120) {
      slow += (now - before - slow) * 0.04;
      if (++seen > 90) {
        seen = 0;
        if (tried && slow > tried * 0.85) {
          ratio = sharp;
          tried = 0;
          sharp = -1;
        } else if (sharp >= 0 && slow > 27 && ratio > 0.7) {
          tried = slow;
          sharp = ratio;
          ratio = Math.max(0.7, ratio * 0.75);
        } else tried = 0;
      }
    }
    before = now; // a weak device gets a lighter picture; if that does not help (the browser itself holds the frames back), it gets sharp again
    age += (to - age) * (1 - Math.pow(0.84, dt * 60));
    if (Math.abs(to - age) < 0.002) age = to;
    stir = Math.min(1, stir * Math.exp(-dt / 1.1) + Math.abs(age - was) * 0.45);
    clock += dt * (1 + 0.7 * stir) * (hydro ? 1 + 0.3 * power() : 1);
    fall += dt * (0.85 + 1.85 * power()) * (1 + 0.5 * stir);
    leaf += dt * (1 + 0.7 * stir) * (1 - 0.58 * heavy());
    show();
    frame = requestAnimationFrame(loop);
  }
  function wake() {
    // the pictures are here: switch the living scene on
    if (disposed || !visible || still || !el.clientWidth || gl || woke) return;
    var C = all(".awyc-gl"),
      I = {
        bg: q(".awyc-bg"),
        ic: pic,
        sky: q(".awyc-sky"),
        sea: q(".awyc-sea"),
        ms: all(".awyc-ms")[0],
        mf: all(".awyc-ms")[1],
      },
      need = hydro ? [["bg", "ic"]] : aero ? [["sky", "sea"], ["sea"]] : [["ms", "mf"]];
    if (
      need.some(function (l) {
        return l.some(function (n) {
          return !I[n].complete || !I[n].naturalWidth;
        });
      })
    )
      return;
    var G = need.map(function (l, i) {
      var g = A.pane(C[i], hydro ? A.WATER : aero ? A.AIR : A.MOSS);
      if (!g) return null;
      if (
        l.every(function (n) {
          return g.tex(n, I[n], true);
        })
      )
        return g;
      g.dispose();
      return null;
    });
    woke = true;
    if (G.every(Boolean)) {
      gl = G;
      geo.fresh = !!terra;
      el.classList.add("awyc-alive");
      show();
    } else G.forEach((g) => g?.dispose());
  }
  function scene() {
    if (disposed || !el.clientWidth) return;
    var w = el.clientWidth,
      nar = w < 900,
      h = nar ? 430 : 640,
      k = S.yrs / MAX;
    el.classList.toggle("awyc-nar", nar);
    el.style.setProperty("--sh", h + "px");
    el.style.setProperty("--k", k);
    if (!ratio || geo.nar !== nar)
      ratio = Math.min(aero ? 1.25 : nar ? 2 : 1.75, window.devicePixelRatio || 1);
    if (terra) {
      geo.h = h;
      geo.nar = nar;
    } else {
      // [bottom, travel] of the scene height; on a wide block the start clears the slider
      var lf = hydro ? (nar ? [0.1, 0.66] : [0.228, 0.532]) : nar ? [0.2, 0.54] : [0.275, 0.515];
      geo = { lf: lf, h: h, nar: nar };
      all(".awyc-tk span").forEach(function (t, i) {
        t.style.bottom = (lf[0] + ((i + 1) / MAX) * lf[1]) * 100 + "%";
      });
    }
    if (still || !vis) age = hand === null ? S.yrs : hand;
    show();
  }

  function synchronize() {
    if (disposed) return;
    cancelAnimationFrame(frame);
    before = 0;
    vis = visible && !still && !document.hidden;
    el.classList.toggle("awyc-running", vis);
    if (vis) wake();
    scene();
    if (vis) frame = requestAnimationFrame(loop);
  }
  function move(e) {
    if (pointer !== e.pointerId || !geo.h) return;
    const rect = el.getBoundingClientRect();
    const y = ((e.clientY - rect.top) * el.offsetHeight) / rect.height;
    const raw = terra
      ? MIN + (((geo.by - y) / geo.th - 0.19) / 0.81) * (MAX - MIN)
      : ((1 - y / geo.h - geo.lf[0]) / geo.lf[1]) * MAX;
    hand = Math.max(MIN, Math.min(MAX, raw));
    const years = Math.round(hand * 2) / 2;
    if (years !== S.yrs) {
      S.yrs = years;
      onTerm(years);
    }
    if (!vis) scene();
  }
  function release(e) {
    if (e.pointerId !== pointer) return;
    pointer = null;
    hand = null;
    if (!vis) scene();
  }
  el.addEventListener(
    "pointerdown",
    (e) => {
      if (pointer !== null || e.button !== 0 || e.target.closest(".awyc-pn,.awyc-tm") || !geo.h) return;
      pointer = e.pointerId;
      el.setPointerCapture(pointer);
      if (e.pointerType === "mouse") move(e);
    },
    { signal },
  );
  el.addEventListener("pointermove", move, { signal });
  for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
    el.addEventListener(event, release, { signal });
  function refresh() {
    if (disposed) return;
    last = "";
    scene();
    wake();
  }
  for (const img of all(".awyc-fx img")) img.addEventListener("load", refresh, { signal });
  TREE?.load("/calculators/", refresh);
  const resize = new ResizeObserver(refresh);
  resize.observe(el);
  resize.observe(tag);
  const viewer = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    synchronize();
  });
  viewer.observe(el);
  document.addEventListener("visibilitychange", synchronize, { signal });
  reduce.addEventListener(
    "change",
    () => {
      still = reduce.matches;
      synchronize();
    },
    { signal },
  );
  scene();
  return {
    setYears(value) {
      S.yrs = value;
      scene();
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      controller.abort();
      viewer.disconnect();
      resize.disconnect();
      TREE?.dispose();
      gl?.forEach((g) => g.dispose());
      el.classList.remove("awyc-alive", "awyc-running");
    },
  };
}
