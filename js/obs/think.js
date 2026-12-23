/* Игри за ума в урока с AI тутора (23.12.2026, собственичката: „логическите задачи са еднотипни – да са разнообразни и съобразени с етапа“).
   Механиките – по игрите на МАО онлайн (Сглоби абакуса, Игра на сянката, Загадките на аборигените, Развлекателен парк, Тайната пещера); образите – от обсерваторията.
   Само изучаваните числа (0…max). Всяка игра е около минута; връща { ok, tot }.
   ObsThink.create(h) – h: { work() → #o-work, say, talk, afterSay, wait, shuffle, abImg, burst, fast, setT(obj) } → { pick(lvl, used) → id, run(id, lvl) → Promise } */
(function () {
  const STAR = "M0,-1 L.24,-.33 .95,-.31 .38,.12 .59,.81 0,.4 -.59,.81 -.38,.12 -.95,-.31 -.24,-.33Z";
  // предметите за „Какво се промени?“ – прости силуети от небето на обсерваторията
  const ICONS = {
    star: `<path d="${STAR}" transform="scale(40)" fill="#F5C04A" stroke="#B88A4E" stroke-width=".05"/>`,
    moon: `<path d="M10,-38 A40,40 0 1,0 10,38 A30,30 0 1,1 10,-38Z" fill="#FFE9A8"/>`,
    planet: `<circle r="26" fill="#8FC7FF"/><ellipse rx="44" ry="11" fill="none" stroke="#F4F1FF" stroke-width="5" transform="rotate(-18)"/>`,
    comet: `<path d="M-40,30 L14,-6 L4,8Z" fill="#B9B4DD" opacity=".7"/><circle cx="18" cy="-12" r="16" fill="#F4F1FF"/>`,
    heart: `<path d="M0,30 C-50,-6 -26,-44 0,-18 C26,-44 50,-6 0,30Z" fill="#F38BA8"/>`,
    sun: `<circle r="22" fill="#FFB347"/>${Array.from({ length: 8 }, (_, i) => `<rect x="-4" y="-42" width="8" height="14" rx="4" fill="#FFB347" transform="rotate(${i * 45})"/>`).join("")}`,
    drop: `<path d="M0,-38 C18,-10 28,4 28,16 A28,28 0 0,1 -28,16 C-28,4 -18,-10 0,-38Z" fill="#6FD3C7"/>`,
    leaf: `<path d="M-30,30 C-30,-20 10,-36 36,-36 C36,-6 20,30 -30,30Z" fill="#7BC67E"/>`
  };
  const icon = (k) => `<svg viewBox="-50 -50 100 100" class="th-ic">${ICONS[k]}</svg>`;

  function create(h) {
    const { say, talk, afterSay, wait, shuffle, abImg, burst } = h, W = () => h.work(), F = 1;   // wait() вече ускорява при fast=1
    const tap = (els) => new Promise(res => els.forEach(e => e.onclick = () => res(e)));
    const lockAll = (root) => root.querySelectorAll("button").forEach(b => { b.disabled = true; });

    // ---- 1) Покажи частите / Какво липсва на абакуса? (по „Сглоби абакуса“) ----
    // собствен абакус с части, които могат да се докоснат или да липсват: рамка, греда, земни топчета, небесно топче
    function abParts(miss, glow) {
      const bead = (y, cls, part) => `<path data-part="${part}" class="th-bead ${cls}" transform="translate(140 ${y})" d="M-70 0 L-35 -27 L35 -27 L70 0 L35 27 L-35 27 Z"/>`;
      let s = `<svg viewBox="0 0 280 560" class="th-ab">`;
      // рамката и гредата са тънки – невидима по-широка ивица около тях приема докосването (вътрешността на рамката не е „рамката“)
      if (miss !== "frame") s += `<rect x="9" y="9" width="262" height="542" rx="26" fill="#1E2350"/><rect x="9" y="9" width="262" height="542" rx="26" fill="none" stroke="#B88A4E" stroke-width="16" class="th-p${glow === "frame" ? " th-glow" : ""}"/><rect data-part="frame" x="9" y="9" width="262" height="542" rx="26" fill="none" stroke="transparent" stroke-width="48" pointer-events="stroke"/>`;
      else s += `<rect x="9" y="9" width="262" height="542" rx="26" fill="#1E235055" stroke="#ffffff30" stroke-width="4" stroke-dasharray="14 12"/>`;
      s += `<line x1="140" y1="22" x2="140" y2="538" stroke="#8D6A3E" stroke-width="8"/>`;
      if (miss !== "beam") s += `<rect x="18" y="180" width="244" height="22" fill="#B88A4E" class="th-p${glow === "beam" ? " th-glow" : ""}"/><rect data-part="beam" x="18" y="166" width="244" height="50" fill="transparent"/>`;
      else s += `<rect x="18" y="180" width="244" height="22" fill="none" stroke="#ffffff40" stroke-width="3" stroke-dasharray="10 8"/>`;
      if (miss !== "heaven") s += bead(70, "h" + (glow === "heaven" ? " th-glow" : ""), "heaven");
      if (miss !== "earth") [0, 1, 2, 3].forEach(k => { s += bead(520 - (3 - k) * 60, "e" + (glow === "earth" ? " th-glow" : ""), "earth"); });
      return s + "</svg>";
    }
    const PART = { frame: ["рамката", "Ето я рамката."], beam: ["гредата", "Ето я гредата."], earth: ["едно земно топче", "Ето – земните топчета са под гредата."], heaven: ["небесното топче", "Ето го небесното топче."] };
    async function parts(lvl) {
      const w = W(); let ok = 0; const order = shuffle(["frame", "beam", "earth", "heaven"]).slice(0, 3);
      await talk("Да си припомним частите на абакуса!", "point");
      for (const p of order) {
        w.innerHTML = `<div class="th-wrap">${abParts(null)}</div>`; say(`Покажи ${PART[p][0]}.`, "explain");
        const els = [...w.querySelectorAll("[data-part]")]; h.setT({ think: 1, click: `#o-work [data-part="${p}"]` });
        const e = await tap(els), right = e.dataset.part === p;
        if (right) { ok++; e.classList.add("th-ok"); burst(); say("Браво!", "joy"); await afterSay(900); }
        else { w.innerHTML = `<div class="th-wrap">${abParts(null, p)}</div>`; await talk(PART[p][1], "explain"); }
      }
      return { ok, tot: order.length };
    }
    const TILE = { frame: `<svg viewBox="0 0 120 160"><rect x="8" y="8" width="104" height="144" rx="16" fill="none" stroke="#B88A4E" stroke-width="10"/></svg>`,
      beam: `<svg viewBox="0 0 120 160"><rect x="6" y="70" width="108" height="18" fill="#B88A4E"/></svg>`,
      heaven: `<svg viewBox="0 0 120 160"><path class="th-bead h" transform="translate(60 80)" d="M-50 0 L-25 -20 L25 -20 L50 0 L25 20 L-25 20 Z"/></svg>`,
      earth: `<svg viewBox="0 0 120 160">${[0, 1, 2, 3].map(k => `<path class="th-bead e" transform="translate(60 ${32 + k * 32})" d="M-40 0 L-20 -14 L20 -14 L40 0 L20 14 L-20 14 Z"/>`).join("")}</svg>` };
    const GONE = { frame: "Да! Липсваше рамката.", beam: "Да! Липсваше гредата.", heaven: "Да! Липсваше небесното топче.", earth: "Да! Липсваха земните топчета." };
    async function missingPart(lvl) {
      const w = W(); let ok = 0; const order = shuffle(["beam", "heaven", "earth", "frame"]).slice(0, 3);
      for (const [i, p] of order.entries()) {
        const opts = shuffle([p, ...shuffle(Object.keys(TILE).filter(x => x !== p)).slice(0, 2)]);
        w.innerHTML = `<div class="th-row"><div class="th-wrap">${abParts(p)}</div><div class="th-tiles">${opts.map(x => `<button data-v="${x}">${TILE[x]}</button>`).join("")}</div></div>`;
        say(i === 0 ? "Какво липсва на абакуса?" : "А сега какво липсва?", "explain"); h.setT({ think: 1, click: `#o-work .th-tiles button[data-v="${p}"]` });
        let first = true;
        while (true) { const b = await tap([...w.querySelectorAll(".th-tiles button:not([disabled])")]);
          if (b.dataset.v === p) { b.classList.add("ok"); if (first) ok++; lockAll(w); await wait(350 * F); w.querySelector(".th-wrap").innerHTML = abParts(null, p); burst(); await talk(GONE[p], "joy"); break; }
          b.classList.add("no"); b.disabled = true; if (!first) { lockAll(w); w.querySelector(".th-wrap").innerHTML = abParts(null, p); await talk(GONE[p].replace("Да! ", ""), "explain"); break; }
          first = false; await talk("Погледни пак.", "explain"); }
      }
      return { ok, tot: order.length };
    }

    // ---- 2) Какво се промени? (по „Игра на сянката“): предметите се разместват и се появява един нов – детето го намира ----
    async function change(lvl) {
      const w = W(); let ok = 0, k = lvl.n <= 2 ? 2 : 3; const R = 3;
      await talk("Запомни картинката!", "point");
      for (let r = 0; r < R; r++) {
        const pool = shuffle(Object.keys(ICONS)), have = pool.slice(0, k), fresh = pool[k], cells = 6;
        const place = (list) => { const pos = shuffle(Array.from({ length: cells }, (_, i) => i)); const g = Array(cells).fill(null); list.forEach((x, i) => { g[pos[i]] = x; }); return g; };
        const grid = (g, click) => `<div class="th-grid c3">${g.map(x => x ? `<button class="th-cell" data-v="${x}"${click ? "" : " disabled"}>${icon(x)}</button>` : `<span class="th-cell th-empty"></span>`).join("")}</div>`;
        w.innerHTML = grid(place(have), false); if (r > 0) say("Запомни картинката!", "point");
        await wait((2200 + k * 500) * F);
        w.innerHTML = `<div class="th-grid c3">${Array(cells).fill(`<span class="th-cell th-empty"></span>`).join("")}</div>`; await wait(700 * F);
        w.innerHTML = grid(place([...have, fresh]), true); say("Кое е новото?", "explain"); h.setT({ think: 1, click: `#o-work .th-cell[data-v="${fresh}"]` });
        const b = await tap([...w.querySelectorAll("button.th-cell")]); lockAll(w); const nb = w.querySelector(`.th-cell[data-v="${fresh}"]`);
        if (b.dataset.v === fresh) { ok++; b.classList.add("th-ok"); burst(); say("Браво! Това е новото.", "joy"); await afterSay(1000); k = Math.min(5, k + 1); }
        else { b.classList.add("th-no"); nb.classList.add("th-ok"); await talk("Ето го новото!", "explain"); }
      }
      return { ok, tot: R };
    }

    // ---- 3) Двойки (по „Загадките на аборигените“): числото и неговият абакус; открити карти (уроци 1–2), после обърнати ----
    async function pairs(lvl) {
      const w = W(), nums = shuffle(Array.from({ length: lvl.max + 1 }, (_, i) => i)).slice(0, Math.min(lvl.n >= 5 ? 4 : 3, lvl.max + 1)), closed = lvl.n >= 3;
      const cards = shuffle(nums.flatMap(v => [{ v, t: "d" }, { v, t: "a" }]));
      const face = (c) => c.t === "d" ? `<b>${c.v}</b>` : abImg(c.v, 1);
      w.innerHTML = `<div class="th-grid c${cards.length > 6 ? 4 : 3} th-pairs">${cards.map((c, i) => `<button class="th-card${closed ? " down" : ""}" data-i="${i}" data-v="${c.v}"><span class="f">${face(c)}</span><span class="b"></span></button>`).join("")}</div>`;
      if (closed) { say("Запомни къде е всяко!", "point"); w.querySelectorAll(".th-card").forEach(b => b.classList.remove("down")); await wait((2500 + nums.length * 700) * F); w.querySelectorAll(".th-card").forEach(b => b.classList.add("down")); }
      say("Намери двойките: числото и неговия абакус.", "explain");
      let found = 0, miss = 0; const tries0 = nums.length;
      while (found < nums.length) {
        const left = [...w.querySelectorAll(".th-card:not(.done)")], pv = left[0].dataset.v;
        h.setT({ think: 1, click: `#o-work .th-card:not(.done):not(.sel)[data-v="${pv}"]` });
        const a = await tap(left); if (a.classList.contains("sel")) continue; a.classList.add("sel"); a.classList.remove("down");
        h.setT({ think: 1, click: `#o-work .th-card:not(.done):not(.sel)[data-v="${pv}"]` });
        const b = await tap(left.filter(x => x !== a)); b.classList.add("sel"); b.classList.remove("down");
        if (a.dataset.v === b.dataset.v) { found++; [a, b].forEach(x => { x.classList.remove("sel"); x.classList.add("done"); x.disabled = true; }); burst(); say("Двойка!", "joy"); await afterSay(700); }
        else { miss++; [a, b].forEach(x => x.classList.add("th-no")); say("Не са двойка. Опитай пак.", "explain"); await wait(1100 * F); [a, b].forEach(x => { x.classList.remove("sel", "th-no"); if (closed) x.classList.add("down"); }); }
      }
      await talk("Всички двойки са намерени!", "joy");
      return { ok: Math.max(0, tries0 - miss), tot: tries0 };
    }

    // ---- 4) Повтори светлините (по „Развлекателен парк“): звездите светват една след друга – детето ги докосва в същия ред ----
    async function lights(lvl) {
      const w = W(); let k = lvl.n <= 2 ? 2 : 3, ok = 0, errs = 0; const R = 3;
      w.innerHTML = `<div class="th-grid c3 th-lights">${Array.from({ length: 9 }, (_, i) => `<button class="th-sky" data-i="${i}" disabled>${icon("star")}</button>`).join("")}</div>`;
      const B = [...w.querySelectorAll(".th-sky")];
      await talk("Гледай кои звезди светват!", "point");
      for (let r = 0; r < R; r++) {
        const seq = []; while (seq.length < k) { const x = Math.floor(Math.random() * 9); if (x !== seq[seq.length - 1] && !seq.includes(x)) seq.push(x); }
        let again = 0;
        while (true) {
          B.forEach(b => { b.disabled = true; b.classList.remove("on", "th-ok", "th-no"); }); await wait(600 * F);
          for (const x of seq) { B[x].classList.add("on"); await wait(650 * F); B[x].classList.remove("on"); await wait(250 * F); }
          say("Сега ти!", "explain"); B.forEach(b => { b.disabled = false; });
          let good = true;
          for (let j = 0; j < seq.length; j++) { h.setT({ think: 1, click: `#o-work .th-sky[data-i="${seq[j]}"]` });
            const b = await tap(B); const want = seq[j]; if (+b.dataset.i === want) { b.classList.add("th-ok"); }
            else { b.classList.add("th-no"); B[want].classList.add("on"); good = false; break; } }
          B.forEach(b => { b.disabled = true; });
          if (good) { if (!again) ok++; burst(); say("Браво!", "joy"); await afterSay(900); errs = 0; k = Math.min(6, k + 1); break; }
          errs++; if (again) { if (errs >= 2) k = Math.max(2, k - 1); await talk("Добре! Да опитаме с други звезди.", "explain"); break; }
          again = 1; await talk("Опитай пак – гледай внимателно.", "explain");
        }
      }
      return { ok, tot: R };
    }

    // ---- 5) Кое липсва? (по „Тайната пещера“): редица от поредни числа с една дупка; от урок 5 – и с абакуси ----
    async function missing(lvl) {
      const w = W(); let ok = 0; const R = 3, len = Math.min(5, lvl.max + 1);
      for (let r = 0; r < R; r++) {
        const s0 = Math.floor(Math.random() * (lvl.max + 2 - len)), row = Array.from({ length: len }, (_, i) => s0 + i), gap = 1 + Math.floor(Math.random() * (len - 1)), v = row[gap];
        const asAb = lvl.n >= 5 && r === R - 1;
        const all = Array.from({ length: lvl.max + 1 }, (_, i) => i).filter(x => x !== v), out = shuffle(all.filter(x => !row.includes(x))), opts = shuffle([v, ...out, ...shuffle(all.filter(x => row.includes(x)))].slice(0, 3));   // грешните – първо числа извън редицата
        w.innerHTML = `<div class="th-seq${asAb ? " ab" : ""}">${row.map((x, i) => `<span class="th-sq${i === gap ? " gap" : ""}">${i === gap ? "?" : asAb ? abImg(x, 1) : x}</span>`).join("")}</div>
          <div class="o-ch th-ch">${opts.map(x => `<button data-v="${x}">${x}</button>`).join("")}</div>`;
        say(r === 0 ? "Кое число липсва?" : "А тук кое липсва?", "explain"); h.setT({ think: 1, click: `#o-work .o-ch button[data-v="${v}"]` });
        let first = true;
        while (true) { const b = await tap([...w.querySelectorAll(".o-ch button:not([disabled])")]);
          if (+b.dataset.v === v) { b.classList.add("ok"); if (first) ok++; lockAll(w); const g = w.querySelector(".th-sq.gap"); g.classList.remove("gap"); g.innerHTML = asAb ? abImg(v, 1) : v; burst(); say("Точно така!", "joy"); await afterSay(1000); break; }
          b.classList.add("no"); b.disabled = true; if (!first) { lockAll(w); const g = w.querySelector(".th-sq.gap"); g.innerHTML = asAb ? abImg(v, 1) : v; await talk("Ето кое липсваше.", "explain"); break; }
          first = false; await talk("Погледни пак – брой поред.", "explain"); }
      }
      return { ok, tot: R };
    }

    const T = {
      parts: { run: parts, name: "Покажи частите", ok: (l) => l.n <= 2 },
      abmiss: { run: missingPart, name: "Какво липсва на абакуса?", ok: (l) => l.n >= 2 && l.n <= 5 },
      change: { run: change, name: "Какво се промени?", ok: () => true },
      pairs: { run: pairs, name: "Двойки", ok: (l) => l.max >= 2 },
      lights: { run: lights, name: "Повтори светлините", ok: () => true },
      missing: { run: missing, name: "Кое липсва?", ok: (l) => l.n >= 2 && l.max >= 3 }
    };
    // изборът: подходящите за урока; първо тази, която детето е играло най-отдавна (или никога) – без повторение в една седмица
    function pick(lvl, used) {
      const ok = Object.keys(T).filter(id => T[id].ok(lvl)), last = (id) => { const u = (used || []).filter(x => x.id === id).map(x => x.t); return u.length ? Math.max(...u) : 0; };
      const min = Math.min(...ok.map(last)); return shuffle(ok.filter(id => last(id) === min))[0];
    }
    async function run(id, lvl) { const t = T[id]; if (!t) return { ok: 0, tot: 0 }; const r = await t.run(lvl); h.setT(null); return r; }
    return { pick, run, T };
  }
  window.ObsThink = { create };
})();
