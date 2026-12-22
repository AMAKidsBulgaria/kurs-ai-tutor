/* Планетата като кино-сцена (AI тутор, 10.12.2026). Спирката по пътеката е кино-кадър в стил „анимационен филм“, който оживява:
   видео-цикъл + карта на дълбочината (камерата леко „диша“, близкото се разминава с далечното), фенерът светва вътре в кадъра (по маска),
   преходът до следващата спирка е видео с начален и краен кадър. Аватарът на детето е вътре в сцената: зеленият фон се маха в шейдъра,
   светлината е като в сцената, има сянка под краката и стои „закован“ за пътеката (мести се колкото земята под краката).
   САМО ИЗГЛЕД: не чете и не пише прогрес. app.js подава коя спирка, светнал ли е фенерът, дали да светне сега и накъде да се продължи.
   show(host, { data, station, lit, ignite, next, hero: { idle, walk, joy } | null, title, sub, count, total, line, say(t) → Promise, go(), home(), reduced }) → { unmount } */
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  function show(host, o) {
    let dead = false, raf = 0, busy = true, si = o.station;
    const calm = !!o.reduced, D = o.data;
    host.className = "o-scr op oc";
    host.innerHTML = `<canvas class="oc-c" aria-hidden="true"></canvas>
      <div class="op-ui"><header class="op-head"><button class="op-home" type="button" aria-label="Към обсерваторията">⌂</button><div class="op-title"><b>${esc(o.title)}</b><small>${esc(o.sub || "")}</small></div>
        <div class="op-count"><i>★</i><b>${o.count}</b><span>/ ${o.total}</span></div></header>
        <div class="op-bub" role="status" aria-live="polite" hidden></div>
        <button class="oc-hot" type="button" aria-label="Фенерът – към урока" hidden></button>
        <button class="os-mission s2-mis op-go" type="button" hidden><i aria-hidden="true">▶</i><span class="s2-mt"><b>Тръгваме!</b></span></button></div>
      <div class="oc-flash"></div>`;
    const $ = (s) => host.querySelector(s), bub = $(".op-bub"), goB = $(".op-go"), hot = $(".oc-hot"), flash = $(".oc-flash");

    // ---------- сцената ----------
    const renderer = new THREE.WebGLRenderer({ canvas: $(".oc-c"), antialias: false }); renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
    const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); blank.needsUpdate = true;
    const U = { tCol: { value: blank }, tOn: { value: blank }, tMask: { value: blank }, tDepth: { value: blank }, off: { value: new THREE.Vector2() }, lit: { value: 0 }, dim: { value: 0 },
      zoom: { value: 1 }, zc: { value: new THREE.Vector2(.5, .5) }, fit: { value: new THREE.Vector2(1, 1) }, ctr: { value: new THREE.Vector2(.5, .5) }, glow: { value: 0 } };
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `uniform sampler2D tCol, tOn, tMask, tDepth; uniform vec2 off, zc, fit, ctr; uniform float lit, dim, zoom, glow; varying vec2 vUv;
        void main(){ vec2 uv = ctr + (vUv - .5) * fit; uv = zc + (uv - zc) / zoom; float d = texture2D(tDepth, uv).r; vec2 p = clamp(uv + off * (d - .45), .001, .999);
          vec3 c = texture2D(tCol, p).rgb, on = texture2D(tOn, p).rgb; vec2 mk = texture2D(tMask, p).rg; float k = max(mk.r * lit, mk.g * smoothstep(.7, 1., lit)); c = mix(c, on * (1. + glow * .6), k); gl_FragColor = vec4(c * dim, 1.); }` })));
    // на тесен екран кадърът се центрира към фенера, а не по средата
    let IA = 1.5, FX = .5; function resize() { const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight, sa = w / h; renderer.setSize(w, h, false); U.fit.value.set(Math.min(1, sa / IA), Math.min(1, IA / sa)); const fx = U.fit.value.x; U.ctr.value.x = Math.min(1 - fx / 2, Math.max(fx / 2, FX)); placeHot(); }
    const TL = new THREE.TextureLoader(), tex = (u) => new Promise(r => TL.load(u, t => { t.minFilter = THREE.LinearFilter; r(t); }, undefined, () => r(blank)));
    const vtex = (v) => { const t = new THREE.VideoTexture(v); t.minFilter = THREE.LinearFilter; return t; };
    const mkV = (loop) => { const v = document.createElement("video"); v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.loop = loop; v.preload = "auto"; return v; };

    // ---------- аватарът – в същата сцена (ключ, почистване на зеления ръб, светлина като в сцената, сянка, закован за земята) ----------
    const HV = o.hero ? { idle: mkV(true), walk: mkV(true), joy: mkV(false) } : null, HT = {};
    if (HV) Object.keys(HV).forEach(k => { HV[k].src = o.hero[k]; HT[k] = vtex(HV[k]); });
    const HU = { tV: { value: blank }, rect: { value: new THREE.Vector4() }, amb: { value: new THREE.Color(.7, .65, .9) }, warm: { value: 0 }, show: { value: 0 } };
    const hm = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: HU, transparent: true, depthTest: false,
      vertexShader: "uniform vec4 rect; varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(rect.xy + (position.xy + vec2(0., .5)) * rect.zw, 0., 1.); }",
      fragmentShader: `uniform sampler2D tV; uniform vec3 amb; uniform float warm, show; varying vec2 vUv;
        void main(){ vec3 c = texture2D(tV, vUv).rgb; float gr = c.g - max(c.r, c.b); float a = 1. - smoothstep(.06, .2, gr); a = smoothstep(.25, 1., a); c.g = min(c.g, max(c.r, c.b) + .03);
          vec3 l = c * mix(vec3(1.), amb * 1.45, .62) * .9; l *= mix(.62, 1., smoothstep(.0, .3, vUv.y)); l += vec3(1., .66, .32) * warm * .32 * smoothstep(.45, .95, vUv.x) * smoothstep(.15, .6, vUv.y);
          gl_FragColor = vec4(l, a * show); }` })); hm.renderOrder = 2; scene.add(hm);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { rect: HU.rect, show: HU.show }, transparent: true, depthTest: false,
      vertexShader: "uniform vec4 rect; varying vec2 vUv; void main(){ vUv = uv; vec2 s = vec2(rect.z * .62, rect.w * .1); gl_Position = vec4(rect.x + position.x * s.x, rect.y + position.y * s.y + rect.w * .02, 0., 1.); }",
      fragmentShader: "uniform float show; varying vec2 vUv; void main(){ float d = length((vUv - .5) * 2.); gl_FragColor = vec4(0., 0., .02, (1. - smoothstep(.15, 1., d)) * .55 * show); }" })); sh.renderOrder = 1; scene.add(sh);
    const HERO = { x: .5, y: .87, h: .38 }; let DEP = null;
    async function depthCPU(url) { const im = new Image(); im.src = url; await im.decode(); const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const x = c.getContext("2d"); x.drawImage(im, 0, 0); return { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data }; }
    const dAt = (u, v) => DEP ? DEP.d[(Math.min(DEP.h - 1, Math.floor(v * DEP.h)) * DEP.w + Math.min(DEP.w - 1, Math.floor(u * DEP.w))) * 4] / 255 : .45;
    function heroPlace() { const f = U.fit.value, zc = U.zc.value, z = U.zoom.value, of = U.off.value, d = dAt(HERO.x, HERO.y - .01), W = host.clientWidth || innerWidth, H = host.clientHeight || innerHeight;
      const P = new THREE.Vector2(HERO.x, 1 - HERO.y).addScaledVector(of, -(d - .45)), q = P.sub(zc).multiplyScalar(z).add(zc), vx = (q.x - U.ctr.value.x) / f.x + .5, vy = (q.y - U.ctr.value.y) / f.y + .5;
      const hN = HERO.h * z / f.y * 2, wN = hN * H / W; HU.rect.value.set(vx * 2 - 1, vy * 2 - 1 - hN * .018, wN, hN); }
    function heroShow(k) { if (!HV) return; const v = HV[k]; try { v.currentTime = 0; } catch (e) {} v.play().catch(() => {}); HU.tV.value = HT[k]; Object.entries(HV).forEach(([n, x]) => { if (n !== k) x.pause(); }); }
    function heroJoy() { return new Promise(res => { if (!HV) return res(); let done = false; const end = () => { if (!done) { done = true; heroShow("idle"); res(); } }; HV.joy.onended = end; heroShow("joy"); setTimeout(end, 5400); }); }

    // ---------- движение на камерата и плавни преходи ----------
    let amp = .022, px = 0, py = 0, T0 = performance.now(), tween = [], CALL = false;
    const Z = { z: 1.2, x: .5, y: .5, dim: 0, lit: 0, glow: 0 };
    const onMove = (e) => { px = e.clientX / innerWidth - .5; py = e.clientY / innerHeight - .5; }; addEventListener("pointermove", onMove);
    function tw(obj, key, to, ms) { return new Promise(res => tween.push({ obj, key, from: obj[key], to, t0: performance.now(), ms: calm ? 1 : ms, res })); }
    const ease = (x) => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    function frame(now) { if (dead) return; const t = (now - T0) / 1000;
      tween = tween.filter(w => { const k = Math.min(1, (now - w.t0) / w.ms); w.obj[w.key] = w.from + (w.to - w.from) * ease(k); if (k >= 1) { w.res(); return false; } return true; });
      const a = calm ? 0 : amp; U.off.value.set((Math.sin(t * .21) * .7 + px * .8) * a, (Math.sin(t * .17) * .4 - py * .5) * a);
      // фенерът „вика“ детето: звездата в стъклото сама тихо пулсира (светлината е вътре в кадъра, без ореол отгоре)
      U.zoom.value = Z.z; U.zc.value.set(Z.x, Z.y); U.dim.value = Z.dim; U.lit.value = Z.lit + (CALL && !calm ? (.28 + .22 * Math.sin(t * 2.6)) * (1 - Z.lit) : 0); U.glow.value = Z.glow; heroPlace(); renderer.render(scene, cam); raf = requestAnimationFrame(frame); }

    // ---------- спирката ----------
    const loopV = mkV(true), loopT = vtex(loopV);
    async function station(i, litNow) { const S = D.stations[i]; si = i; IA = S.w / S.h; FX = S.hot[0] - .3 * Math.min(1, (host.clientWidth || innerWidth) / (host.clientHeight || innerHeight) / IA); resize();
      const [on, mask, depth] = await Promise.all([tex(S.on), tex(S.mask), tex(S.depth)]); if (dead) return;
      loopV.src = S.loop; await loopV.play().catch(() => {}); U.tCol.value = loopT; U.tOn.value = on; U.tMask.value = mask; U.tDepth.value = depth; Z.lit = litNow ? 1 : 0;
      DEP = await depthCPU(S.depth).catch(() => null); HERO.x = Math.max(.5, U.ctr.value.x - U.fit.value.x / 2 + .12); HU.warm.value = litNow ? 1 : 0; amp = .022; placeHot(); }
    function placeHot() { const S = D.stations[si]; if (!S) return; const f = U.fit.value, x = (S.hot[0] - U.ctr.value.x) / f.x + .5, y = 1 - ((1 - S.hot[1] - .5) / f.y + .5); hot.style.left = x * 100 + "%"; hot.style.top = y * 100 + "%"; }
    const onResize = () => resize(); addEventListener("resize", onResize);
    function say(t) { if (!t) return Promise.resolve(); bub.textContent = t; bub.hidden = false; bub.classList.remove("on"); void bub.offsetWidth; bub.classList.add("on"); return Promise.resolve(o.say ? o.say(t) : null).catch(() => {}); }
    function ready(label) { goB.querySelector("b").textContent = label; goB.hidden = false; hot.hidden = label !== "Тръгваме!"; CALL = !hot.hidden && Z.lit < .5; busy = false; }

    // към урока: камерата влиза във фенера, после урокът
    async function toLesson() { if (busy || dead) return; busy = true; CALL = false; goB.hidden = hot.hidden = true; host.classList.add("op-leave"); const S = D.stations[si];
      Z.x = S.hot[0]; Z.y = 1 - S.hot[1]; await tw(Z, "z", 1.9, 900); flash.classList.add("on"); await wait(400); if (!dead) o.go(); }
    // към следващата спирка: видео на пътя (ако има такова), аватарът върви; иначе – меко избледняване
    const cutV = mkV(false), cutT = vtex(cutV);
    async function toNext() { if (busy || dead) return; busy = true; CALL = false; goB.hidden = hot.hidden = true; const n = o.next, g = (D.go || []).find(x => x[0] === si && x[1] === n);
      if (g) { cutV.src = g[2]; cutV.load(); await new Promise(r => { cutV.oncanplay = r; setTimeout(r, 3000); }); amp = 0; U.off.value.set(0, 0); await cutV.play().catch(() => {});
        U.tCol.value = cutT; U.tDepth.value = blank; Z.lit = 0; HU.warm.value = 0; heroShow(D.ride ? "idle" : "walk"); await new Promise(r => { cutV.onended = r; setTimeout(r, 6500); }); }
      else { await tw(Z, "dim", 0, 500); }
      if (dead) return; await station(n, false); heroShow("idle"); Z.dim = 1; ready("Тръгваме!"); }
    goB.addEventListener("click", () => { const L = goB.querySelector("b").textContent; if (L === "До утре!") { if (!dead) o.home(); } else if (L === "Напред!") toNext(); else toLesson(); });
    hot.addEventListener("click", () => { if (!busy && goB.querySelector("b").textContent !== "Напред!") toLesson(); });
    $(".op-home").addEventListener("click", () => { if (!dead) o.home(); });

    // ---------- сценарий: пристигане → (завръщане) фенерът светва, аватарът се радва → напред или към урока ----------
    (async () => {
      await station(si, o.lit && !o.ignite); if (dead) return; raf = requestAnimationFrame(frame); heroShow("idle");
      tw(HU.show, "value", HV ? 1 : 0, 500); tw(Z, "z", 1, 2200); await tw(Z, "dim", 1, 1200); if (dead) return;
      if (o.ignite) { await wait(400); Z.glow = 1; tw(HU.warm, "value", 1, 1200); await tw(Z, "lit", 1, 1200); tw(Z, "glow", 0, 1000);
        const c = $(".op-count b"); c.textContent = o.count + 1; c.parentNode.classList.remove("pop"); void c.offsetWidth; c.parentNode.classList.add("pop");
        say("Виж! Фенерът светна!"); await heroJoy(); if (dead) return;
        if (o.next != null && o.next !== si) return ready("Напред!"); }
      if (o.half && Z.lit < .5) { await tw(Z, "lit", .45, 1400); if (dead) return; }
      if (o.later) return ready("До утре!");
      if (o.line) say(o.line); ready("Тръгваме!");
    })().catch((e) => { console.warn("cine", e); });
    return { unmount() { dead = true; cancelAnimationFrame(raf); removeEventListener("resize", onResize); removeEventListener("pointermove", onMove);
      [loopV, cutV, ...(HV ? Object.values(HV) : [])].forEach(v => { try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {} }); try { renderer.dispose(); renderer.forceContextLoss(); } catch (e) {} } };
  }
  window.ObsCine = { show };
})();
