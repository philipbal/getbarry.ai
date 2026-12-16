/* Barry orb — the animated sphere that stands for Barry's AI.
 *
 * Usage: <span class="barry-orb" data-orb></span>
 *   data-orb-state="thinking"  livelier motion (default: idle)
 *   data-orb-state="live"      steady, visible motion with a soft breathing pulse (chat, Ask bar)
 *   data-orb-tone="sky"        colour: barry (coral, default), sky, sage, amber, violet, sea, coral (the Barry app's call orb)
 * The element's CSS width sets the size. Orbs added later are picked up automatically.
 * Without data-orb, .barry-orb is a still gradient in the same colours.
 *
 * Every orb on the page is drawn by ONE shared WebGL context and copied into its own 2D canvas,
 * so a page can hold any number of orbs (browsers allow only ~16 WebGL contexts per page).
 *
 * The shader is ported from orb-ui's "cloud" theme:
 *   https://github.com/exprmntl/orb-ui — MIT License, Copyright (c) 2026 Alexander Chen
 */
(function () {
  "use strict";
  if (window.BarryOrb) return;

  // deep, upper, lower, highlight
  const TONES = {
    barry: ["#E5503C", "#F0866A", "#F6C4AE", "#FFF2EA"],
    sky: ["#5C63FB", "#7A8FFB", "#B8C7F9", "#E3EBFE"],
    sage: ["#3E8B63", "#69AE86", "#BEDDC8", "#EEF7F0"],
    amber: ["#D9822B", "#EDA54E", "#F7D7A6", "#FFF6E6"],
    violet: ["#7B4FD6", "#9C7AE8", "#D2C3F5", "#F3EEFD"],
    sea: ["#1F8FA3", "#4DB2C2", "#B5E1E8", "#EAF7F9"],
    coral: ["#C7301F", "#FB5B4E", "#FDA58F", "#FFF1E8"], // the Barry app's call orb
  };

  const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FRAG = `
precision highp float;
uniform vec2 u_res; uniform float u_time; uniform float u_act;
uniform vec3 c_deep; uniform vec3 c_up; uniform vec3 c_low; uniform vec3 c_milk;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p);vec2 f=fract(p);vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
float fbm(vec2 p){float v=0.;float a=.52;mat2 r=mat2(.8,.6,-.6,.8);
  for(int o=0;o<5;o++){v+=a*noise(p);p=r*p*1.92+vec2(9.7,4.3);a*=.5;}return v;}
void main(){
  vec2 uv=gl_FragCoord.xy/u_res; vec2 c=uv-.5; float rad=length(c);
  float edge=1.-smoothstep(.488,.5,rad); if(edge<=0.)discard;
  vec2 p=c*2.; float t=u_time;
  vec2 warp=vec2(fbm(p*1.02+vec2(t*.34,-t*.24)),fbm(p*1.08+vec2(-t*.27,t*.32)+vec2(6.7,2.9)));
  vec2 curl=vec2(sin(p.y*2.4+t*.68+warp.y*3.2),cos(p.x*2.1-t*.61+warp.x*3.));
  vec2 w=p+(warp-.5)*(1.18+u_act*.38)+curl*(.035+u_act*.07);
  float broad=fbm(w*.92+vec2(t*.14,-t*.18));
  float folded=fbm(w*1.66+vec2(-t*.23,t*.19)+5.2);
  float field=mix(broad,folded,.3+u_act*.14);
  float hz=.46+.08*sin((uv.x+warp.x*.2)*5.4+t*.42)+.16*(broad-.5);
  float upper=smoothstep(hz-.12,hz+.08,uv.y);
  float band=exp(-pow((uv.y-hz)*(5.2+u_act*.8),2.));
  float cloud=smoothstep(.24,.79,field);
  vec3 col=mix(c_low,c_up,upper);
  col=mix(col,c_deep,upper*(.14+smoothstep(.42,.78,folded)*.5));
  col=mix(col,c_milk,clamp(band*(.42+cloud*.62),0.,.88));
  col=mix(col,c_milk,(1.-upper)*smoothstep(.58,.9,broad)*.18);
  col+=(noise(gl_FragCoord.xy*.64)-.5)/255.;
  gl_FragColor=vec4(col*edge,edge);
}`;

  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const RGB = Object.fromEntries(Object.entries(TONES).map(([k, v]) => [k, v.map(rgb)]));
  const reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const orbs = new Set();
  const ACT = { idle: 0.12, live: 0.55, thinking: 0.95 };
  let running = false;
  let last = 0;

  // Still gradients: the look before WebGL starts, without WebGL, and for .barry-orb without data-orb.
  const grad = (t) => `radial-gradient(circle at 50% 28%,${t[1]},${t[0]} 42%,${t[2]} 72%,${t[3]})`;
  const st = document.createElement("style");
  st.textContent = `
.barry-orb{display:inline-block;flex:none;width:28px;aspect-ratio:1;border-radius:50%;position:relative;vertical-align:middle;background:${grad(TONES.barry)};}
${Object.entries(TONES).filter(([k]) => k !== "barry").map(([k, t]) => `.barry-orb[data-orb-tone="${k}"]{background:${grad(t)};}`).join("\n")}
.barry-orb.orb-live{background:none;}
.barry-orb[data-orb-state="live"]{animation:barry-orb-breathe 4.2s ease-in-out infinite;}
@keyframes barry-orb-breathe{0%,100%{transform:scale(1);box-shadow:0 0 0 0 rgba(229,80,60,0);}50%{transform:scale(1.045);box-shadow:0 0 18px 2px rgba(240,134,106,.28);}}
@media (prefers-reduced-motion: reduce){.barry-orb[data-orb-state="live"]{animation:none;}}
.barry-orb canvas{position:absolute;inset:0;width:100%;height:100%;border-radius:50%;display:block;}`;
  document.head.insertBefore(st, document.head.firstChild);

  /* ── The one shared renderer ── */
  let R = null; // { gl, canvas, u }, or false when WebGL is unavailable
  function renderer() {
    if (R !== null) return R;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: false });
    if (!gl) return (R = false);
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return (R = false);
    const pr = gl.createProgram();
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return (R = false);
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.clearColor(0, 0, 0, 0);
    const u = {};
    ["u_res", "u_time", "u_act", "c_deep", "c_up", "c_low", "c_milk"].forEach((n) => (u[n] = gl.getUniformLocation(pr, n)));
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); R = false; });
    return (R = { gl, canvas, u });
  }

  function paint(o) {
    const r = renderer(); if (!r || !o.px) return;
    const { gl, canvas, u } = r, px = o.px;
    if (canvas.width < px) { canvas.width = canvas.height = px; }
    gl.viewport(0, 0, px, px);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(u.u_res, px, px);
    gl.uniform1f(u.u_time, o.t);
    gl.uniform1f(u.u_act, o.act);
    const c = RGB[o.el.dataset.orbTone] || RGB.barry;
    gl.uniform3fv(u.c_deep, c[0]); gl.uniform3fv(u.c_up, c[1]); gl.uniform3fv(u.c_low, c[2]); gl.uniform3fv(u.c_milk, c[3]);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
    o.ctx.clearRect(0, 0, px, px);
    o.ctx.drawImage(canvas, 0, canvas.height - px, px, px, 0, 0, px, px);
  }

  function size(o, w) {
    const px = Math.max(1, Math.round(Math.max(8, w) * Math.min(window.devicePixelRatio || 1, 2)));
    if (px === o.px) return;
    o.px = px; o.canvas.width = px; o.canvas.height = px;
    paint(o);
  }

  const io = "IntersectionObserver" in window
    ? new IntersectionObserver((es) => { es.forEach((e) => { const o = e.target._orb; if (o) o.visible = e.isIntersecting; }); kick(); })
    : null;
  const ro = "ResizeObserver" in window
    ? new ResizeObserver((es) => es.forEach((e) => { const o = e.target._orb; if (o && e.contentRect.width > 0) size(o, e.contentRect.width); }))
    : null;

  function mount(el) {
    // The app's own orbs (.orb, drawn by app.js makeOrb) use data-orb for their state; leave them alone.
    if (el.classList.contains("orb")) return;
    if (el._orb || el._orbTried) return;
    el._orbTried = true;
    if (!renderer()) return;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    el.appendChild(canvas);
    el.classList.add("orb-live");
    const o = { el, canvas, ctx, visible: true, px: 0, t: Math.random() * 20, act: ACT[el.dataset.orbState] || ACT.idle };
    el._orb = o;
    orbs.add(o);
    size(o, el.getBoundingClientRect().width || 28);
    if (ro) ro.observe(el);
    if (io) io.observe(el);
    kick();
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    let any = false;
    orbs.forEach((o) => {
      if (!o.el.isConnected) { orbs.delete(o); if (io) io.unobserve(o.el); if (ro) ro.unobserve(o.el); return; }
      if (!o.visible) return;
      any = true;
      const state = o.el.dataset.orbState, target = ACT[state] || ACT.idle;
      o.act += (target - o.act) * (1 - Math.pow(0.1, dt / 0.6));
      o.t += dt * (0.32 + o.act * 0.95) * (state === "live" ? 1.7 : 1);
      paint(o);
    });
    if (any && !reduced && R) requestAnimationFrame(frame);
    else { running = false; last = 0; }
  }

  function kick() {
    if (reduced || running || document.hidden || !R) return;
    running = true;
    requestAnimationFrame(frame);
  }

  function scan(root) {
    (root || document).querySelectorAll("[data-orb]").forEach(mount);
  }

  new MutationObserver((ms) => {
    for (const m of ms) for (const n of m.addedNodes) {
      if (n.nodeType !== 1) continue;
      if (n.matches("[data-orb]")) mount(n);
      if (n.querySelector("[data-orb]")) scan(n);
    }
    kick();
  }).observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener("visibilitychange", kick);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => scan());
  else scan();

  window.BarryOrb = { mount, scan, tones: Object.keys(TONES) };
})();
