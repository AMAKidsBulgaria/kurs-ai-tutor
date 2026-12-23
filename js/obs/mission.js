/* Мисията в урока (AI тутор, 9.12.2026): задачите от урока поправят света на планетата.
   Всеки верен отговор (сам, без помощ) слага едно парче: дъска на моста, светнал прозорец, светещо кристално стъпало. Когато всичките са на място – зайчетата празнуват.
   САМО ИЗГЛЕД: урокът, примерите и записът на напредъка остават в js/obs/app.js и js/tutor/core.js. Грешката не наказва – мостът само леко се разклаща.
   mount(host, { scene: { off, W, H, focus: [x0, y0, x1, y1], pieces: [{ src, x, y, w, h }], cross }, filled, bunny: { still, hop, joy }, free() → {x, y, w, h}, reduced })
     → { reward(fromEl) → Promise<bool завършена>, miss(), celebrate() → Promise, place(), unmount(), get filled() } */
(function () {
  const calm = () => { const R = document.documentElement; return R.classList.contains("o-calm") || R.classList.contains("o-still") || matchMedia("(prefers-reduced-motion: reduce)").matches; };
  let ac = null;
  // звуците са синтезирани (без файлове): дървено „тук“ за дъска, звън за прозорец и кристал
  function tone(kind) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); const t = ac.currentTime;
      if (kind === "wood") { const o = ac.createOscillator(), g = ac.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(90, t + .12);
        g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .18); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .2);
        const b = ac.createBuffer(1, ac.sampleRate * .06, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
        const n = ac.createBufferSource(), f = ac.createBiquadFilter(), ng = ac.createGain(); n.buffer = b; f.type = "bandpass"; f.frequency.value = 900; ng.gain.value = .08; n.connect(f).connect(ng).connect(ac.destination); n.start(t); return; }
      const fr = kind === "glass" ? [1318.5, 1760, 2093] : [784, 1046.5, 1318.5];
      fr.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .06); g.gain.linearRampToValueAtTime(.035, t + i * .06 + .01); g.gain.exponentialRampToValueAtTime(.0005, t + i * .06 + .9);
        o.connect(g).connect(ac.destination); o.start(t + i * .06); o.stop(t + i * .06 + 1); }); } catch (e) {} }
  // камбанка (13.12.2026, „Цветята-камбанки“): един тон с обертонове и дълго затихване
  function chime(fr, vol) { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === "suspended") ac.resume(); const t = ac.currentTime;
      [[1, 1], [2.01, .35], [3.0, .15], [4.2, .06]].forEach(([m, g0]) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = "sine"; o.frequency.value = fr * m;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime((vol || .07) * g0, t + .008); g.gain.exponentialRampToValueAtTime(.0004, t + 1.8 / m + .4); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 2.4); }); } catch (e) {} }
  function mount(host, o) {
    const S = o.scene, N = S.pieces.length; let filled = Math.min(N, o.filled || 0), dead = false, sc = 1, ox = 0, oy = 0;
    const el = document.createElement("div"); el.className = "om"; el.setAttribute("aria-hidden", "true"); el.style.setProperty("--bg", `url('${new URL(S.off, location.href).href}')`);
    el.innerHTML = `<div class="om-w" style="width:${S.W}px;height:${S.H}px"><img class="om-off" src="${S.off}" alt="">
      ${S.pieces.map((p, i) => `<img class="om-p${i < filled ? " on" : ""}" src="${p.src}" alt="" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px">`).join("")}
      <div class="om-bn"></div></div>`;
    host.insertBefore(el, host.firstChild);
    const w = el.querySelector(".om-w"), P = [...el.querySelectorAll(".om-p")];
    // кадърът: сцената покрива екрана, а мястото на мисията (focus) влиза в свободната част (до работното поле / над него)
    let FR = null;
    function place() { if (dead) return; const vw = host.clientWidth, vh = host.clientHeight, f = S.focus, fr = FR = (o.free && o.free()) || { x: 0, y: 0, w: vw, h: vh };
      const fw = f[2] - f[0], fh = f[3] - f[1]; sc = Math.max(fr.w / S.W, Math.min(Math.max(vw / S.W, vh / S.H), Math.min(fr.w / fw, fr.h / fh) * .95));
      ox = fr.x + fr.w / 2 - (f[0] + fw / 2) * sc; oy = fr.y + fr.h / 2 - (f[1] + fh / 2) * sc; ox = Math.min(fr.x, Math.max(fr.x + fr.w - S.W * sc, ox)); oy = Math.min(0, Math.max(vh - S.H * sc, oy));
      if (S.fit) { const fh = fr.h0 || fr.h, k = Math.min(fr.w / S.W, fh / S.H); if (S.W * k >= vw * .3) { sc = k; ox = fr.x + (fr.w - S.W * sc) / 2; oy = fr.y + Math.max(0, (fh - S.H * sc) / 2); } else { sc = Math.max(vw / S.W, vh / S.H); ox = (vw - S.W * sc) / 2; oy = (vh - S.H * sc) / 2; } }   /* телефон легнал: до прозореца няма място → картината е фон на целия екран */   /* 22.12.2026 (2): в урока – цялата картина в свободното място до/над прозореца с упражненията (fr.h0 – без застъпването с прозореца) */   /* 22.12.2026 (собственичката, урок 35): „fit“ – цялата картина се вижда, празните ивици – размитият фон (.om::before) */
      w.style.transform = `translate(${ox}px,${oy}px) scale(${sc})`; }
    place(); addEventListener("resize", place); requestAnimationFrame(place);
    // верен отговор: звезда лети от отговора до следващото парче, то се появява с искри и звук; последното парче → празник
    // два режима: докато детето смята – сцената е тиха и притъмнена (нищо не се движи); след верен отговор – кратко действие (~2 с):
    // сцената светва, камерата се приближава към мястото, парчето пада на място със звук и искри; после всичко се връща в тишината
    function zoom(p, on, fc) { if (calm() || !FR) return; if (!on) { w.style.transform = `translate(${ox}px,${oy}px) scale(${sc})`; return; }
      const ZK = (S.seq && S.seq.zoom) || S.zoom || 1.3;   // колко се приближава кадърът при действие (новите мисии – почти не, за да не се режат героите)
      if (ZK <= 1.001) return;   // цели кадри (H3, 13.12): кадърът не се мести – иначе се режат покривите
      if (fc) { const k = sc * ZK, cx = fc[0] * S.W, cy = fc[1] * S.H; w.style.transform = `translate(${FR.x + FR.w / 2 - cx * k}px,${FR.y + FR.h * .55 - cy * k}px) scale(${k})`; return; }
      const k = sc * (ZK === 1.3 ? 1.35 : ZK), cx = p ? (+p.style.left.replace("px", "") + p.offsetWidth / 2) : S.W / 2, cy = p ? (+p.style.top.replace("px", "") + p.offsetHeight / 2) : S.H / 2;
      w.style.transform = `translate(${FR.x + FR.w / 2 - cx * k}px,${FR.y + FR.h * .55 - cy * k}px) scale(${k})`; }
    // жив фон (13.12.2026): отзад морето и небето – безкраен видео цикъл (S.live.src), над него неподвижните части (луни, далечен фенер – S.live.over);
    // видеата на мисията отгоре са маскирани за всяко положение (S.seq.masks[k], S.finMask) – виждат се само брегът, иглуто и героите, през останалото – живият фон
    let LIVE = null;
    if (S.live && !calm()) { LIVE = document.createElement("video"); LIVE.className = "om-live"; LIVE.muted = true; LIVE.loop = true; LIVE.playsInline = true; LIVE.setAttribute("playsinline", ""); LIVE.preload = "auto"; LIVE.src = S.live.src;
      LIVE.style.width = S.W + "px"; LIVE.style.height = S.H + "px"; w.querySelector(".om-off").after(LIVE); let at = LIVE;
      (S.live.over || []).forEach(u => { const i = document.createElement("img"); i.className = "om-over"; i.src = u; i.alt = ""; at.after(i); at = i; });
      LIVE.addEventListener("playing", () => LIVE.classList.add("on"), { once: true }); LIVE.play().catch(() => {}); }
    function mask(v, u) { if (!v || !u || !LIVE) return; const m = `url("${new URL(u, location.href).href}")`; v.style.webkitMaskImage = v.style.maskImage = m; v.style.webkitMaskSize = v.style.maskSize = "100% 100%"; }
    const MK = (k) => S.seq && S.seq.masks && S.seq.masks[Math.min(k, S.seq.masks.length - 1)];
    // поставянето като видео (мостът): едно видео, в което дъските долитат една по една; на всеки верен отговор се пуска само следващата част и спира
    let SQ = null;
    if (S.seq) { SQ = document.createElement("video"); SQ.className = "om-seq"; SQ.muted = true; SQ.playsInline = true; SQ.setAttribute("playsinline", ""); SQ.preload = "auto"; SQ.src = S.seq.src; fetch(S.seq.src).then(r => r.blob()).then(b => { if (!dead) { const t = SQ.currentTime; SQ.src = URL.createObjectURL(b); SQ.addEventListener("loadeddata", () => { try { SQ.currentTime = t; } catch (e) {} }, { once: true }); } }).catch(() => {});   // цялото видео в паметта – скоковете са мигновени
      SQ.style.width = S.W + "px"; SQ.style.height = S.H + "px"; w.insertBefore(SQ, w.querySelector(".om-p")); P.forEach(p => p.hidden = true);
      SQ.addEventListener("loadeddata", () => { try { SQ.currentTime = S.seq.cuts[Math.min(filled, S.seq.cuts.length - 1)]; } catch (e) {} SQ.classList.add("on"); }, { once: true }); mask(SQ, MK(filled)); }
    // тих цикъл за всяко положение на моста (зайчетата мигат, водата тече) – тече, докато детето смята; при верен отговор плавно отстъпва на поставянето
    let LP = null; const LU = {};
    if (SQ && S.seq.loops) { LP = document.createElement("video"); LP.className = "om-loop"; LP.muted = true; LP.loop = true; LP.playsInline = true; LP.setAttribute("playsinline", ""); LP.preload = "auto";
      LP.style.width = S.W + "px"; LP.style.height = S.H + "px"; SQ.after(LP);
      S.seq.loops.forEach((u, i) => fetch(u).then(r => r.blob()).then(b => { LU[i] = URL.createObjectURL(b); if (i === filled && !dead) loopOn(); }).catch(() => {})); }
    function loopOn() { if (!LP || calm() || dead || filled >= S.seq.loops.length) return; const u = LU[filled] || S.seq.loops[filled]; if (LP.dataset.k !== String(filled)) { LP.dataset.k = filled; LP.src = u; }
      mask(LP, MK(filled)); LP.addEventListener("playing", () => LP.classList.add("on"), { once: true }); LP.play().catch(() => {}); }
    function loopOff() { if (!LP) return Promise.resolve(); LP.classList.remove("on"); return new Promise(r => setTimeout(() => { LP.pause(); r(); }, 260)); }
    setTimeout(loopOn, 400);
    // къщички / стъпала: тих цикъл за всяко положение (вече светналите прозорци / стъпала са вътре в цикъла); новото парче светва отгоре, после идва цикълът за новото положение
    let LV = null; const LVU = {};
    if (!SQ && S.loops) { LV = document.createElement("video"); LV.className = "om-loop"; LV.muted = true; LV.loop = true; LV.playsInline = true; LV.setAttribute("playsinline", ""); LV.preload = "auto";
      LV.style.width = S.W + "px"; LV.style.height = S.H + "px"; w.insertBefore(LV, w.querySelector(".om-p"));
      S.loops.forEach((u, i) => fetch(u.src || u).then(r => r.blob()).then(b => { LVU[i] = URL.createObjectURL(b); if (i === filled && !dead) lvOn(filled); }).catch(() => {})); setTimeout(() => lvOn(filled), 400); }
    function lvOn(k) { if (!LV || calm() || dead || k >= S.loops.length) return; const L0 = S.loops[k], bk = L0.baked != null ? L0.baked : k, src = L0.src || L0; if (LV.dataset.src !== src) { LV.dataset.src = src; LV.src = LVU[k] || src; }
      const bake = () => { LV.classList.add("on"); P.forEach((p, i) => p.classList.toggle("baked", i < bk)); }; if (!LV.paused && LV.readyState >= 2) bake(); else LV.addEventListener("playing", bake, { once: true }); LV.play().catch(() => {}); }
    function seqPlay(k) { return new Promise(res => { const a = S.seq.cuts[k], b = S.seq.cuts[k + 1]; let done = false; const end = () => { if (!done) { done = true; SQ.pause(); res(); } };
      const go = () => { SQ.play().catch(end); const tick = () => { if (done) return; if (SQ.currentTime >= b - .04 || SQ.ended) end(); else requestAnimationFrame(tick); }; requestAnimationFrame(tick); };
      if (Math.abs(SQ.currentTime - a) < .05) go(); else { SQ.addEventListener("seeked", go, { once: true }); try { SQ.currentTime = a; } catch (e) { go(); } }
      setTimeout(end, (b - a) * 1000 + 6000);   // само предпазно – частта винаги се доиграва
      (S.seq.lands || []).filter(t => t > a && t <= b).forEach(t => setTimeout(() => tone("wood"), (t - a) * 1000)); if (S.seq.notes && S.seq.notes[k]) setTimeout(() => chime(S.seq.notes[k]), (S.seq.noteAt || 2.6) * 1000); }); }
    function reward(fromEl) { if (G) { G.remove(); G = null; } if (SQ && !calm()) return rewardSeq(); return new Promise(res => { if (dead || filled >= N) return res(false); const p = P[filled++], last = filled >= N, wt = calm() ? 0 : 1;
      host.classList.add("om-beat"); zoom(p, true);
      const end = () => { zoom(null, false); host.classList.remove("om-beat"); };
      // дъската долита по дъга, завърта се и тупва в дупката (прашинки); прозорец / стъпало – светва
      const show = () => { p.classList.add("on", S.sound === "wood" ? "drop" : "pop"); setTimeout(() => tone(S.sound || "wood"), S.sound === "wood" ? 520 : 0); if (window.ObsJuice && !calm()) setTimeout(() => { const r = p.getBoundingClientRect(); ObsJuice.burst(r.left + r.width / 2, r.top + r.height * .6); }, S.sound === "wood" ? 520 : 0);
        setTimeout(() => { p.classList.remove("pop", "drop"); if (LV && !last) lvOn(filled); }, 1000); if (last) celebrate().then(() => { end(); res(true); }); else setTimeout(() => { end(); setTimeout(() => res(false), 500 * wt); }, 1300 * wt); };
      setTimeout(show, 650 * wt); }); }
    async function rewardSeq() { if (dead || filled >= N) return false; const k = filled++, last = filled >= N; host.classList.add("om-beat"); zoom(null, true, S.seq.focus);
      mask(SQ, (S.seq.stepMasks && S.seq.stepMasks[k]) || MK(k + 1)); await Promise.all([new Promise(r => setTimeout(r, 550)), loopOff()]); await seqPlay(k); mask(SQ, MK(k + 1)); if (!last) loopOn(); if (last) { await celebrate(); } else await new Promise(r => setTimeout(r, 700)); zoom(null, false); host.classList.remove("om-beat"); return last; }
    function miss() { if (dead || calm()) return; w.classList.remove("wob"); void w.offsetWidth; w.classList.add("wob"); }
    // празникът: при моста зайчетата минават по него; иначе изскачат и се радват
    // краят с видео (стил „анимационен филм“): видеото започва точно от кадъра „всичко е поправено“ и зайчетата минават / излизат / се качват вътре в сцената
    // с живия фон под финала скриваме последния кадър и цикъла – маските са различни и иначе прозират
    function finale() { return new Promise(res => { const v = document.createElement("video"); v.className = "om-fin"; v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.src = S.fin;
      v.style.width = S.W + "px"; v.style.height = S.H + "px"; mask(v, S.finMask); w.appendChild(v); let done = false; const end = () => { if (!done) { done = true; res(); } };
      v.addEventListener("playing", () => { v.classList.add("on"); if (LIVE) setTimeout(() => [SQ, LP].forEach(x => { if (x) x.style.visibility = "hidden"; }), 260); }, { once: true }); v.onended = () => { joyLoop(v); end(); }; v.play().catch(end); if (S.melody) S.melody.forEach(([fr, t]) => setTimeout(() => chime(fr, .06), t * 1000)); else tone("bell"); setTimeout(() => { tone("glass"); if (window.ObsJuice) ObsJuice.finale(el, 3); }, 1500); setTimeout(end, 6500); }); }
    // след финала – празничен цикъл (героите продължават да се радват, не замръзват); остава до края на мисията
    function joyLoop(prev) { if (!S.finLoop || dead || calm()) return; const v = document.createElement("video"); v.className = "om-fin"; v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.src = S.finLoop;
      v.style.width = S.W + "px"; v.style.height = S.H + "px"; mask(v, S.joyMask || S.finMask); w.appendChild(v); v.addEventListener("playing", () => { v.classList.add("on"); if (prev) setTimeout(() => prev.remove(), 300); }, { once: true }); v.play().catch(() => {}); }
    function celebrate() { if (S.fin && !calm() && !dead) return finale(); if (S.fin === "") return new Promise(res => { tone("bell"); setTimeout(() => tone("glass"), 400); if (window.ObsJuice && !calm()) ObsJuice.finale(el, 3); setTimeout(res, 1800); }); return new Promise(res => { if (dead) return res(); const bn = el.querySelector(".om-bn"), cr = S.cross, ms = calm() ? 0 : 2600;
      const mk = (k) => { const b = document.createElement("div"); b.className = "om-b"; b.innerHTML = `<img src="${o.bunny.still}" alt="">${o.bunny.hop && !calm() ? `<video muted playsinline loop autoplay src="${o.bunny.hop}"></video>` : ""}`;
        const st = cr ? cr[0] : [(S.focus[0] + S.focus[2]) / 2 + (k ? 90 : -90), S.focus[3] - 20]; b.style.left = st[0] - k * 70 + "px"; b.style.top = st[1] + "px"; b.style.setProperty("--s", S.bs || 1); bn.appendChild(b);
        const v = b.querySelector("video"); if (v) v.addEventListener("playing", () => b.classList.add("vid"), { once: true }); return b; };
      const bs = [mk(0), mk(1)]; requestAnimationFrame(() => requestAnimationFrame(() => bs.forEach((b, k) => { b.classList.add("in");
        if (cr) { b.style.transition = `left ${ms}ms linear ${k * 300}ms, top ${ms}ms linear ${k * 300}ms`; const e = cr[cr.length - 1]; b.style.left = e[0] - k * 70 + "px"; b.style.top = e[1] + "px"; } })));
      tone("bell"); setTimeout(() => { tone("glass"); if (window.ObsJuice && !calm()) ObsJuice.finale(el.querySelector(".om-p:last-of-type"), 3); }, ms * .6);
      setTimeout(() => { bs.forEach(b => b.classList.add("joy")); res(); }, ms + 600); }); }
    // верен отговор, когато мисията чака последното парче (то идва в деня на усвояването): кратка радост – камерата към сцената, светлина, звук; без ново парче
    // светлината за последното парче: 5 звездички на празното място; всеки верен отговор пали една (за всеки ден отначало), при всички 5 мястото свети
    let G = null;
    // 23.12.2026 („седмица = урок“): звездичките светят на мястото на следващото парче; при мисиите-филми (парчетата нямат място) – долу в средата на сцената
    function glow(k, fresh) { if (dead) return; const p = S.pieces[Math.min(filled, N - 1)], real = p.w > 10 && p.h > 10;
      if (!G) { G = document.createElement("div"); G.className = "om-gap"; G.innerHTML = "<i></i>".repeat(5); el.querySelector(".om-w").appendChild(G); }
      const gw = real ? Math.max(p.w, 260) : 300, gh = real ? Math.max(p.h, 90) : 90, cx = real ? p.x + p.w / 2 : S.W / 2, cy = real ? p.y + p.h / 2 : S.H * .86;
      G.style.cssText = `left:${cx - gw / 2}px;top:${cy - gh / 2}px;width:${gw}px;height:${gh}px`;
      G.style.setProperty("--g", Math.min(5, k) / 5); G.classList.toggle("full", k >= 5); [...G.children].forEach((e, i) => e.classList.toggle("on", i < k));
      if (fresh && k >= 1 && k <= 5) { const e = G.children[k - 1]; e.classList.remove("pop"); void e.offsetWidth; e.classList.add("pop"); tone("glass"); } }
    function cheer() { if (dead) return Promise.resolve(); tone(S.sound || "wood"); if (calm()) return Promise.resolve(); host.classList.add("om-beat"); zoom(null, true, SQ ? S.seq.focus : null);
      return new Promise(r => setTimeout(() => { zoom(null, false); host.classList.remove("om-beat"); r(); }, 1300)); }
    return { reward, miss, celebrate, cheer, glow, place, get filled() { return filled; }, get total() { return N; }, get done() { return filled >= N; }, el,
      unmount() { dead = true; removeEventListener("resize", place); el.remove(); } };
  }
  window.ObsMission = { mount, tone };
})();
