var C = { ink: "#232323", teal: "#5E9DA3", deep: "#2E5F65", aqua: "#B2D7D9", muted: "#727272" };
function f(v) {
  return (+v).toFixed(1);
}
function rng(s) {
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function txt(x, y, s, o) {
  return (
    '<text x="' +
    f(x) +
    '" y="' +
    f(y) +
    '" font-size="' +
    (o.s || 14) +
    '" font-weight="' +
    (o.w || 500) +
    '" fill="' +
    (o.c || C.muted) +
    '" text-anchor="' +
    (o.a || "start") +
    '">' +
    s +
    "</text>"
  );
}
export function trade(t, small) {
  var W = small ? 420 : 1344,
    h = small ? 410 : 480,
    N = small ? 34 : 64,
    top = small ? 70 : 60,
    ph = h - top - 40,
    k = N / 64,
    r = rng(17);
  var piv = [
    [0, 0.1],
    [7, 0.3],
    [12, 0.22],
    [18, 0.44],
    [25, 0.12],
    [31, 0.445],
    [36, 0.26],
    [41, 0.43],
    [44, 0.56],
    [49, 0.5],
    [54, 0.74],
    [58, 0.69],
    [64, 0.95],
  ].map(function (p) {
    return [p[0] * k, p[1]];
  });
  var at = function (i) {
    var j = 0;
    while (j < piv.length - 2 && piv[j + 1][0] < i) j++;
    var a = piv[j],
      b = piv[j + 1],
      t = Math.min(1, Math.max(0, (i - a[0]) / (b[0] - a[0])));
    return a[1] + (b[1] - a[1]) * t;
  };
  var Y = function (p) {
      return top + ph * (1 - p);
    },
    cw = W / N,
    X = function (i) {
      return i * k * cw;
    },
    LV = 0.47,
    prev = at(0),
    s = "",
    i;
  s +=
    '<defs><linearGradient id="up" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A9D6D9"/><stop offset="1" stop-color="#5E9DA3"/></linearGradient><linearGradient id="dn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6FCFC"/><stop offset="1" stop-color="#D3EBEC"/></linearGradient><radialGradient id="gl"><stop offset="0" stop-color="#5E9DA3" stop-opacity=".55"/><stop offset="1" stop-color="#5E9DA3" stop-opacity="0"/></radialGradient></defs><g class="kk">';
  for (i = 0; i < N; i++) {
    var c = at(i + 1) + (r() - 0.5) * 0.15,
      o = prev,
      x = i * cw + cw / 2,
      bw = Math.min(13, cw * 0.56);
    if (i < 41 * k) c = Math.min(c, LV - 0.012); // before the breakout the price stays under the level
    var hi = Math.max(o, c) + 0.012 + r() * 0.035,
      lo = Math.min(o, c) - 0.012 - r() * 0.035,
      up = c >= o;
    if (i < 41 * k) hi = Math.min(hi, LV);
    prev = c;
    s +=
      '<g style="--i:' +
      f(i / N) +
      '"><line x1="' +
      f(x) +
      '" x2="' +
      f(x) +
      '" y1="' +
      f(Y(hi)) +
      '" y2="' +
      f(Y(lo)) +
      '" stroke="#7FB6BB" stroke-width="1.5"/><rect x="' +
      f(x - bw / 2) +
      '" y="' +
      f(Y(Math.max(o, c))) +
      '" width="' +
      f(bw) +
      '" height="' +
      f(Math.max(7, Math.abs(Y(o) - Y(c)))) +
      '" rx="1.5" fill="url(#' +
      (up ? "up" : "dn") +
      ')"' +
      (up ? "" : ' stroke="#A9D2D5" stroke-width="1"') +
      "/></g>";
  }
  var EX = 42,
    x0 = X(EX),
    yE = Y(LV),
    xr = X(63.5),
    TS = [
      [EX, 0.27],
      [48, 0.39],
      [55, 0.62],
    ],
    stops =
      "M" +
      f(X(TS[0][0])) +
      " " +
      f(Y(TS[0][1])) +
      " H" +
      f(X(TS[1][0])) +
      " V" +
      f(Y(TS[1][1])) +
      " H" +
      f(X(TS[2][0])) +
      " V" +
      f(Y(TS[2][1])) +
      " H" +
      f(xr);
  s +=
    '</g><path class="lv" d="M' +
    f(X(17)) +
    " " +
    f(yE) +
    " H" +
    f(x0) +
    '" stroke="' +
    C.aqua +
    '" stroke-width="3" stroke-dasharray="9 7" fill="none"/>';
  // the locked profit: from the entry price up to the stop that has moved above it
  s +=
    '<g class="zn"><rect x="' +
    f(X(55)) +
    '" y="' +
    f(Y(0.62)) +
    '" width="' +
    f(xr - X(55)) +
    '" height="' +
    f(yE - Y(0.62)) +
    '" fill="' +
    C.teal +
    '" opacity=".16"/>' +
    (small
      ? ""
      : txt((X(55) + xr) / 2, (Y(0.62) + yE) / 2 + 5, t.chart.locked, {
          s: 14,
          w: 600,
          c: C.deep,
          a: "middle",
        })) +
    "</g>";
  s +=
    '<path class="ts" d="' +
    stops +
    '" stroke="' +
    C.deep +
    '" stroke-width="2.5" stroke-dasharray="7 6" fill="none" stroke-linejoin="round"/>';
  s +=
    '<path class="el" pathLength="1" d="M' +
    f(x0) +
    " " +
    f(yE) +
    " H" +
    f(xr) +
    '" stroke="' +
    C.deep +
    '" stroke-width="2.5" fill="none"/>';
  if (!small)
    s +=
      '<g class="lv">' +
      tag(X(36.4), yE - 17, t.chart.pending, "#E6F2F3", C.deep) +
      '</g><g class="ts">' +
      txt(x0 + 4, Y(0.27) + 22, t.chart.stop, { s: 15, c: C.ink }) +
      '</g><g class="zn">' +
      txt(xr, yE + 22, t.chart.price, { s: 15, c: C.ink, a: "end" }) +
      "</g>";
  function tag(x, y, n, bg, c) {
    var w = n.length * 8.1 + 22;
    return (
      '<rect x="' +
      f(x - w / 2) +
      '" y="' +
      f(y - 13) +
      '" width="' +
      f(w) +
      '" height="26" rx="8" fill="' +
      bg +
      '"/>' +
      txt(x, y + 5, n, { s: 14, c: c, a: "middle" })
    );
  }
  // a numbered point: circle, dashed drop line, dot, name. The entry point carries a bigger mark with an arrow
  function pt(n, xi, p, name, up, a, dx, len) {
    var x = X(xi),
      y = Y(p),
      R = small ? 17 : 22,
      cy = up ? y - (len || (small ? 56 : 82)) : y + (len || (small ? 48 : 60)),
      e = n === 2,
      tx = a === "middle" ? x + (dx || 0) : a === "end" ? x - R - 10 : x + R + 10,
      ty = a === "middle" ? (up ? cy - R - 10 : cy + R + 20) : cy + 5;
    return (
      '<g class="pt" style="--n:' +
      n +
      '"><line x1="' +
      f(x) +
      '" x2="' +
      f(x) +
      '" y1="' +
      f(cy + (up ? R : -R)) +
      '" y2="' +
      f(y) +
      '" stroke="' +
      C.teal +
      '" stroke-width="2" stroke-dasharray="4 4"/>' +
      (e
        ? ""
        : '<circle cx="' +
          f(x) +
          '" cy="' +
          f(y) +
          '" r="17" fill="url(#gl)"/><circle cx="' +
          f(x) +
          '" cy="' +
          f(y) +
          '" r="5.5" fill="' +
          C.deep +
          '"/>') +
      '<circle cx="' +
      f(x) +
      '" cy="' +
      f(cy) +
      '" r="' +
      R +
      '" fill="' +
      (e ? C.deep : "#CFE8EA") +
      '" stroke="' +
      (e ? C.deep : "#9CCDD1") +
      '" stroke-width="1.5"/>' +
      txt(x, cy + 5, "0" + n, { s: small ? 13 : 15, w: 600, c: e ? "#fff" : C.deep, a: "middle" }) +
      txt(tx, ty, name, { s: small ? 14 : e ? 18 : 16, w: e ? 600 : 500, c: C.ink, a: a }) +
      "</g>"
    );
  }
  s += small
    ? pt(1, 27, LV, t.chart.levelShort, true, "middle", -4) +
      pt(2, EX, LV, t.chart.entryShort, true, "middle", 0, 92) +
      pt(3, 55, 0.62, t.workflow.trailing.title, false, "middle", -8, 112)
    : pt(1, 25, LV, t.workflow.level.title, true, "end") +
      pt(2, EX, LV, t.chart.entry, true, "end", 0, 118) +
      pt(3, 55, 0.62, t.workflow.trailing.title, false, "start", 0, 128);
  var q = small ? 11 : 16;
  s +=
    '<g class="en"><circle class="pl" cx="' +
    f(x0) +
    '" cy="' +
    f(yE) +
    '" r="' +
    (q + 12) +
    '" fill="' +
    C.teal +
    '"/><circle cx="' +
    f(x0) +
    '" cy="' +
    f(yE) +
    '" r="' +
    q +
    '" fill="' +
    C.deep +
    '" stroke="#fff" stroke-width="3"/><path d="M' +
    f(x0) +
    " " +
    f(yE + q * 0.45) +
    " V" +
    f(yE - q * 0.4) +
    " M" +
    f(x0 - q * 0.38) +
    " " +
    f(yE - q * 0.05) +
    " L" +
    f(x0) +
    " " +
    f(yE - q * 0.45) +
    " L" +
    f(x0 + q * 0.38) +
    " " +
    f(yE - q * 0.05) +
    '" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>' +
    (small ? "" : tag(x0 + 50, yE + 22, "BUY", C.deep, "#fff")) +
    "</g>";
  return (
    '<svg viewBox="0 0 ' + W + " " + h + '" role="img" aria-label="' + t.chart.aria + '">' + s + "</svg>"
  );
}
export function balance(t, small, lang, curve) {
  var v = curve,
    w = small ? 380 : 1230,
    h = small ? 180 : 210,
    VW = w + 56,
    mx = 60000,
    X = function (i) {
      return (i / (v.length - 1)) * w;
    },
    Y = function (p) {
      return 12 + h - (p / mx) * h;
    },
    p = v
      .map(function (q, i) {
        return f(X(i)) + "," + f(Y(q));
      })
      .join(" ");
  return (
    '<svg viewBox="0 0 ' +
    VW +
    " " +
    (h + 42) +
    '" role="img" aria-label="' +
    t.tests.curveAria +
    '"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FB6BB" stop-opacity=".35"/><stop offset="1" stop-color="#7FB6BB" stop-opacity="0"/></linearGradient></defs>' +
    [0, 20, 40, 60]
      .map(function (q) {
        return (
          '<line x1="0" x2="' +
          w +
          '" y1="' +
          f(Y(q * 1000)) +
          '" y2="' +
          f(Y(q * 1000)) +
          '" stroke="#EAF0F0"/>' +
          txt(w + 10, Y(q * 1000) + 4, q ? q + (lang === "en" ? "," : " ") + "000" : "0", { s: 12 })
        );
      })
      .join("") +
    '<polygon points="0,' +
    Y(0) +
    " " +
    p +
    " " +
    w +
    "," +
    Y(0) +
    '" fill="url(#cg)"/><polyline points="' +
    p +
    '" fill="none" stroke="' +
    C.teal +
    '" stroke-width="2.5" stroke-linejoin="round"/>' +
    [2020, 2021, 2022, 2023, 2024, 2025, 2026]
      .map(function (y, i) {
        return small && i % 2 ? "" : txt(((i * 12) / 79.6) * w, h + 36, y, { s: 12 });
      })
      .join("") +
    "</svg>"
  );
}
