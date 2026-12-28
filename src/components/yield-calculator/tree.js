/* Terra: a real tree in six ages (img/tree_0..5.webp). TREE.load(img path, fn when ready); TREE.draw(ctx, x, y, heightPx, t .5..5, dpr);
   TREE.badge(ctx, x, y, heightPx, t, dpr, picture, size): the emblem sits in the leaves near the top and goes up with the tree */
export function createTree() {
  var P = [
      [367, 915, 0.4932],
      [464, 913, 0.4677],
      [467, 919, 0.469],
      [510, 918, 0.4824],
      [699, 919, 0.4964],
      [1230, 1200, 0.4963],
    ],
    AGE = [0.5, 1, 2, 3, 4, 5],
    I = [],
    wait = [],
    left = P.length,
    N = 10,
    M = null,
    A = document.createElement("canvas"),
    a = A.getContext("2d"); // P: [width, height, where the trunk stands 0..1]
  function load(base, f) {
    if (I.length) return left ? wait.push(f) : f();
    wait.push(f);
    P.forEach(function (_, i) {
      var e = new Image();
      I.push(e);
      e.onload = e.onerror = function () {
        if (!--left)
          wait.splice(0).forEach(function (g) {
            g();
          });
      };
      e.src = typeof base === "function" ? base("tree_" + i + ".webp") : base + "tree_" + i + ".webp";
    });
  }
  function ss(p, q, v) {
    v = Math.min(1, Math.max(0, (v - p) / (q - p)));
    return v * v * (3 - 2 * v);
  }
  function masks() {
    // leaves open one by one, from the trunk outwards: N steps of a fine cell pattern
    var S = 192,
      C = 46,
      s = 9,
      R = function () {
        s = (s * 1664525 + 1013904223) >>> 0;
        return s / 4294967296;
      },
      pts = [],
      i,
      k;
    for (i = 0; i < C * C; i++) pts.push([(((i % C) + R()) / C) * S, ((((i / C) | 0) + R()) / C) * S, R()]);
    M = [];
    for (k = 0; k <= N; k++) {
      var c = document.createElement("canvas");
      c.width = c.height = S;
      var x = c.getContext("2d");
      x.fillStyle = "#000";
      pts.forEach(function (p) {
        var dx = (p[0] / S - 0.5) * 1.7,
          dy = (p[1] / S - 0.56) * 1.5,
          r = Math.min(1, Math.hypot(dx, dy)),
          th = r * 0.52 + p[2] * 0.4,
          o = ss(0, 0.1, k / N - th);
        if (o > 0) {
          x.globalAlpha = o;
          x.beginPath();
          x.arc(p[0], p[1], (S / C) * 1.25, 0, 7);
          x.fill();
        }
      });
      if (k === N) {
        x.globalAlpha = 1;
        x.fillRect(0, 0, S, S);
      }
      M.push(c);
    }
  }
  function one(x, i, X, Y, H, r, m, inv) {
    // stage i, its base stands at X, Y (device px)
    if (!I[i] || !I[i].naturalWidth) return;
    var w = (H * P[i][0]) / P[i][1],
      l = X - w * P[i][2];
    if ((m >= 1 && !inv) || (m <= 0 && inv)) return x.drawImage(I[i], l, Y - H, w, H);
    if ((m <= 0 && !inv) || (m >= 1 && inv)) return;
    var W = Math.ceil(w),
      h = Math.ceil(H);
    if (A.width < W || A.height < h) {
      A.width = Math.max(A.width, W);
      A.height = Math.max(A.height, h);
    }
    a.globalCompositeOperation = "source-over";
    a.clearRect(0, 0, A.width, A.height);
    a.drawImage(I[i], 0, 0, W, h);
    a.globalCompositeOperation = inv ? "destination-out" : "destination-in";
    a.drawImage(M[Math.round(m * N)], 0, 0, W, h);
    if (!inv) {
      a.globalCompositeOperation = "destination-over";
    }
    x.drawImage(A, 0, 0, W, h, l, Y - H, w, H);
  }
  function draw(x, X, Y, H, t, r, raw) {
    if (!M) masks();
    r = r || 1;
    if (raw) {
      X = raw[0];
      Y = raw[1];
      H = raw[2];
      r = 1;
    }
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.imageSmoothingQuality = "high";
    var k = 0;
    while (k < 4 && t >= AGE[k + 1]) k++;
    var f = (t - AGE[k]) / (AGE[k + 1] - AGE[k]),
      m = ss(0.55, 0.97, f);
    one(x, k, X * r, Y * r, H * r, r, ss(0.45, 1, m), true);
    one(x, k + 1, X * r, Y * r, H * r, r, m, false);
  }
  // the emblem: how deep below the top of the tree (share of its height) and how far from the trunk (share of its height) at every age
  var SIT = [
      [-0.02, 0],
      [0.05, 0.01],
      [0.13, 0.005],
      [0.19, 0.01],
      [0.23, 0.02],
      [0.235, 0.005],
    ],
    F = null,
    C = document.createElement("canvas"),
    c = C.getContext("2d");
  function sit(t) {
    var k = 0;
    while (k < 4 && t >= AGE[k + 1]) k++;
    var f = ss(0, 1, (t - AGE[k]) / (AGE[k + 1] - AGE[k])),
      p = SIT[k],
      q = SIT[k + 1];
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  }
  function badge(x, X, Y, H, t, r, pic, size) {
    if (!pic.naturalWidth) return;
    var o = sit(t),
      s = size * r,
      bx = (X + o[1] * H) * r,
      by = (Y - H * (1 - o[0])) * r,
      S = Math.ceil(s * 1.2),
      i;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.imageSmoothingQuality = "high";
    x.globalCompositeOperation = "source-atop";
    var g = x.createRadialGradient(bx, by + s * 0.1, s * 0.34, bx, by + s * 0.1, s * 0.74);
    g.addColorStop(0, "rgba(10,24,8,.62)");
    g.addColorStop(1, "rgba(10,24,8,0)");
    x.fillStyle = g;
    x.fillRect(bx - s, by - s, 2 * s, 2 * s);
    x.globalCompositeOperation = "source-over"; // its shadow falls on the leaves only
    if (!F) {
      F = document.createElement("canvas");
      F.width = F.height = 160;
      var f = F.getContext("2d"),
        z = 5,
        R = function () {
          z = (z * 1664525 + 1013904223) >>> 0;
          return z / 4294967296;
        };
      [
        [8, 0.3, 15],
        [48, 0.39, 20],
        [88, 0.34, 15],
        [128, 0.42, 20],
        [168, 0.34, 17],
        [206, 0.16, 11],
        [334, 0.14, 10],
      ].forEach(function (q) {
        for (i = 0; i < 26; i++) {
          var h = R(),
            w = ((q[0] + (R() - 0.5) * 2 * q[2] * (1.15 - h)) * Math.PI) / 180,
            d = 1.04 - h * q[1];
          f.beginPath();
          f.ellipse(
            80 + Math.cos(w) * d * 67,
            80 + Math.sin(w) * d * 67,
            11,
            5.2,
            w + (R() - 0.5) * 2.2,
            0,
            7,
          );
          f.fill();
        }
      });
    } // bunches of leaves: [angle, how far they reach in, width]
    if (C.width !== S) C.width = C.height = S;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "source-over";
    c.clearRect(0, 0, S, S);
    c.save();
    draw(c, 0, 0, 0, t, 1, [X * r - bx + S / 2, Y * r - by + S / 2, H * r]);
    c.restore();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalCompositeOperation = "destination-in";
    c.drawImage(F, 0, 0, S, S);
    x.drawImage(
      pic,
      bx - s / 2,
      by - ((s / 2) * pic.naturalHeight) / pic.naturalWidth,
      s,
      (s * pic.naturalHeight) / pic.naturalWidth,
    );
    x.drawImage(C, bx - S / 2, by - S / 2); // a few leaves lie over its rim
    return [bx / r, by / r];
  }
  return {
    dispose() {
      wait.length = 0;
      I.forEach((img) => {
        img.onload = img.onerror = null;
      });
    },
    load: load,
    draw: draw,
    badge: badge,
  };
}
