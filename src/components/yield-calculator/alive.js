/* Living scenes of the yield calculator, drawn on the graphics card (load before yield.js; without this file or without WebGL the calculator shows still pictures).
   water: a dark lake with reflections (Hydro) | air: clouds that billow (Aero) | moss: wind in the grass, dew drops, rustling leaves (Terra) */
export const scenes = (function () {
  "use strict";
  var VERT = "attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }";
  var HEAD =
    "precision highp float; uniform vec2 res; uniform float r, t, stir;\n" +
    "float hash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }\n" +
    "vec3 nd(vec2 x){ vec2 i = floor(x), f = x - i, u = f*f*f*(f*(f*6.-15.)+10.), d = 30.*f*f*(f*(f-2.)+1.); float a = hash(i), b = hash(i+vec2(1,0)), c = hash(i+vec2(0,1)), e = hash(i+vec2(1,1)); return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+e)*u.x*u.y, d*(vec2(b-a,c-a)+(a-b-c+e)*u.yx)); }\n" + // value noise and its slope
    "float ns(vec2 x){ vec2 i = floor(x), f = x - i; f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }\n" +
    "float fbm(vec2 x){ return ns(x)*.55 + ns(x*2.03+7.1)*.29 + ns(x*4.1+3.7)*.16; }\n" +
    "vec2 at(){ return vec2(gl_FragCoord.x, res.y*r - gl_FragCoord.y) / r; }\n";

  function pane(cv, frag) {
    var o = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false },
      two = cv.getContext("webgl2", o),
      gl = two || cv.getContext("webgl", o);
    if (!gl) return null;
    function sh(k, s) {
      var q = gl.createShader(k);
      gl.shaderSource(q, s);
      gl.compileShader(q);
      if (!gl.getShaderParameter(q, gl.COMPILE_STATUS) && !gl.isContextLost())
        console.warn("yc", gl.getShaderInfoLog(q));
      return q;
    }
    var P = gl.createProgram();
    const vertex = sh(gl.VERTEX_SHADER, VERT),
      fragment = sh(gl.FRAGMENT_SHADER, HEAD + frag);
    gl.attachShader(P, vertex);
    gl.attachShader(P, fragment);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    gl.linkProgram(P);
    if (!gl.getProgramParameter(P, gl.LINK_STATUS)) {
      gl.deleteProgram(P);
      return null;
    }
    gl.useProgram(P);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var l = gl.getAttribLocation(P, "a");
    gl.enableVertexAttribArray(l);
    gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    var L = {},
      T = {},
      n = 0,
      me = { ok: true, tex: tex, draw: draw };
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const lost = () => {
      me.ok = false;
    };
    cv.addEventListener("webglcontextlost", lost);
    me.dispose = () => {
      cv.removeEventListener("webglcontextlost", lost);
      me.ok = false;
      Object.values(T).forEach((item) => gl.deleteTexture(item.t));
      gl.deleteBuffer(buffer);
      gl.useProgram(null);
      gl.deleteProgram(P);
    };
    function loc(k) {
      return k in L ? L[k] : (L[k] = gl.getUniformLocation(P, k));
    }
    function tex(name, src, still) {
      // still: a picture (smooth when scaled down), otherwise a canvas that changes. False when the browser refuses (file from another site)
      var q = T[name];
      if (!q) {
        q = T[name] = { i: n++, t: gl.createTexture() };
        gl.uniform1i(loc(name), q.i);
      }
      gl.activeTexture(gl.TEXTURE0 + q.i);
      gl.bindTexture(gl.TEXTURE_2D, q.t);
      try {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      } catch (e) {
        return (me.ok = false);
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      if (two && still) gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        two && still ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR,
      );
      return still && gl.getError() ? (me.ok = false) : true;
    }
    function draw(w, h, r, u) {
      var W = Math.round(w * r),
        H = Math.round(h * r);
      if (cv.width !== W || cv.height !== H) {
        cv.width = W;
        cv.height = H;
        gl.viewport(0, 0, W, H);
      }
      u.res = [w, H / r];
      u.r = r;
      for (var k in u) {
        var v = u[k],
          q = loc(k);
        if (!q) continue;
        if (typeof v === "number") gl.uniform1f(q, v);
        else if (k === "dew") gl.uniform3fv(q, v);
        else gl["uniform" + v.length + "fv"](q, v);
      }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    return me;
  }

  // ---------- Hydro ----------
  var WATER = [
    "uniform float L, mood, ft, flow; uniform vec3 em, cD, cM, cS, cR; uniform vec4 bgr; uniform sampler2D bg, ic;",
    "float swell(float x){ return (sin(x*.0062 - t*.85)*2.4 + sin(x*.0137 + t*.61)*1.5 + sin(x*.0029 + t*.37)*2.2) * (1. + 2.2*stir); }",
    "vec3 pic(vec2 p, float b){ vec2 uv = (p - bgr.xy) / bgr.zw; uv.y = abs(uv.y); return texture2D(bg, clamp(uv, .002, .87), b).rgb; }",
    "void main(){",
    "  vec2 p = at(), uv = (p - bgr.xy) / bgr.zw; float e = L + swell(p.x), y = p.y - e;",
    // above the water: the waterfall runs, mist at its foot, the gorge gets the mood of the water
    "  float ur = .318 + .055*uv.y - .135*exp(-max(uv.y, 0.)*15.), fx = smoothstep(.157, .182, uv.x) * (1. - smoothstep(ur - .035, ur + .012, uv.x)), fv = pow(max(uv.y, 0.), .72), px = res.y/640., fc = bgr.x + .262*bgr.z, fw = bgr.z*.098;",
    // the photo of the waterfall itself slides down, two shifted copies take turns; thick strands, thin threads and gaps fall over it
    "  float a1 = fract(ft*.62), a2 = fract(a1 + .5), kk = abs(2.*a1 - 1.), rr = .20*bgr.w*smoothstep(.02, .34, uv.y); vec3 fl = mix(pic(p - vec2(0., (a1 - .5)*rr), 0.), pic(p - vec2(0., (a2 - .5)*rr), 0.), kk);",
    "  float cl = ns(vec2(uv.x*27., fv*3.4 - ft*.98)), s2 = ns(vec2(uv.x*64., fv*5.6 - ft*1.22)), s1 = ns(vec2(uv.x*155. + ns(vec2(uv.x*22., fv*5. - ft*.6))*3., fv*9.4 - ft*1.62)), s3 = ns(vec2(uv.x*310. + s2*2., fv*13. - ft*1.95)), st = smoothstep(.44, .92, s1*.42 + s2*.30 + cl*.26 + s3*.16 - .07 + flow*.09), gp = smoothstep(.46, .10, s1*.6 + cl*.4)*.11;",
    "  fl *= 1. - gp*vec3(1.1, .95, .85); fl = mix(fl, vec3(.95, .985, 1.), st*mix(.40, .86, flow)); vec4 up = vec4(cD*mood, mood); up = mix(up, vec4(mix(fl, cD, mood*.45), 1.), fx);",
    // where it hits the lake: spray that boils up, jets, single drops
    "  float ix = (p.x - fc)/fw, H = mix(24., 88., flow)*px, hy = max(-y, 0.), g0 = exp(-ix*ix*.95), wide = exp(-ix*ix*.42);",
    "  float boil = fbm(vec2(p.x*.021/px + sin(ft*.5)*.4, p.y*.024/px + ft*.95)), fog = fbm(vec2(p.x*.0085/px - t*.09, p.y*.012/px + ft*.22));",
    "  float w1 = wide*exp(-hy/(H*.95))*(.10 + .95*smoothstep(.26, .78, fog))*mix(.50, .78, flow) + g0*exp(-hy/(H*.40))*smoothstep(.34, .66, boil)*mix(.55, .85, flow);",
    "  float jh = (.25 + ns(vec2(p.x*.19/px, ft*3.6))*.55 + ns(vec2(p.x*.075/px + 9., ft*2.5))*.75)*H*.36; w1 += exp(-pow(hy/jh, 1.6))*g0*(.22 + .62*ns(vec2(p.x*.33/px, hy*.16/px - ft*4.2)));",
    "  if (y < 2. && hy < H*1.7 && g0 > .02) for (int i = 0; i < 3; i++) { float n = float(i), cw = 11.*px, id = floor(p.x/cw + n*.37), r1 = hash(vec2(id, n + 3.)), r2 = hash(vec2(id + 7.3, n)), ph = fract(ft*(.52 + .22*r1) + r2*9.), top = H*(.55 + .95*r2); vec2 dp = vec2((id - n*.37 + .5)*cw + (r1 - .5)*cw*(.2 + .5*ph), 4.*top*ph*(1. - ph)); float dl = length((vec2(p.x, hy) - dp)*vec2(1., .72)), sz = .35 + .95*r1*r1; w1 += (1. - smoothstep(sz*.5, sz + .55, dl/px))*g0*(1. - ph*.6)*(.35 + .4*flow)*step(.35, fract(r1*7.3 + r2)); }",
    "  w1 = clamp(w1, 0., .96); up = mix(up, vec4(.945, .98, .995, 1.), w1);",
    "  if (y < -1.5) { gl_FragColor = up; return; }",
    // the lake: a plane that runs away from the viewer
    "  float s = max(y, 0.) / res.y, z = 1. / (s*1.75 + .122), dz = 1.75*z*z/res.y, X = (p.x - .42*res.x) / res.y; vec2 q = vec2(X*z*2.0, z*4.2), g = vec2(0.);",
    "  float f = 1.15, a = .30; mat2 R = mat2(.88, .475, -.475, .88); vec2 k = q, dr = vec2(.16, .34);",
    "  for (int i = 0; i < 8; i++) { float w = 1. - smoothstep(.22, .75, f*4.2*dz); vec3 n = nd(k*f + dr*t*(1. + float(i)*.22)); float v = 2.*n.x - 1., rg = -2.*v/sqrt(v*v + .012); g += n.yz * mix(1., rg, i < 2 ? .35 : .72) * a * w; k = R*k; dr = R*dr*1.12; f *= 1.80; a *= i < 3 ? .86 : .74; if (i == 3) { k = q + 4.7; k.x = -k.x; } }",
    // rings that run from the foot of the waterfall and from the emblem
    "  vec2 fp = vec2((bgr.x + .27*bgr.z - .42*res.x)/res.y*z*2.0, 7.6*4.2); float fd = length((q - fp)*vec2(1., .24)); g *= 1. + 1.5*flow*exp(-fd*.55); g.y += sin(fd*6.4 - ft*2.7) * mix(.16, .46, flow) * exp(-fd*mix(.46, .30, flow));",
    "  vec2 ed = (p - em.xy) / em.z; ed.y *= 3.4; float el = length(ed); g += normalize(ed + .001) * sin(el*15. - t*3.) * .55*(1. + stir) * exp(-max(el - .38, 0.)*2.6) * step(.36, el);",
    "  g *= 1. + .7*stir; float lift = clamp(s*1.6, 0., 1.);",
    // reflection of the gorge, broken by the waves
    "  vec2 m = vec2(p.x + g.x*mix(10., 34., lift), e - y*.96 + g.y*mix(7., 78., lift)); m.y = min(m.y, e - 1.); vec3 rf = (pic(m, 2.) + pic(m + vec2(0., -9. - 26.*lift), 2.5) + pic(m + vec2(0., 7.), 2.)) / 3.; rf = pow(rf, vec3(1.35));",
    "  float F = mix(.78, .07, pow(clamp(s/.62, 0., 1.), .40)); F = clamp(F*(1. - g.y*.85) , .03, .92);",
    "  float face = clamp(.5 + g.y*.62 - g.x*.16, 0., 1.); vec3 body = mix(cD, cM, smoothstep(.30, 1.05, face)*mix(.9, .62, lift)); body += mix(cS, vec3(dot(cS, vec3(.33))), .25) * pow(clamp(face - .52, 0., 1.), 2.2) * 1.05; body *= mix(1.04, .66, smoothstep(.06, .70, s));",
    "  vec3 c = mix(body, rf*cR, F);",
    // the emblem in the mirror of the water
    "  vec2 iq = vec2((p.x - em.x + g.x*9.)/em.z + .5, 1. - .14 - ((p.y - em.y)*1.02 - g.y*13.)/(em.z*.871)); if (p.y > em.y - 2. && iq.y > 0. && iq.y < .86 && iq.x > 0. && iq.x < 1.) { vec4 i = texture2D(ic, iq, 1.); float ia = i.a * mix(.78, .14, clamp((p.y - em.y)/(em.z*.85), 0., 1.)); c = mix(c, i.rgb/max(i.a, .01)*cR*.72, ia); }",
    "  c *= 1. - .34*exp(-el*el*7.) * smoothstep(-6., 8., p.y - em.y + 5.);",
    // sun glints, foam under the waterfall, the bright rim of the far shore
    "  float sun = exp(-pow((p.x/res.x - .47)*3.1, 2.)), gl = pow(clamp(dot(normalize(vec3(-g.x*.9, 1.25, -g.y*.9)), normalize(vec3(.22, .80, -.56))), 0., 1.), 78.); c += vec3(.90, .97, 1.) * gl * (.08 + .85*sun) * smoothstep(0., .05, s);",
    "  float lx = (p.x - fc)/(fw*1.05 + max(y, 0.)*mix(.9, 1.7, flow)), al = exp(-max(y, 0.)/(mix(17., 58., flow)*px)), gx = exp(-lx*lx*1.15), n1 = fbm(vec2(q.x*2.3 + g.x*.25, q.y*.46 + ft*.85)), n2 = ns(vec2(q.x*6.4 + g.x*.3, q.y*1.05 + ft*1.45));", // foam rides towards the viewer and melts
    "  float fo = smoothstep(.74 - .50*al*gx, 1.02 - .46*al*gx, n1*.66 + n2*.40)*gx*pow(al, .45) + g0*exp(-max(y, 0.)/(mix(4., 12., flow)*px))*(.62 + .5*boil); c = mix(c, vec3(.93, .975, .99)*(.90 + .10*n2), clamp(fo*mix(.72, .95, flow), 0., .94)); c = mix(c, vec3(.90, .965, .985), clamp(wide*exp(-max(y, 0.)/(H*.42))*(.10 + .55*fog)*mix(.5, .9, flow), 0., .8));",
    "  c += vec3(.75, .92, .95) * exp(-y*.55) * .22;",
    "  float cov = smoothstep(-1., .6, y); gl_FragColor = mix(up, vec4(c, 1.), cov);",
    "}",
  ].join("\n");

  // ---------- Aero ----------
  var AIR = [
    "uniform vec4 A, B; uniform vec3 wi; uniform float front; uniform sampler2D sky, sea;",
    "vec4 cloud(vec2 p, vec4 R, float sd, float pw, float hv){",
    "  vec2 uv = (p - R.xy) / vec2(R.z, R.z*.66667); if (R.w > .5) uv.x = 1. - uv.x; if (uv.y < .16) return vec4(0.);",
    "  float deep = smoothstep(.34, .72, uv.y), am = pw*(1. + 1.1*stir);",
    "  uv.y += (sin(uv.x*6.1 - t*.62 + sd)*.0125 + sin(uv.x*13.7 + t*.47 + sd*2.3)*.0065) * hv * (1. + 1.1*stir);", // the whole sea heaves
    "  vec2 q = uv*vec2(5.2, 6.4) + sd*3.1; vec2 f = vec2(fbm(q + vec2(t*.050, -t*.035)), fbm(q + vec2(11.3 - t*.040, 5.1 + t*.055))) - .5; vec2 f2 = vec2(ns(q*3.1 + vec2(t*.16, 2.)), ns(q*3.1 + vec2(7., -t*.18))) - .5;",
    "  uv += (f*.052 + f2*.0085) * am * mix(.55, 1., deep);", // every puff swells and settles
    "  vec2 v = vec2(f.y*.9 + .05, .30 + f.x*.8) * .036 * mix(.5, 1., deep); float a = fract(t/13. + sd*.37), b = fract(a + .5), k = abs(2.*a - 1.); k = k*k*(3. - 2.*k);", // and keeps rolling upwards
    "  vec4 c = mix(texture2D(sea, uv + v*(a - .5)), texture2D(sea, uv + v*(b - .5)), k);",
    "  float sh = fbm(uv*vec2(3.1, 4.2) + vec2(-t*.055, sd)) - .5; c.rgb *= 1. + sh*.17*deep; c.rgb = min(c.rgb, vec3(c.a)); return c; }", // light passes over them
    "void main(){",
    "  vec2 p = at(); vec4 o = vec4(0.);",
    "  if (front < .5) { vec2 s = vec2(p.x/res.x, p.y/res.y); float k = max(res.x/1536., res.y/720.); s = vec2(.5 + (p.x - res.x*.5)/(1536.*k), p.y/(720.*k)); s += (vec2(fbm(s*3. + t*.02), fbm(s*3. + 5. - t*.02)) - .5)*.03; o = vec4(texture2D(sky, s).rgb, 1.);",
    "    float ci = smoothstep(.50, .95, fbm(vec2(p.x*.0032 - t*.030, p.y*.011 + ns(vec2(p.x*.004, t*.03))*1.4))); o.rgb = mix(o.rgb, vec3(1.), ci*.42*(1. - smoothstep(0., B.y + B.z*.27, p.y)*.4));",
    "    vec4 c = cloud(p, A, 1.7, .80, .8); o = c + o*(1. - c.a); c = cloud(p, B, 4.2, 1., 1.); o = c + o*(1. - c.a);",
    "  } else { o = cloud(p, A, 8.6, 1.05, .62);",
    "    float n = fbm(vec2((p.x - wi.x)*.0065 - t*.085, (p.y - wi.y)*.013 + ns(vec2(p.x*.006 - t*.05, t*.07))*1.5)), bd = exp(-pow((p.y - wi.y)/wi.z, 2.)); float w = smoothstep(.44, .86, n)*bd*.80; vec4 c = vec4(vec3(.985, .993, 1.)*w, w); o = o + c*(1. - o.a); }",
    "  gl_FragColor = o; }",
  ].join("\n");

  // ---------- Terra ---------- (positions on the moss picture are in its own 1920 x 1280 px)
  var DEW = [
    [443, 909, 15],
    [395, 984, 15],
    [352, 1019, 19],
    [239, 1039, 19],
    [590, 1049, 17],
    [776, 1021, 14],
    [145, 824, 11],
    [206, 868, 11],
    [149, 1124, 13],
    [806, 971, 8],
    [843, 965, 9],
    [119, 1013, 11],
  ];
  var MOSS = [
    "uniform vec4 mr, tr, hl, emb; uniform vec3 dew[12]; uniform vec4 fd; uniform vec2 fs; uniform float lt; uniform sampler2D ms, mf, tree;",
    "float gust(float x){ return .30 + .95*smoothstep(.25, .80, ns(vec2(x*.0021 - t*.34, t*.06))) + .5*stir; }",
    "vec2 wind(vec2 m){", // how far the grass at this point leans, picture px
    "  float b = mix(1105., 1150., smoothstep(1000., 1090., m.x)), hh = clamp((b - m.y)/250., 0., 1.2), fl = pow(smoothstep(0., 1.05, hh), 1.25) * smoothstep(300., 760., m.y), G = gust(m.x), ph = ns(vec2(m.x*.013, m.y*.004))*5.;",
    "  float d = (G*.62 + sin(t*1.25 - m.x*.0065 + ph*.5)*.55*G + sin(t*3.3 + ph*2. - m.x*.012)*.17*G) * 19. * fl; vec2 o = vec2(d, abs(d)*.20);",
    "  float lo = smoothstep(b - 40., b + 60., m.y) * (1. - smoothstep(1240., 1280., m.y)*.6); o += vec2(sin(t*.95 + ph - m.x*.005)*3.6*gust(m.x + 300.) * lo * (1. - smoothstep(930., 1040., m.x)), 0.);", // the near fronds, less
    "  float bk = 1. - smoothstep(500., 820., m.y); o += vec2(sin(t*.55 + m.y*.004 + m.x*.003)*7. + sin(t*1.3 + m.x*.011)*2.2, sin(t*.7 + m.x*.006)*4.) * bk * (1. - smoothstep(900., 1500., m.x)); return o; }", // blurred branches behind
    "float leafy(vec2 p){ return smoothstep(.03, .13, abs(p.x - tr.x)/tr.z) * .8 + .2; }",
    // tr.w = how heavy the crown is, 0..1; lt = its own clock, slower for a heavy crown: big branches swing slowly together, only the small leaves tremble a little
    "vec2 rustle(vec2 p){ float M = tr.w, hh = clamp((tr.y - p.y)/tr.z, 0., 1.1), G = mix(gust(640.), .62 + .3*sin(lt*.42), M*.7); float bend = (G*.55 + sin(lt*1.05)*.6*G + sin(lt*2.3 + 1.)*mix(.16, .05, M))*pow(hh, 1.6)*(2.2 + tr.z*.0085);",
    "  vec2 c = p - tr.xy, q = c*mix(.030, .0125, M), k = c*mix(.085, .046, M); vec2 lf = vec2(ns(q + vec2(-lt*1.15, lt*.5)), ns(q + vec2(9. - lt*1.0, -lt*.7))) - .5, l2 = vec2(ns(k + vec2(-lt*2.6, 3.)), ns(k + vec2(5., lt*2.3))) - .5; return vec2(bend, 0.) + (lf*mix(5.2, 7.0, M) + l2*mix(2.0, .75, M))*G*smoothstep(.22, .5, hh)*leafy(p); }",
    "void main(){",
    "  vec2 p = at(), m = (p - mr.xy)*1920./mr.z, d = wind(m), u = m - d; u.x = abs(u.x); float add = 0.;",
    "  if (m.y > 780. && m.y < 1180.) for (int i = 0; i < 12; i++) { vec3 D = dew[i]; vec2 c = u - D.xy; float R = D.z, l = length(c); if (l > R*1.7) continue; float ph = float(i)*1.9, in1 = 1. - smoothstep(R*.95, R*1.6, l), G = gust(D.x), sq = (sin(t*2.7 + ph)*.075 + sin(t*4.6 + ph*2.)*.04)*(.5 + .6*G);", // a drop is soft: it stretches and settles
    "    c *= mix(vec2(1.), vec2(1. + sq, 1. - sq), in1); u = D.xy + c; float tw = pow(.5 + .5*sin(t*(.75 + .12*mod(ph, 3.)) + ph*2.3), 7.); vec2 hp = c - R*vec2(-.28 + .1*sin(t*.9 + ph), -.36); float hd = length(hp)/R; add += tw*(exp(-hd*hd*26.)*1.05 + exp(-abs(hp.x)/R*7. - abs(hp.y)/R*1.5)*.34 + exp(-abs(hp.y)/R*7. - abs(hp.x)/R*1.5)*.34); add += .10*(1. - smoothstep(R*.8, R, l))*(.5 + .5*sin(t*1.6 + ph)); }",
    "  vec3 col = texture2D(ms, u/vec2(1920., 1280.), -.4).rgb;",
    "  float bo = smoothstep(.50, .95, ns(m*.0045 + vec2(t*.05, -t*.03)))*(1. - smoothstep(500., 800., m.y)); col += col*bo*.10;", // the light between the leaves
    "  if (p.y > hl.z - 1. && p.y < hl.z + 1. && p.x > hl.x && p.x < hl.y && mod(p.x - hl.x, 9.) < 5.5) col = mix(col, vec3(.137, .325, .278), .55);",
    // tree and emblem; the emblem moves as one solid thing, together with the crown
    "  vec2 e = p - emb.xy; float er = length(e)/emb.z, on = 1. - smoothstep(1.0, 1.22, er); vec2 td = mix(rustle(p), rustle(emb.xy), on), tp = p - td; vec4 T = texture2D(tree, tp/res); vec3 tc = T.rgb/max(T.a, .001); tc = (tc - .5)*.96 + .5; tc *= 1.03; tc = mix(vec3(dot(tc, vec3(.2126, .7152, .0722))), tc, .86); col = mix(col, clamp(tc, 0., 1.), T.a);",
    "  vec4 fr = texture2D(mf, u/vec2(1920., 1280.), -.4); col = fr.rgb + col*(1. - fr.a);",
    "  col += vec3(1., 1., .96)*add;",
    // one drop at a time grows heavy, falls and breaks: fd = x, y, radius, visibility; fs = where it breaks, how far the splash is
    "  if (fd.w > 0.) { vec2 c = (m - fd.xy)/fd.z; c.y *= .94; float l = length(c); if (l < 1.12) { vec3 k = texture2D(ms, (dew[0].xy + c*dew[0].z)/vec2(1920., 1280.)).rgb; k = mix(k, k*1.12 + .05, .6); col = mix(col, k, (1. - smoothstep(.9, 1.1, l))*fd.w); } }",
    "  if (fs.y > 0. && fs.y < 1.) for (int i = 0; i < 6; i++) { float n = float(i), an = -2.75 + n*.47 + sin(n*7.)*.1, v = 30. + 16.*fract(n*.618); vec2 c = vec2(fd.x, fs.x) + vec2(cos(an), sin(an))*v*fs.y*1.2 + vec2(0., 62.*fs.y*fs.y); float l = length(m - c)/(3.6 - 1.8*fs.y); col += vec3(.95, 1., .92)*(1. - smoothstep(.55, 1.15, l))*(1. - fs.y)*.8; }",
    "  gl_FragColor = vec4(col, 1.); }",
  ].join("\n");
  var FLAT = [];
  DEW.forEach(function (d) {
    FLAT.push(d[0], d[1], d[2]);
  });
  // the falling drop: [which drop it comes from, how far down the grass is]
  var FROM = [
      [0, 118],
      [5, 66],
      [1, 74],
      [6, 150],
      [10, 96],
      [7, 140],
    ],
    LAP = 4.6;
  function drop(t) {
    var n = Math.floor(t / LAP),
      s = t - n * LAP,
      q = FROM[((n % FROM.length) + FROM.length) % FROM.length],
      d = DEW[q[0]],
      R = d[2] * 0.62,
      g = Math.min(1, s / 1.9),
      y0 = d[1] + d[2] * 0.95,
      k = R * (0.25 + 0.75 * g * g * (3 - 2 * g)),
      fall = s - 2.05,
      T = 0.62;
    if (fall < 0)
      return [
        [d[0], y0 + k * 0.55, k, Math.min(1, s * 4)],
        [0, 0],
      ];
    var y = y0 + R * 0.55 + q[1] * Math.pow(fall / T, 2);
    return fall < T
      ? [
          [d[0] + 1.5 * fall, y, R * (1 - 0.1 * fall), 1],
          [0, 0],
        ]
      : [
          [d[0], y0 + q[1], R, 0],
          [y0 + q[1], Math.min(1, (fall - T) / 0.55)],
        ];
  }

  return { pane: pane, WATER: WATER, AIR: AIR, MOSS: MOSS, DEW: FLAT, drop: drop };
})();
