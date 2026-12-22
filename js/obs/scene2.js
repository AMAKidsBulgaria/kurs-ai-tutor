/* Новата стая на обсерваторията – стил А (9.12.2026, за AI тутора: водачите Зори и Зорко).
   САМО ИЗГЛЕД, като js/obs/scene.js: получава модела (портала, репликата, водача) и обработчиците (mission / abacus / games / map) от js/obs/app.js.
   Стаята е на слоеве: фон (bg_land / bg_port) + предметите-бутони като отделни картинки (телескоп → игри, глобус → картата, абакус, сандък → съкровищата).
   Предметите не плават: живеят с отблясък и искри; докосване → повдигане, светване, звън. Без курсор: предметите светват сами един след друг.
   Водачът: видео в платно със светлината на стаята (топло отдясно, хладно отляво, по-тъмно към пода) + сянка; в покой – безкраен цикъл (начало = край),
   първо влизане – представяне (видео с глас и движеща се уста), после преход към спокойната поза и цикъла. Правилата: memory guide-video-lessons.
   Намалено движение (html.o-calm / o-still / prefers-reduced-motion): без отблясъци, искри и приближаване; водачът стои (картинка), представянето – само глас и надпис.
   mount(host, model, handlers) → { ui, unmount, say, ... }; при грешка хвърля – app.js показва стария начален екран. */
