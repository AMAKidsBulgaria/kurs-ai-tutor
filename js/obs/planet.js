/* Планетата на модула (AI тутор, 9.12.2026): след прозореца на стаята детето пристига на планетата на текущия модул.
   По пътеката има по един звезден фенер за всеки урок от модула (светлината е от P.b: 0 угаснал, 1–2 мъждука, 3 свети); звездното приятелче стои до фенера на днешния урок.
   САМО ИЗГЛЕД: не чете и не пише прогрес. app.js подава готовите данни и действията go() (урокът) и home() (стаята).
   show(host, { reg, title, img, path: { land, port }, lamp: { off, on }, buddy: { still, idle }, lessons: [{ n, b, night }], cur, ignite: { n, from, to }, arrive, buddy, line, say(text) → Promise, go(), home(), reduced }) → { unmount } */
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const LAMP = (o) => `<img class="op-off" src="${o.lamp.off}" alt="" draggable="false"><img class="op-on" src="${o.lamp.on}" alt="" draggable="false">`;
  // пътеката е начупена линия (0–1 от картината); фенерите се нареждат по нея на равни разстояния – колкото уроци има модулът
  function along(line, n, W, H) { const q = line.map(p => [p[0] * W, p[1] * H]), d = [0]; for (let i = 1; i < q.length; i++) d.push(d[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    const L = d[d.length - 1], out = []; for (let k = 0; k < n; k++) { const t = n > 1 ? k / (n - 1) * L : 0; let i = 1; while (i < d.length - 1 && d[i] < t) i++; const f = (t - d[i - 1]) / ((d[i] - d[i - 1]) || 1);
      out.push([(q[i - 1][0] + (q[i][0] - q[i - 1][0]) * f) / W, (q[i - 1][1] + (q[i][1] - q[i - 1][1]) * f) / H]); } return out; }
  function show(host, o) {
    let dead = false, busy = false, sc = 1, ox = 0, oy = 0, raf = 0;
    const timers = [], later = (fn, ms) => { const t = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(t); return t; };
    const port = () => innerHeight > innerWidth * 1.05, R = () => port() && o.img.port ? "port" : "land";
    const L = o.lessons, ci = Math.max(0, L.findIndex(l => l.n === o.cur)), ig = o.ignite && L.findIndex(l => l.n === o.ignite.n);
    const lit = () => L.filter(l => l.b >= 3).length, done = L.every(l => l.b >= 3);
    host.className = "o-scr op" + (o.reduced ? " op-calm" : "") + (o.arrive ? " op-arr" : "");
    host.innerHTML = `<div class="op-v" style="--bg:url('${new URL(o.img.land, location.href).href}')"><canvas class="op-sky" aria-hidden="true"></canvas><div class="op-w"><img class="op-bg" alt="" draggable="false"><video class="op-bgv" muted playsinline loop preload="auto" aria-hidden="true"></video>${(o.spots ? "<div class=\"op-spots\"></div>" : "")}
        <svg class="op-trail" aria-hidden="true"><polyline class="op-tr0"/><polyline class="op-tr1"/></svg>
        ${L.map((l, i) => `<button class="op-l s${l.b >= 3 ? 3 : l.b > 0 ? 1 : 0}${l.night ? " night" : ""}${i === ci && !done ? " cur" : ""}" type="button" data-i="${i}" aria-label="Урок ${l.n}${l.b >= 3 ? ", свети" : ""}"><i class="op-glow"></i>${LAMP(o)}</button>`).join("")}
        <div class="op-b" aria-hidden="true"><img src="${o.buddy.still}" alt="" draggable="false">${o.buddy.idle ? `<video class="op-bv" muted playsinline loop autoplay preload="auto">${o.buddy.idle.map(x => `<source src="${x[0]}" type="${x[1]}">`).join("")}</video>` : ""}</div></div></div>
      <div class="op-ui"><header class="op-head"><button class="op-home" type="button" aria-label="Към обсерваторията">⌂</button><div class="op-title"><b>${esc(o.title)}</b><small>${esc(o.sub || "")}</small></div>
        <div class="op-count" aria-label="${lit()} от ${L.length} фенера светят"><i>★</i><b>${lit()}</b><span>/ ${L.length}</span></div></header>
        <div class="op-bub" role="status" aria-live="polite" hidden></div>
        <button class="os-mission s2-mis op-go" type="button"${done ? " hidden" : ""}><i aria-hidden="true">▶</i><span class="s2-mt"><b>Към урока</b></span></button></div>`;
    const $ = (s) => host.querySelector(s), $$ = (s) => [...host.querySelectorAll(s)], w = $(".op-w"), bg = $(".op-bg"), bud = $(".op-b"), bub = $(".op-bub");
    const PC = {}, P0 = () => PC[R() + IW] || (PC[R() + IW] = along(o.path[R()] || o.path.land, L.length, IW, IH)), IMG = () => o.img[R()] || o.img.land;
    let IW = 1536, IH = 1024, U = 1, DP = [], NV = [], budAt = o.ignite && ig >= 0 ? ig : ci;
    function layout() { if (dead) return; const vw = host.clientWidth || innerWidth, vh = host.clientHeight || innerHeight, p = P0(), top = 70, bot = 96;
      const xs = p.map(q => q[0] * IW), ys = p.map(q => q[1] * IH), bx0 = Math.min(...xs) - 190, bx1 = Math.max(...xs) + 90, by0 = Math.min(...ys) - 190, by1 = Math.max(...ys) + 40;
      sc = Math.max(vw / IW, vh / IH); sc = Math.min(sc, vw / (bx1 - bx0), (vh - top - bot) / (by1 - by0)); sc = Math.max(sc, Math.min(vw / IW, vh / IH));
      const cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2; ox = vw / 2 - cx * sc; oy = top + (vh - top - bot) / 2 - cy * sc;
      ox = Math.min(0, Math.max(vw - IW * sc, ox)); if (IW * sc < vw) ox = (vw - IW * sc) / 2; oy = Math.min(0, Math.max(vh - IH * sc, oy)); if (IH * sc < vh) oy = (vh - IH * sc) / 2;
      w.style.width = IW + "px"; w.style.height = IH + "px"; U = Math.max(IW / 1536, 30 / (64 * sc)); w.style.setProperty("--u", U); w.style.transform = `translate(${ox}px,${oy}px) scale(${sc})`;
      const bgw = $(".op-bgv"); bgw.style.width = IW + "px"; bgw.style.height = IH + "px"; const spb = $(".op-spots"); if (spb) { spb.style.width = IW + "px"; spb.style.height = IH + "px"; } const tr = $(".op-trail"); tr.setAttribute("viewBox", `0 0 ${IW} ${IH}`); tr.style.width = IW + "px"; tr.style.height = IH + "px";
      const pts = p.map(q => `${q[0] * IW},${q[1] * IH - 8}`); $(".op-tr0").setAttribute("points", pts.join(" "));
      // перспектива: по-далечните фенери са по-малки; всеки стои на ръба на пътеката откъм зрителя (не върху нея)
      const y0 = Math.min(...ys), y1 = Math.max(...ys); DP = p.map(q => .62 + .38 * (q[1] * IH - y0) / ((y1 - y0) || 1));
      $$(".op-l").forEach((b, i) => { const a = p[Math.max(0, i - 1)], z = p[Math.min(p.length - 1, i + 1)]; let nx = -(z[1] - a[1]) * IH, ny = (z[0] - a[0]) * IW; const m = Math.hypot(nx, ny) || 1; nx /= m; ny /= m; if (ny < 0 || (Math.abs(ny) < .2 && nx < 0)) { nx = -nx; ny = -ny; }
        NV[i] = [nx, ny]; const off = 46 * U * DP[i]; b.style.setProperty("--d", DP[i]); b.style.left = p[i][0] * IW + nx * off + "px"; b.style.top = p[i][1] * IH + ny * off + "px"; b.style.zIndex = Math.round(p[i][1] * 100); });
      trail(); place(budAt, true); }
    function trail(k) { const p = P0(), n = k == null ? L.filter(l => l.b >= 3).length : k; const t1 = $(".op-tr1"); t1.setAttribute("points", p.slice(0, Math.max(0, n)).map(q => `${q[0] * IW},${q[1] * IH - 8}`).join(" ")); }
    function place(i, now) { const p = P0()[Math.max(0, Math.min(L.length - 1, i))]; bud.style.transition = now ? "none" : ""; bud.style.setProperty("--d", DP[Math.max(0, Math.min(L.length - 1, i))] || 1); const k = Math.max(0, Math.min(L.length - 1, i)), n = NV[k] || [0, 0], off = 40 * U * (DP[k] || 1); bud.style.left = p[0] * IW - n[0] * off + "px"; bud.style.top = p[1] * IH - n[1] * off + "px"; bud.style.zIndex = Math.round(p[1] * 100) - 1; }
    // живата планета: видео-цикъл точно върху картината (същото кадриране); картината остава отдолу, докато видеото тръгне
    const bgv = $(".op-bgv"), VID = () => o.video && (o.video[R()] || null);
    function vidSet() { host.classList.remove("op-live"); const v = VID(); if (!v || o.reduced) { bgv.removeAttribute("src"); return; } bgv.src = v; bgv.addEventListener("playing", () => host.classList.add("op-live"), { once: true }); bgv.play().catch(() => {}); }
    // докосване на жителите и предметите: зайчето писука, къщичката светва, кристалът звъни (без да мести екрана)
    function spots() { const box = $(".op-spots"); if (!box) return; const sp = o.spots[R()] || []; box.innerHTML = sp.map((s, i) => `<button class="op-s ${s[2]}" type="button" data-i="${i}" aria-label="${{ bunny: "Зайче", house: "Къщичка", crystal: "Кристал" }[s[2]] || ""}" style="left:${s[0] * 100}%;top:${s[1] * 100}%"></button>`).join("");
      box.querySelectorAll(".op-s").forEach(b => b.addEventListener("click", (e) => { e.stopPropagation(); const k = sp[+b.dataset.i][2]; b.classList.remove("hit"); void b.offsetWidth; b.classList.add("hit");
        snd(k); const r = b.getBoundingClientRect(); if (window.ObsJuice && !o.reduced) ObsJuice.burst(r.left + r.width / 2, r.top + r.height / 2); if (k === "bunny") cheer(); })); }
    bg.onload = () => { IW = bg.naturalWidth || IW; IH = bg.naturalHeight || IH; layout(); spots(); }; bg.src = IMG(); vidSet();
    let lastR = R(); const onResize = () => { if (R() !== lastR) { lastR = R(); bg.src = IMG(); vidSet(); $(".op-v").style.setProperty("--bg", `url('${new URL(IMG(), location.href).href}')`); } else layout(); }; addEventListener("resize", onResize);
    layout();
    // небето: тихо премигване на звезди и от време на време падаща звезда (без при намалено движение)
    const cv = $(".op-sky"), g = cv.getContext("2d"), tw = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random() * .7, p: Math.random() * 6, s: .6 + Math.random() * 1.6 })); let shoot = null, lastShoot = 0;
    function sky(t) { if (dead) return; const d = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== W * d) { cv.width = W * d; cv.height = H * d; } g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
      tw.forEach(s => { const a = .25 + .55 * Math.max(0, Math.sin(t / 900 + s.p)); g.globalAlpha = a; g.fillStyle = "#fff6d8"; g.beginPath(); g.arc(s.x * W, s.y * H, s.s, 0, 6.283); g.fill(); });
      if (!shoot && t - lastShoot > 7000 && Math.random() < .01) { shoot = { x: Math.random() * W * .7, y: Math.random() * H * .25, t0: t }; lastShoot = t; }
      if (shoot) { const k = (t - shoot.t0) / 900; if (k > 1) shoot = null; else { const x = shoot.x + k * 260, y = shoot.y + k * 110, gr = g.createLinearGradient(x - 90, y - 38, x, y); gr.addColorStop(0, "rgba(255,230,170,0)"); gr.addColorStop(1, "rgba(255,240,200,.9)");
        g.globalAlpha = 1 - k; g.strokeStyle = gr; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 90, y - 38); g.lineTo(x, y); g.stroke(); } }
      raf = requestAnimationFrame(sky); }
    if (!o.reduced) raf = requestAnimationFrame(sky);
    // звуци и тиха нощна музика (синтезирани): мек фон от акорд и редки звънчета; спира при излизане
    let ac = null, amb = null; const AC = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); } catch (e) {} return ac; };
    function snd(k) { const c = AC(); if (!c) return; const t = c.currentTime, n = (f, at, v, len, type) => { const x = c.createOscillator(), g = c.createGain(); x.type = type || "sine"; x.frequency.setValueAtTime(f, t + at); if (k === "bunny") x.frequency.exponentialRampToValueAtTime(f * 1.9, t + at + .12);
        g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(v, t + at + .01); g.gain.exponentialRampToValueAtTime(.0005, t + at + len); x.connect(g).connect(c.destination); x.start(t + at); x.stop(t + at + len + .05); };
      if (k === "bunny") { n(700, 0, .05, .15, "triangle"); n(900, .14, .04, .15, "triangle"); } else if (k === "house") { n(523.3, 0, .04, .8); n(659.3, .08, .035, .8); n(784, .16, .03, 1); } else { n(1568, 0, .03, 1.2); n(2093, .07, .025, 1.2); n(2637, .14, .02, 1.4); } }
    function ambient() { if (o.quiet || o.reduced || amb) return; const c = AC(); if (!c) return; const out = c.createGain(); out.gain.value = 0; out.connect(c.destination); out.gain.linearRampToValueAtTime(.05, c.currentTime + 3);
      const pad = [220, 277.2, 329.6, 440].map((f, i) => { const x = c.createOscillator(), g = c.createGain(), lf = c.createOscillator(), lg = c.createGain(); x.type = "sine"; x.frequency.value = f; g.gain.value = .18 / (i + 1);
        lf.frequency.value = .07 + i * .03; lg.gain.value = .08 / (i + 1); lf.connect(lg).connect(g.gain); x.connect(g).connect(out); x.start(); lf.start(); return [x, lf]; });
      const PN = [659.3, 740, 880, 987.8, 1108.7, 1318.5], tk = setInterval(() => { if (Math.random() < .55) { const t = c.currentTime, x = c.createOscillator(), g = c.createGain(); x.frequency.value = PN[Math.floor(Math.random() * PN.length)];
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + 2.2); x.connect(g).connect(out); x.start(t); x.stop(t + 2.3); } }, 1400);
      amb = { stop() { clearInterval(tk); try { out.gain.cancelScheduledValues(c.currentTime); out.gain.setValueAtTime(out.gain.value, c.currentTime); out.gain.linearRampToValueAtTime(0, c.currentTime + .5); setTimeout(() => pad.forEach(p => p.forEach(x => { try { x.stop(); } catch (e) {} })), 600); } catch (e) {} } }; }
    ambient(); host.addEventListener("pointerdown", ambient, { once: true });
    // балонът: репликата на водача (със звука, ако има запис)
    function talk(t) { if (!t) return Promise.resolve(); bub.textContent = t; bub.hidden = false; bub.classList.remove("on"); void bub.offsetWidth; bub.classList.add("on");
      return Promise.resolve(o.say ? o.say(t) : null).catch(() => {}).then(() => new Promise(r => later(r, 300))); }
    // приятелчето подскача до фенер i (по пътеката – през всеки фенер по средата)
    function hop(to) { return new Promise(res => { if (o.reduced || budAt === to) { budAt = to; place(to, true); return res(); }
      const step = () => { if (dead) return; budAt += to > budAt ? 1 : -1; bud.classList.remove("hop"); void bud.offsetWidth; bud.classList.add("hop"); place(budAt); if (budAt === to) later(res, 420); else later(step, 360); }; step(); }); }
    function lightUp(i, to) { const b = $$(".op-l")[i]; if (!b) return; L[i].b = to; b.classList.remove("s0", "s1", "s3"); b.classList.add("s" + (to >= 3 ? 3 : to > 0 ? 1 : 0), "flare"); later(() => b.classList.remove("flare"), 1400);
      if (window.ObsJuice) { const r = b.getBoundingClientRect(); ObsJuice.burst(r.left + r.width / 2, r.top + r.height * .2); }
      if (to >= 3) { trail(L.filter(l => l.b >= 3).length); const c = $(".op-count b"); if (c) { c.textContent = lit(); c.parentNode.classList.remove("pop"); void c.offsetWidth; c.parentNode.classList.add("pop"); } } }
    // към урока: приятелчето скача до днешния фенер, картината се приближава към него, после урокът
    function go() { if (busy || dead || done) return; busy = true; if (window.ObsJuice) ObsJuice.tap(); host.classList.add("op-leave");
      hop(ci).then(() => { const b = $$(".op-l")[ci]; if (b) b.classList.add("flare");
        if (o.reduced) return later(o.go, 200); const p = P0()[ci], k = 2.6, vw = host.clientWidth, vh = host.clientHeight;
        w.style.transition = "transform .7s cubic-bezier(.5,0,.75,0), filter .7s"; w.style.transform = `translate(${vw / 2 - p[0] * IW * sc * k}px,${vh * .55 - p[1] * IH * sc * k}px) scale(${sc * k})`; host.classList.add("op-zoom"); later(o.go, 650); }); }
    $(".op-go").addEventListener("click", go);
    $$(".op-l").forEach(b => b.addEventListener("click", () => { const i = +b.dataset.i; if (i === ci) return go(); b.classList.remove("nope"); void b.offsetWidth; b.classList.add("nope");
      if (i < ci || L[i].b >= 3) talk("Този фенер вече свети!"); else talk("До този фенер ще стигнем по-нататък."); }));
    // приятелчето „живее“: цикъл в покой (видео с прозрачност); при радост – видеото за радост, после пак покой. Без видео – картината с леко поклащане
    const bv = $(".op-bv"); if (bv && !o.reduced) { bv.addEventListener("playing", () => bud.classList.add("vid"), { once: true }); bv.play().catch(() => {}); }
    function cheer() { if (!bv || !o.buddy.cheer || o.reduced || !bud.classList.contains("vid")) { bud.classList.remove("hop"); void bud.offsetWidth; bud.classList.add("hop"); return; }
      const src = [...bv.querySelectorAll("source")].map(s => s.src), back = () => { bv.loop = true; bv.innerHTML = o.buddy.idle.map(x => `<source src="${x[0]}" type="${x[1]}">`).join(""); bv.load(); bv.play().catch(() => {}); };
      bv.loop = false; bv.innerHTML = o.buddy.cheer.map(x => `<source src="${x[0]}" type="${x[1]}">`).join(""); bv.load(); bv.play().catch(back); bv.onended = () => { bv.onended = null; if (!dead && src.length) back(); }; }
    bud.addEventListener("click", cheer);
    $(".op-home").addEventListener("click", () => { if (!busy) { busy = true; o.home(); } });
    // сценарият при влизане: пристигане на нова планета → (завръщане) фенерът светва → приятелчето отива до днешния фенер → репликата
    (async () => {
      if (o.arrive && !o.reduced) { await new Promise(r => later(r, 1500)); }
      if (o.ignite && ig >= 0) { await new Promise(r => later(r, o.reduced ? 100 : 700));
        const b = $$(".op-l")[ig]; if (window.ObsJuice && b && !o.reduced) await new Promise(r => ObsJuice.reward(bud, b, 0, r));
        lightUp(ig, o.ignite.to); cheer(); await talk(o.ignite.to >= 3 ? "Виж! Фенерът светна!" : "Фенерът започна да свети!"); }
      if (dead) return;
      if (done) { if (window.ObsJuice && !o.reduced) ObsJuice.finale($(".op-count"), 3); await talk("Всички фенери светят! Планетата грее!"); return; }
      await hop(ci); $$(".op-l")[ci] && $$(".op-l")[ci].classList.add("ready");
      await talk(o.line);
    })().catch(() => {});
    return { unmount() { dead = true; if (amb) amb.stop(); try { bgv.pause(); } catch (e) {} cancelAnimationFrame(raf); timers.forEach(clearTimeout); removeEventListener("resize", onResize); }, go };
  }
  window.ObsPlanet = { show };
})();
