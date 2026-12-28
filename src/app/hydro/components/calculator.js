import { water } from "./water";
export function mountCalculator(el, language, modes) {
  let destroyed = false,
    frame = 0;
  var B = {
      aero: {
        comp: true,
        m: [
          [10.1, 2.6],
          [21.5, 5.2],
          [34.0, 8.0],
        ],
      },
      terra: {
        comp: true,
        m: [
          [7.8, 11.9],
          [15.9, 23.4],
          [24.4, 37.3],
        ],
      },
      hydro: { comp: false, m: modes },
    },
    DEPS = [1000, 5000, 10000, 25000, 50000],
    MIN = 0.5,
    MAX = 5,
    still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // colour of the Hydro water: deep, body, light in the waves, tint of the reflection; mood = how much the gorge above gets darker
  var WATER = { cD: rgb("#06223A"), cM: rgb("#1C5E86"), cS: rgb("#66B9DC"), cR: rgb("#B9D9E8"), mood: 0.12 },
    A = water,
    LOCAL = {};
  function rgb(h) {
    return [1, 3, 5].map(function (i) {
      return parseInt(h.substr(i, 2), 16) / 255;
    });
  }
  // labels: the language comes from <html lang> (ru, uk, en); after a change call element.yc.lang()
  var TXT = {
    ru: {
      modes: ["Спокойный", "Сбалансированный", "Активный"],
      sum: "Начальная сумма",
      mode: "Режим",
      per: "% в год",
      res: "Результат по историческим данным",
      term: "Срок инвестиции",
      half: "полгода",
      years: ["год", "года", "лет"],
      part: "года",
      after: "через ",
      profit: " прибыли",
      ddh: "Просадка до % от начальной суммы",
      dd: "Просадка в этом режиме — %",
    },
    uk: {
      modes: ["Спокійний", "Збалансований", "Активний"],
      sum: "Початкова сума",
      mode: "Режим",
      per: "% на рік",
      res: "Результат за історичними даними",
      term: "Термін інвестування",
      half: "пів року",
      years: ["рік", "роки", "років"],
      part: "року",
      after: "через ",
      profit: " прибутку",
      ddh: "Просадка до % від початкової суми",
      dd: "Просадка в цьому режимі — %",
    },
    en: {
      modes: ["Conservative", "Balanced", "Active"],
      sum: "Initial amount",
      mode: "Mode",
      per: "% per year",
      res: "Result based on historical data",
      term: "Investment term",
      half: "6 months",
      years: ["year", "years", "years"],
      part: "years",
      after: "in ",
      profit: " profit",
      ddh: "Drawdown up to % of the initial amount",
      dd: "Drawdown in this mode: %",
    },
  };
  function L() {
    return TXT[language] || TXT.ru;
  }
  function sp(v) {
    return String(v).replace(/\B(?=(\d{3})+(?!\d))/g, L() === TXT.en ? "," : "\u00a0");
  }
  function rd(v) {
    return v >= 1000 ? Math.round(v / 10) * 10 : Math.round(v);
  }
  function word(n) {
    return L().years[n === 1 ? 0 : n < 5 ? 1 : 2];
  }
  function yrs(y) {
    return y === 0.5
      ? L().half
      : y % 1
        ? (L() === TXT.en ? String(y) : String(y).replace(".", ",")) + "\u00a0" + L().part
        : y + "\u00a0" + word(y);
  }
  function snap(v) {
    return Math.min(MAX, Math.max(MIN, Math.round(v * 2) / 2));
  }

  function init(el) {
    var bot = el.dataset.bot,
      b = B[bot],
      img = el.dataset.img || "",
      S = { dep: 10000, mode: 1, yrs: 3 },
      shown = 0,
      target = 0,
      raf = 0,
      terra = bot === "terra",
      aero = bot === "aero",
      vis = false,
      age = S.yrs,
      hand = null,
      last = "",
      gl = null,
      clock = 0,
      before = 0,
      stir = 0,
      fall = 4,
      leaf = 0,
      hydro = bot === "hydro",
      ratio = 0,
      slow = 16,
      seen = 0,
      tried = 0,
      sharp = 0,
      woke = false;
    var wave =
      '<svg viewBox="0 0 1200 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 10 Q75 -4 150 10 T300 10 T450 10 T600 10 T750 10 T900 10 T1050 10 T1200 10 V20 H0z"/></svg>';
    function src(n) {
      return LOCAL[n] || img + n;
    }
    var cors = "cors" in el.dataset ? ' crossorigin="anonymous"' : ""; // data-cors: pictures come from another domain that allows it
    el.classList.add("free");
    var im = function (c, n) {
        return '<img class="' + c + '" src="' + src(n) + '"' + cors + ' alt="" draggable="false">';
      },
      em = im("yc-em", bot + ".png"),
      air = function (n) {
        return im("yc-" + n, "aero_" + n + ".webp");
      },
      cv = '<canvas class="yc-gl"></canvas>';
    el.innerHTML =
      '<div class="yc-fx" aria-hidden="true">' +
      (hydro
        ? im("yc-bg", "hydro_bg.jpg") + '<div class="yc-w">' + wave + wave + "</div>" + cv + em
        : terra
          ? im("yc-ms", "terra_moss.webp") +
            '<i class="yc-hl"></i><canvas class="yc-tr"></canvas>' +
            im("yc-ms", "terra_moss_front.webp") +
            cv +
            em
          : air("sky") + air("sea") + air("sea") + cv + em + air("sea") + cv) +
      "</div>" +
      '<div class="yc-tk" aria-hidden="true">' +
      [1, 2, 3, 4, 5]
        .map(function (y) {
          return "<span>" + y + " " + word(y) + "</span>";
        })
        .join("") +
      "</div>" +
      '<div class="yc-ob" aria-hidden="true"><span><b></b><small></small></span></div>' +
      '<div class="yc-pn"><small data-l="sum"></small><div class="yc-dp" role="group" data-a="sum">' +
      DEPS.map(function (d) {
        return '<button type="button" data-d="' + d + '"></button>';
      }).join("") +
      '</div><small data-l="mode"></small><div class="yc-md" role="group" data-a="mode">' +
      b.m
        .map(function (n, i) {
          return '<button type="button" data-m="' + i + '"> <small></small></button>';
        })
        .join("") +
      '</div><div class="yc-rs"><small data-l="res"></small><b></b><em></em><small></small></div></div>' +
      '<label class="yc-tm"><span><span data-l="term"></span><b></b></span><input type="range" data-a="term" min="' +
      MIN +
      '" max="' +
      MAX +
      '" step="0.5"><span class="yc-en"><span></span><span></span></span></label>';
    var q = function (s) {
        return el.querySelector(s);
      },
      all = function (s) {
        return [].slice.call(el.querySelectorAll(s));
      },
      ob = q(".yc-ob"),
      pic = q(".yc-em"),
      tag = ob.lastChild,
      inp = q(".yc-tm input"),
      geo = {};
    function grow(t) {
      var r = b.m[S.mode][0] / 100;
      return b.comp ? S.dep * Math.pow(1 + r, t) : S.dep * (1 + r * t);
    }
    function paint(v) {
      v = rd(v);
      q(".yc-ob b").textContent = q(".yc-rs b").textContent = "$" + sp(v);
      q(".yc-rs em").textContent = "+$" + sp(Math.max(0, v - S.dep)) + L().profit;
    }
    function words() {
      // every fixed label in the current language
      var T = L();
      all("[data-l]").forEach(function (e) {
        e.textContent = T[e.dataset.l];
      });
      all("[data-a]").forEach(function (e) {
        e.setAttribute("aria-label", T[e.dataset.a]);
      });
      all(".yc-dp button").forEach(function (e) {
        e.textContent = "$" + sp(e.dataset.d);
      });
      all(".yc-md button").forEach(function (e, i) {
        e.firstChild.nodeValue = T.modes[i];
        e.lastChild.textContent = "+" + Math.round(b.m[i][0]) + T.per;
      });
      all(".yc-tk span").forEach(function (e, i) {
        e.textContent = i + 1 + " " + word(i + 1);
      });
      all(".yc-en span").forEach(function (e, i) {
        e.textContent = i ? yrs(5) : T.half;
      });
    }
    function run(v) {
      cancelAnimationFrame(raf);
      target = v;
      if (still || !shown || shown===target) {
        shown = v;
        return paint(v);
      }
      const from=shown;
      const start=performance.now();
      function step(now) {
        const progress=Math.max(0,Math.min(1,(now-start)/380));
        shown=from+(target-from)*(1-Math.pow(1-progress,3));
        paint(shown);
        raf=progress<1?requestAnimationFrame(step):0;
      }
      raf=requestAnimationFrame(step);
    }
    function label(x, y) {
      tag.style.left = x + "px";
      tag.style.top = y + "px";
      all(".yc-tk span").forEach(function (t, i) {
        t.classList.toggle("on", i + 1 <= age + 0.02);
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
        x = w * (nar ? 0.4 : 0.285),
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
      q(".yc-bg").style.objectPosition = bx + "px 100%";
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
    function show() {
      lake();
      if (
        gl &&
        !gl.every(function (g) {
          return g.ok;
        })
      )
        flat();
    }
    function flat() {
      gl = null;
      el.classList.remove("alive");
      last = "";
      show();
    }
    // one loop for all bots; it runs only while the block is on screen
    function loop(now) {
      if (!vis) {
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
      if (destroyed || gl || woke || !A) return;
      var C = all(".yc-gl"),
        I = {
          bg: q(".yc-bg"),
          ic: pic,
          sky: q(".yc-sky"),
          sea: q(".yc-sea"),
          ms: all(".yc-ms")[0],
          mf: all(".yc-ms")[1],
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
        return g &&
          l.every(function (n) {
            return g.tex(n, I[n], true);
          })
          ? g
          : null;
      });
      woke = true;
      if (G.every(Boolean)) {
        gl = G;
        geo.fresh = !!terra;
        el.classList.add("alive");
        show();
      }
    }
    function scene() {
      if (destroyed) return;
      var w = el.clientWidth,
        nar = w < 900,
        h = nar ? 430 : 640,
        k = S.yrs / MAX;
      el.classList.toggle("nar", nar);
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
        all(".yc-tk span").forEach(function (t, i) {
          t.style.bottom = (lf[0] + ((i + 1) / MAX) * lf[1]) * 100 + "%";
        });
      }
      if (still || !vis) age = hand === null ? S.yrs : hand;
      show();
    }
    function draw() {
      all(".yc-dp button").forEach(function (x) {
        x.setAttribute("aria-pressed", +x.dataset.d === S.dep);
      });
      all(".yc-md button").forEach(function (x) {
        x.setAttribute("aria-pressed", +x.dataset.m === S.mode);
      });
      var v = grow(S.yrs);
      inp.value = S.yrs;
      inp.style.setProperty("--p", ((S.yrs - MIN) / (MAX - MIN)) * 100 + "%");
      inp.setAttribute("aria-valuetext", yrs(S.yrs) + ", $" + sp(rd(v)));
      q(".yc-tm b").textContent = yrs(S.yrs);
      q(".yc-ob small").textContent = L().after + yrs(S.yrs);
      q(".yc-rs small:last-child").textContent = (hydro ? L().ddh : L().dd).replace(
        "%",
        Math.round(b.m[S.mode][1]) + "%",
      );
      run(v);
      scene();
    }
    function set(p) {
      for (var k in p) S[k] = p[k];
      draw();
    }
    el.addEventListener("click", function (e) {
      var t = e.target.closest("button");
      if (!t) return;
      if (t.dataset.d) set({ dep: +t.dataset.d });
      else if (t.dataset.m) set({ mode: +t.dataset.m });
    });
    inp.addEventListener("input", function () {
      set({ yrs: +inp.value });
    });
    var on = false;
    function move(e) {
      var r = el.getBoundingClientRect(),
        y = e.clientY - r.top,
        v = terra
          ? MIN + (((geo.by - y) / geo.th - 0.19) / 0.81) * (MAX - MIN)
          : ((1 - y / geo.h - geo.lf[0]) / geo.lf[1]) * MAX;
      hand = Math.min(MAX, Math.max(MIN, v));
      if (!vis || still) scene();
      if (snap(v) !== S.yrs) set({ yrs: snap(v) });
    }
    el.addEventListener("pointerdown", function (e) {
      if (e.target.closest(".yc-pn, .yc-tm")) return;
      on = true;
      el.setPointerCapture(e.pointerId);
      if (e.pointerType === "mouse") move(e);
    });
    el.addEventListener("pointermove", function (e) {
      if (on) move(e);
    });
    ["pointerup", "pointercancel"].forEach(function (t) {
      el.addEventListener(t, function () {
        on = false;
        if (hand !== null) {
          hand = null;
          if (!vis || still) scene();
        }
      });
    });
    words();
    draw();
    var again = function () {
      last = "";
      scene();
    };
    all(".yc-fx img").forEach(function (e) {
      e.addEventListener("load", function () {
        wake();
        again();
      });
    });
    wake();
    const watcher = new IntersectionObserver((entries) => {
      const visible = entries[entries.length - 1].isIntersecting;
      if (destroyed || vis === visible) return;
      vis = visible;
      cancelAnimationFrame(frame);
      if (vis) frame = requestAnimationFrame(loop);
      else before = 0;
    });
    if (!still) watcher.observe(el);
    const resize = new ResizeObserver(scene);
    resize.observe(el);
    document.fonts?.ready.then(scene);
    return {
      setLanguage(next) {
        language = next;
        words();
        draw();
        paint(grow(S.yrs));
      },
      destroy() {
        destroyed = true;
        vis = false;
        watcher.disconnect();
        resize.disconnect();
        cancelAnimationFrame(raf);
        cancelAnimationFrame(frame);
        el.querySelectorAll("canvas").forEach((canvas) => {
          if (gl)
            (canvas.getContext("webgl2") || canvas.getContext("webgl"))
              ?.getExtension("WEBGL_lose_context")
              ?.loseContext();
        });
        el.remove();
      },
    };
  }
  return init(el);
}