(function () {
  const A = "assets/img/obs/room2/", V = "assets/video/guides/";
  const ICON = { tele: '<path d="M3 13l13-6 2 4-13 6z"/><path d="M9 16l-3 5M10 15.5l3 5.5"/>', globe: '<circle cx="12" cy="11" r="7"/><path d="M8 9l3 3 4-2 1 4M12 18v3M8 21h8"/>',
    abac: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v16M12 4v16M16 4v16"/>', chest: '<path d="M4 10h16v9H4zM4 10a8 5 0 0 1 16 0"/><path d="M11 12h2v3h-2z"/>' };
  const NAME = { tele: "Игри", globe: "Звездна карта", abac: "Абакус", chest: "Съкровища" }, ARIA = { tele: "Телескоп – игри", globe: "Глобус – звездната карта", abac: "Абакус – свободна тренировка", chest: "Сандък – съкровищата" };
  const SZ = { tele: 485 / 700, globe: 483 / 700, abac: 700 / 593, chest: 699 / 700 };
  const ROOMS = {
    land: { w: 1536, h: 1024, bg: "bg_land.webp", win: { x: 744, y: 286, r: 202 }, g: [900, 990, 370], view: [50, 1010],
      o: { tele: [215, 830, 540], globe: [600, 850, 340], abac: [1185, 780, 290], chest: [1370, 945, 280] } },
    // изправен екран: два реда предмети под табелата на мисията (тя е под прозореца), водачът – долу в средата
    port: { w: 1024, h: 1536, bg: "bg_port.webp", win: { x: 512, y: 450, r: 229 }, g: [520, 1525, 370], view: [0, 1536],
      o: { tele: [255, 1170, 370], globe: [310, 1480, 230], abac: [765, 1150, 215], chest: [770, 1470, 205] } } };
  // картинката на водача в кадъра на видеото (героят е 703 от 900 px висок, 79 px празно долу) – за спокойната поза без видео
  const ST = { zori: "left:16.5%;width:66.9%", zorko: "left:26.2%;width:47.6%" };
  const TEXT = { zori: "Здравей! Аз съм Зори, пазителката на тази обсерватория. Всяка вечер тук палим звезди в небето, като смятаме заедно. Докосни прозореца, там те чака днешното приключение. С телескопа ще играем игри, а на абакуса ще се упражняваш. Хайде, да тръгваме!",
    zorko: "Здравей! Аз съм Зорко, пазителят на тази обсерватория. Всяка вечер тук палим звезди в небето, като смятаме заедно. Докосни прозореца, там те чака днешното приключение. С телескопа ще играем игри, а на абакуса ще се упражняваш. Хайде, да тръгваме!" };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  function mount(host, model, H) {
    const root = document.documentElement, reduced = () => root.classList.contains("o-calm") || root.classList.contains("o-still") || matchMedia("(prefers-reduced-motion: reduce)").matches;
    const G = model.gid === "zorko" ? "zorko" : "zori", EXT = /Apple/.test(navigator.vendor || "") ? "mov" : "webm", pm = model.portal;
    host.innerHTML = `<div class="s2-v"><div class="s2-w"></div></div><div class="os-ui s2-ui">
      <button class="os-mission s2-mis" type="button" aria-label="${esc(pm.aria)}"><i aria-hidden="true">${pm.icon}</i><span class="s2-mt"><b>${esc(pm.cta)}</b></span></button>
      <div class="os-bub" role="status" aria-live="polite" hidden></div></div>`;
    const vEl = host.querySelector(".s2-v"), w = host.querySelector(".s2-w"), ui = host.querySelector(".s2-ui"), $ = (s) => host.querySelector(s);
    let dead = false, busy = false, R = null, sc = 1, seq = 0, touched = 0, invI = 0; const timers = [], later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };
    // ---- стаята ----
    function build() { const k = innerHeight > innerWidth * 1.05 ? "port" : "land"; if (R === ROOMS[k]) return place(); R = ROOMS[k];
      const [gx, gb, gh] = R.g, vh = gh * 900 / 703, vw = vh * 674 / 900;
      w.innerHTML = `<img class="s2-bg" src="${A + R.bg}" width="${R.w}" height="${R.h}" alt="">
        <button class="s2-win os-portal" type="button" aria-label="${esc(pm.aria)}" style="left:${R.win.x - R.win.r}px;top:${R.win.y - R.win.r}px;width:${R.win.r * 2}px;height:${R.win.r * 2}px"><span class="os-win">${pm.svg || ""}<span class="o-glass"></span></span></button>
        <canvas class="s2-sky" width="${R.w}" height="${R.h}"></canvas>
        ${Object.entries(R.o).map(([id, [x, b, h]]) => `<button class="s2-o ${id}" data-k="${id}" type="button" aria-label="${ARIA[id]}" style="--m:url(${A + id}.webp);left:${x}px;top:${b - h}px;height:${h}px;width:${Math.round(h * SZ[id])}px"><span class="s2-in"><img src="${A + id}.webp" alt=""></span><span class="s2-tag"><i><svg viewBox="0 0 24 24">${ICON[id]}</svg></i><b>${NAME[id]}</b></span></button>`).join("")}
        <button class="s2-g" type="button" aria-label="${G === "zorko" ? "Зорко" : "Зори"} – чуй отново" style="left:${gx - vw / 2}px;top:${gb - vh * 821 / 900}px;width:${vw}px;height:${vh}px"><canvas class="cv" width="674" height="900"></canvas>
          <img class="st" src="assets/img/guides/${G}/z_rest.webp" alt="" style="${ST[G]}"><img class="bl" src="assets/img/guides/${G}/z_rest_blink.webp" alt="" style="${ST[G]}">
          <video class="v0" muted playsinline loop preload="auto"></video><video class="v1" playsinline preload="auto"></video><video class="v2" muted playsinline preload="auto"></video></button>
        <canvas class="s2-dust" width="${R.w}" height="${R.h}"></canvas>`;
      if (pm.star != null) { const g = w.querySelector(`.os-win .o-star[data-n="${pm.star}"]`); if (g) g.classList.add("os-target"); }
      w.querySelectorAll(".s2-o").forEach(o => o.addEventListener("click", () => activate(o.dataset.k)));
      w.querySelector(".s2-win").addEventListener("click", () => activate("mission"));
      w.querySelector(".s2-g").addEventListener("click", () => { if (busy) return; hop(); chime(); if (model.line) say(model.line); });
      place(); if (!reduced() && !playing) later(startLoop, 600); }
    // подредба: прозорецът и надписите долу винаги се виждат; по-широкият екран – размито продължение на стаята отстрани
    function place() { const [top, bot] = R.view, need = bot - top, W = innerWidth, Hh = innerHeight;
      sc = Math.min(Math.max(W / R.w, Hh / R.h), Hh / need); if (R === ROOMS.port) sc = Math.min(sc, Math.min(W / R.w, Hh / R.h) * 1.25);
      const ox = (W - R.w * sc) / 2; let oy = Hh / 2 - (top + bot) / 2 * sc; oy = Math.min(Math.max(oy, Hh - R.h * sc), 0); if (R.h * sc < Hh) oy = (Hh - R.h * sc) / 2;
      w.style.width = R.w + "px"; w.style.height = R.h + "px"; w.style.transform = `translate(${ox}px,${oy}px) scale(${sc})`; w._t = { ox, oy, sc };
      host.style.setProperty("--k", (1 / sc).toFixed(2)); vEl.style.setProperty("--bg", `url(${A + R.bg})`);
      // лентата на мисията – само „Продължи“ (стаята е за AI тутора; подробностите – за екранния четец); закачена на долния ръб на прозореца (прозорецът е големият бутон); небето остава чисто
      const m = $(".os-mission"); if (m) { m.style.left = ox + R.win.x * sc + "px"; m.style.top = oy + (R.win.y + R.win.r * .93) * sc - (m.offsetHeight || 60) / 2 + "px"; m.style.bottom = "auto"; } }
    // ---- водачът: картинка → цикъл в покой; представяне → преход → цикъл ----
    let playing = false;
    const gEl = () => w.querySelector(".s2-g"), vid = (c) => gEl() && gEl().querySelector(c);
    function startLoop() { const g = gEl(); if (!g || dead || reduced()) return; const v0 = vid(".v0"); if (!v0.src) v0.src = `${V}${G}_loop.${EXT}`; v0.onplaying = () => g.classList.add("loop"); v0.play().catch(() => {}); }
    function stopLoop() { const g = gEl(); if (!g) return; vid(".v0").pause(); g.classList.remove("loop"); }
    function intro() { const g = gEl(), my = ++seq; if (!g) return; const v1 = vid(".v1"), v2 = vid(".v2");
      say(TEXT[G], 19000); playing = true; stopLoop();
      fetch(`${V}${G}_intro.cues.json`).then(r => r.json()).catch(() => null).then(cues => { if (dead || my !== seq) return;
        v2.src = `${V}${G}_back.${EXT}`; v2.load(); v1.src = `${V}${G}_intro.${EXT}`; v1.muted = false;
        v1.onplaying = () => { if (my !== seq) return; v1.onplaying = null; g.classList.add("vid");
          if (cues) { later(() => ping("win", 2200), cues.sky * 1000); later(() => ping("win", (cues.tele - cues.win) * 1000), cues.win * 1000 - 100); later(() => ping("tele", (cues.abac - cues.tele) * 1000), cues.tele * 1000 - 100); later(() => ping("abac", (cues.go - cues.abac) * 1000), cues.abac * 1000 - 100); } };
        v1.onended = () => { v1.pause(); g.classList.remove("vid"); playing = false;
          if (v2.readyState >= 2 && !reduced()) { g.classList.add("back"); v2.currentTime = 0; v2.play().catch(() => {}); v2.onended = () => { g.classList.remove("back"); startLoop(); }; } else startLoop(); };
        v1.onerror = () => { g.classList.remove("vid"); playing = false; startLoop(); if (model.voice) model.voice(TEXT[G]); };
        // браузърът не пуска звук без докосване – тогава представянето тръгва при първото докосване
        v1.play().catch(() => { const go = () => { host.removeEventListener("pointerdown", go, true); v1.play().catch(() => v1.onerror()); }; host.addEventListener("pointerdown", go, true); }); }); }
    let blinkT = 0; function blink() { if (dead) return; const g = gEl(); if (g && !g.classList.contains("vid") && !g.classList.contains("loop")) { g.classList.add("blink"); later(() => g.classList.remove("blink"), 130); } later(blink, 3000 + Math.random() * 3500); }
    function hop() { const g = gEl(); if (g && !reduced()) g.animate([{ translate: "0 0" }, { translate: "0 -14px" }, { translate: "0 0" }], { duration: 420, easing: "cubic-bezier(.3,1.5,.5,1)" }); }
    // ---- предметите ----
    function ping(k, ms) { const e = k === "win" ? w.querySelector(".s2-win") : w.querySelector(`.s2-o.${k}`); if (!e) return; e.classList.add("hot"); later(() => e.classList.remove("hot"), ms || 900); }
    host.addEventListener("pointerdown", (e) => { touched = Date.now(); const o = e.target.closest(".s2-o"); if (o) { o.classList.add("hot"); later(() => o.classList.remove("hot"), 450); } });
    function invite() { if (dead) return; if (!busy && !playing && Date.now() - touched > 8000 && !document.hidden && !reduced()) ping(["tele", "globe", "abac", "chest"][invI++ % 4], 900); later(invite, 2600); }
    let actx = null; function chime() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const t = actx.currentTime;
      [880, 1320].forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(), t1 = t + i * .07; o.frequency.value = f; g.gain.setValueAtTime(0, t1); g.gain.linearRampToValueAtTime(.06, t1 + .01); g.gain.exponentialRampToValueAtTime(.0001, t1 + .4); o.connect(g).connect(actx.destination); o.start(t1); o.stop(t1 + .45); }); } catch (e) {} }
    // на тесен екран дългата реплика само се чува (без балон)
    let bubT = null; function say(text, ms) { const b = $(".os-bub"); if (!b || !text) return; if (R === ROOMS.port && text.length > 90) return; clearTimeout(bubT); b.textContent = text; b.hidden = false; bubT = later(() => { b.hidden = true; }, ms || Math.max(6000, 2500 + text.length * 80)); }
    // докосване: предметът подскача и звъни; камерата приближава; после – екранът (сцената се освобождава)
    function activate(k) { if (busy || dead) return; seq++; const calm = reduced(); chime();
      if (k === "chest") { const o = w.querySelector(".s2-o.chest"); o.classList.remove("press"); void o.offsetWidth; o.classList.add("press");
        if (H.treasure) { busy = true; later(() => { unmount(); H.treasure(); }, 350); } else say("Тук ще пазим съкровищата, които намериш по пътя!"); return; }
      busy = true; const go = { tele: H.games, globe: H.map, abac: H.abacus, mission: H.mission }[k]; if (!go) { busy = false; return; }
      const e = k === "mission" ? w.querySelector(".s2-win") : w.querySelector(`.s2-o.${k}`); if (e) { e.classList.add("hot", "press"); }
      ui.classList.add("s2-leave");
      if (calm) { later(() => { unmount(); go(); }, 150); return; }
      const t = w._t, r = e.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, z = 1.8;
      w.style.transition = "transform .55s cubic-bezier(.5,0,.3,1), opacity .55s"; w.style.transform = `translate(${innerWidth / 2 - (cx - t.ox) * z}px,${innerHeight / 2 - (cy - t.oy) * z}px) scale(${t.sc * z})`; w.style.opacity = k === "mission" ? ".2" : ".6";
      later(() => { unmount(); go(); }, 560); }
    $(".os-mission").addEventListener("click", () => activate("mission"));
    // ---- живот: небе в прозореца, искри от глобуса и сандъка, прах в светлината, водачът в платното ----
    const stars = Array.from({ length: 40 }, () => ({ a: Math.random() * 6.28, d: Math.sqrt(Math.random()), p: Math.random() * 6, s: .6 + Math.random() * 1.6 })), sparks = [], t0 = performance.now(); let shoot = null, raf = 0, sparkT = 0;
    const motes = Array.from({ length: 30 }, () => ({ x: Math.random(), y: Math.random(), v: .05 + Math.random() * .1, p: Math.random() * 6 }));
    function spark(id) { const o = R.o[id]; if (!o) return; const [x, b, h] = o; if (id === "chest") sparks.push({ x: x + (Math.random() - .5) * h * .5, y: b - h * .62, vx: (Math.random() - .5) * .3, vy: -(.3 + Math.random() * .5), life: 1, r: 3 + Math.random() * 4 });
      else sparks.push({ x: x + (Math.random() - .5) * h * .45, y: b - h * (.55 + Math.random() * .35), vx: 0, vy: 0, life: 1, r: 2.5 + Math.random() * 3 }); }
    function frame(now) { if (dead) return; raf = requestAnimationFrame(frame); if (!R) return; const t = (now - t0) / 1000, calm = reduced();
      if (!calm && now - sparkT > 380) { sparkT = now; if (Math.random() < .7) spark("chest"); if (Math.random() < .6) spark("globe"); }
      const sk = w.querySelector(".s2-sky"); if (sk) { const c = sk.getContext("2d"), W = R.win; c.clearRect(0, 0, R.w, R.h); if (!calm) { c.save(); c.beginPath(); c.arc(W.x, W.y, W.r * .92, 0, 6.283); c.clip();
        stars.forEach(s => { const x = W.x + Math.cos(s.a) * s.d * W.r, y = W.y + Math.sin(s.a) * s.d * W.r, a = .3 + .7 * Math.max(0, Math.sin(t * s.s + s.p)); c.globalAlpha = a * .8; c.fillStyle = "#fff"; c.beginPath(); c.arc(x, y, 1.2 + a * 1.3, 0, 6.283); c.fill(); });
        if (!shoot && Math.random() < .004) shoot = { t: 0, x: W.x - W.r * .8 + Math.random() * W.r, y: W.y - W.r * .7 + Math.random() * W.r * .4 };
        if (shoot) { shoot.t += .02; const L = W.r * .7, x = shoot.x + shoot.t * L, y = shoot.y + shoot.t * L * .45, g = c.createLinearGradient(x - 60, y - 27, x, y); g.addColorStop(0, "#fff0"); g.addColorStop(1, "#fffd"); c.globalAlpha = Math.sin(shoot.t * Math.PI); c.strokeStyle = g; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 60, y - 27); c.lineTo(x, y); c.stroke(); if (shoot.t >= 1) shoot = null; }
        c.restore(); } }
      const g = gEl(), cv = g && g.querySelector(".cv"); if (cv) { const c = cv.getContext("2d"), W = cv.width, Hc = cv.height, v0 = vid(".v0"), v1 = vid(".v1"), v2 = vid(".v2"), st = vid(".st"), bl = vid(".bl");
        c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, W, Hc);
        if (g.classList.contains("vid") && v1.readyState >= 2) c.drawImage(v1, 0, 0, W, Hc); else if (g.classList.contains("back") && v2.readyState >= 2) c.drawImage(v2, 0, 0, W, Hc);
        else if (g.classList.contains("loop") && v0.readyState >= 2) c.drawImage(v0, 0, 0, W, Hc);
        else { const im = g.classList.contains("blink") && bl.complete && bl.naturalWidth ? bl : st; if (im.complete && im.naturalWidth) { const r = st.getBoundingClientRect(), q = g.getBoundingClientRect(), k = W / (q.width || 1); c.drawImage(im, (r.left - q.left) * k, (r.top - q.top) * k, r.width * k, r.height * k); } }
        c.globalCompositeOperation = "source-atop"; let gr = c.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, "rgba(40,40,120,.30)"); gr.addColorStop(.5, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(255,160,70,.22)"); c.fillStyle = gr; c.fillRect(0, 0, W, Hc);
        gr = c.createLinearGradient(0, Hc * .55, 0, Hc * .92); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(25,12,20,.35)"); c.fillStyle = gr; c.fillRect(0, 0, W, Hc); c.globalCompositeOperation = "source-over"; }
      const du = w.querySelector(".s2-dust"); if (du) { const c = du.getContext("2d"); c.clearRect(0, 0, R.w, R.h); if (calm) return;
        for (let i = sparks.length - 1; i >= 0; i--) { const p = sparks[i]; p.x += p.vx; p.y += p.vy; p.life -= .012; if (p.life <= 0) { sparks.splice(i, 1); continue; } const a = Math.sin(p.life * Math.PI), gr = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.2); gr.addColorStop(0, `rgba(255,246,210,${a})`); gr.addColorStop(1, "rgba(255,210,110,0)"); c.fillStyle = gr; c.fillRect(p.x - p.r * 2.2, p.y - p.r * 2.2, p.r * 4.4, p.r * 4.4); }
        motes.forEach(m => { m.y -= m.v / 600; if (m.y < .15) { m.y = .95; m.x = Math.random(); } const x = (m.x + Math.sin(t * .5 + m.p) * .01) * R.w, y = m.y * R.h, a = .25 + .25 * Math.sin(t * 1.3 + m.p), gr = c.createRadialGradient(x, y, 0, x, y, 7); gr.addColorStop(0, `rgba(255,220,160,${a})`); gr.addColorStop(1, "rgba(255,220,160,0)"); c.fillStyle = gr; c.fillRect(x - 7, y - 7, 14, 14); }); } }
    const onResize = () => { if (!dead && !busy) build(); }, vv = window.visualViewport;
    window.addEventListener("resize", onResize); if (vv) vv.addEventListener("resize", onResize);
    function unmount() { if (dead) return; dead = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); window.removeEventListener("resize", onResize); if (vv) vv.removeEventListener("resize", onResize);
      host.querySelectorAll("video").forEach(v => { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {} }); }
    build(); raf = requestAnimationFrame(frame); later(blink, 2500);
    // влизане: първо – представяне; завръщане със светнала звезда – прозорецът светва; иначе – обичайната реплика
    later(() => { if (dead) return; if (model.intro) intro(); else if (model.back && model.back.ignite) { ping("win", 2600); chime(); say(model.line); if (model.voice) model.voice(model.line); } else if (model.line) { say(model.line); if (model.back && model.voice) model.voice(model.line); } }, 700);
    if (!model.quiet) later(invite, model.intro ? 22000 : 4000);
    return { ui, unmount, say, layout: () => build(), activate, addItem() {}, items: [], get alive() { return !dead; }, get blinking() { const g = gEl(); return !!(g && g.classList.contains("blink")); }, get waving() { return playing; }, ping, get busy() { return busy; } };
  }
  window.ObsScene2 = { mount };
})();
