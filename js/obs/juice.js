/* „Сочност“ на игрите в обсерваторията (9.12.2026): звезда, която лети до лентата с кръговете, искри, серия от верни отговори, финал.
   САМО ИЗГЛЕД И ЗВУК: не пипа състоянието на играта. Едно платно върху целия екран (pointer-events: none), без библиотеки.
   Намалено движение (html.o-calm / o-still или prefers-reduced-motion): без полет и искри – само звукът и звездата на място.
   ObsJuice.reward(fromEl, toEl, done) · .miss(el) · .finale(el) · .tap() · .reset() */
(function () {
  const R = document.documentElement;
  const calm = () => R.classList.contains("o-calm") || R.classList.contains("o-still") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cv = null, cx = null, parts = [], flights = [], raf = 0, dpr = 1;
  function canvas() {
    if (cv && cv.isConnected) return; cv = document.createElement("canvas"); cv.className = "o-juice"; cv.setAttribute("aria-hidden", "true"); document.body.appendChild(cv); cx = cv.getContext("2d"); size();
  }
  function size() { if (!cv) return; dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; }
  window.addEventListener("resize", size);
  // звезда с пет лъча (r – външен радиус)
  function star(x, y, r, rot, a, col) { cx.save(); cx.globalAlpha = a; cx.translate(x, y); cx.rotate(rot); cx.beginPath();
    for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * .45 : r, t = i * Math.PI / 5 - Math.PI / 2; cx.lineTo(Math.cos(t) * rr, Math.sin(t) * rr); }
    cx.closePath(); cx.fillStyle = col; cx.shadowColor = col; cx.shadowBlur = r * 1.6; cx.fill(); cx.restore(); }
  function dot(x, y, r, a, col) { cx.globalAlpha = a; const g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, "rgba(255,210,110,0)"); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 6.283); cx.fill(); }
  const COLS = ["#FFE7A3", "#F5C04A", "#FFF6DA", "#FFD27A", "#BFE0FF"];
  function loop(now) {
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, innerWidth, innerHeight);
    flights = flights.filter(f => { const t = Math.min(1, (now - f.t0) / f.dur), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const x = (1 - e) * (1 - e) * f.a.x + 2 * (1 - e) * e * f.c.x + e * e * f.b.x, y = (1 - e) * (1 - e) * f.a.y + 2 * (1 - e) * e * f.c.y + e * e * f.b.y;
      if (Math.random() < .9) parts.push({ x, y, vx: (Math.random() - .5) * .6, vy: (Math.random() - .5) * .6 + .2, life: 1, dec: .035, r: 6 + Math.random() * 5, kind: "dot", col: "#FFE7A3" });
      star(x, y, 13 + 7 * Math.sin(t * Math.PI), t * 6, 1, "#FFE38A");
      if (t >= 1) { f.done && f.done(); return false; } return true; });
    parts = parts.filter(p => { p.x += p.vx; p.y += p.vy; p.vy += p.g || 0; p.vx *= .985; p.life -= p.dec; if (p.life <= 0) return false;
      const a = Math.min(1, p.life * 1.6) * (p.tw ? .6 + .4 * Math.sin(now / 70 + p.tw) : 1);
      if (p.kind === "star") star(p.x, p.y, p.r, (p.rot += p.vr), a, p.col); else dot(p.x, p.y, p.r * (0.5 + p.life * .5), a, p.col); return true; });
    if (parts.length || flights.length) raf = requestAnimationFrame(loop); else { raf = 0; cx.clearRect(0, 0, innerWidth, innerHeight); }
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  function burst(x, y, n, power) { canvas();
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = power * (.4 + Math.random() * .8);
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - power * .25, g: .09, life: 1, dec: .012 + Math.random() * .012, r: 4 + Math.random() * 6, kind: Math.random() < .6 ? "star" : "dot", rot: Math.random() * 6, vr: (Math.random() - .5) * .25, col: COLS[i % COLS.length], tw: Math.random() * 6 }); }
    kick(); }
  const mid = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };

  // ---- звук: мек звънец (синус + тих обертон); серията качва тона по пентатоника ----
  let ac = null;
  function bell(f, at, vol, len) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); const t = ac.currentTime + (at || 0);
    [[1, 1], [2.01, .25], [3.02, .08]].forEach(([m, v]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = f * m;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((vol || .06) * v, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + (len || .6)); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + (len || .6) + .05); }); } catch (e) {} }
  const PENTA = [523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5];
  let streak = 0, lastK = -2;

  // верен отговор: звезда излита от отговора към кръга k в лентата; там – искри. done() – когато кацне (там се слага ★)
  function reward(fromEl, toEl, k, done) {
    streak = k === lastK + 1 ? streak + 1 : 1; lastK = k; const s = streak;
    bell(PENTA[Math.min(PENTA.length - 1, s + 1)], 0, .05); bell(PENTA[Math.min(PENTA.length - 1, s + 3)], .09, .04);
    if (calm() || !fromEl || !toEl) { done && done(); return s; }
    canvas(); const a = mid(fromEl), b = mid(toEl), c = { x: (a.x + b.x) / 2 + (b.x > a.x ? -60 : 60), y: Math.min(a.y, b.y) - 120 };
    burst(a.x, a.y, 10 + s * 3, 3 + s * .4);
    flights.push({ a, b, c, t0: performance.now(), dur: 650, done: () => { burst(b.x, b.y, 14 + s * 4, 2.2 + s * .3); bell(PENTA[Math.min(PENTA.length - 1, s + 4)], 0, .035, .9); done && done(); if (s >= 3) badge(toEl, s); } });
    kick(); return s; }
  // серия: „3 поред!“ – малък надпис над лентата, който изплува и изчезва
  function badge(el, s) { const r = el.getBoundingClientRect(), b = document.createElement("div"); b.className = "o-streak"; b.textContent = `${s} поред!`; b.style.left = r.left + r.width / 2 + "px"; b.style.top = r.bottom + 6 + "px";
    document.body.appendChild(b); setTimeout(() => b.remove(), 1500); }
  // грешка: мек нисък тон и леко поклащане – без наказание; серията се нулира
  function miss(el) { streak = 0; lastK = -2; bell(330, 0, .035, .35); bell(294, .12, .03, .45);
    if (el && !calm()) { el.classList.remove("o-wob"); void el.offsetWidth; el.classList.add("o-wob"); setTimeout(() => el.classList.remove("o-wob"), 600); } }
  // финал: дъжд от звезди над резултата и кратка мелодия (до ~1.4 с)
  function finale(el, stars) { const n = Math.max(1, stars || 1); [0, 2, 4, 5, 7].slice(0, 2 + n).forEach((i, j) => bell(PENTA[i], j * .13, .05, 1.1));
    if (calm()) return; canvas(); const c = el ? mid(el) : { x: innerWidth / 2, y: innerHeight / 3 };
    for (let w = 0; w < n + 1; w++) setTimeout(() => burst(c.x + (Math.random() - .5) * 220, c.y + (Math.random() - .5) * 80, 26, 4.2), w * 260);
    for (let i = 0; i < 30 * n; i++) parts.push({ x: Math.random() * innerWidth, y: -20 - Math.random() * 200, vx: (Math.random() - .5) * .8, vy: 1.4 + Math.random() * 2, g: .02, life: 1, dec: .005 + Math.random() * .004, r: 4 + Math.random() * 5, kind: "star", rot: Math.random() * 6, vr: (Math.random() - .5) * .1, col: COLS[i % COLS.length], tw: Math.random() * 6 });
    kick(); }
  function tap() { bell(1046.5, 0, .02, .12); }
  function reset() { streak = 0; lastK = -2; }
  window.ObsJuice = { reward, miss, finale, tap, reset, burst: (x, y) => burst(x, y, 16, 3), get streak() { return streak; } };
})();
