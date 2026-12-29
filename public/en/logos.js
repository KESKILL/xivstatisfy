/* ---------- Eurêka : actions Logos, et Lunule : jobs fantômes ----------
   Données : public/data/logos.json et fantome.json. Noms, effets, niveaux et icônes : données du jeu (XIVAPI).
   Recettes et provenance des éclats : ffxiv.consolegameswiki.com. */
const LG_WIKI = "https://ffxiv.consolegameswiki.com/wiki/Logos_Actions", PJ_WIKI = "https://ffxiv.consolegameswiki.com/wiki/Phantom_Job";
const lgUi = { view: "acts", q: "", role: "all", show: "all", fq: "", a: "", b: "" };
const LG_ODDS = [100, 100, 100, 100, 70, 50, 30]; // réussite selon le nombre de mnémés
const LG_STEPS = [[10, "first weapon upgrade"], [20, "second weapon upgrade"], [30, "third weapon upgrade"], [50, "the elemental armor sets"], [56, "the elemental armor +1 sets"]];
const opsPic = (i) => ICON6(String(i).padStart(6, "0"));
const opsSeg = (attr, cur, list) => `<div class="picker-row"><div class="seg">${list.map(([k, l]) => `<button class="${cur === k ? "active" : ""}" aria-pressed="${cur === k}" ${attr}="${k}">${l.replace(/^[^\p{L}\d]+/u, "")}</button>`).join("")}</div></div>`;
const opsEff = (d) => { const e = esc(d).replace(/\n+/g, "<br>"); return d.length > 200 ? `<details class="small lo-eff"><summary>See the effect</summary><div>${e}</div></details>` : `<div class="small lo-eff">${e}</div>`; };
const opsTime = (a) => `${a.ca ? `incantation ${lostSecs(a.ca)}` : "instant"}${a.re ? ` · recharge ${lostSecs(a.re)}` : ""}`;
const lgShort = (n) => n;
const lgFrag = (n) => cap1(n.replace(" Logogram", ""));
const cap1 = (s) => s[0].toUpperCase() + s.slice(1);
const lgCount = (r) => r.reduce((s, [, n]) => s + n, 0);

function logosHtml() {
  const g = loadToolData("logos"); if (!g.d) return dataWait(g);
  const body = { acts: lgActsHtml, frags: lgFragsHtml, make: lgMakeHtml }[lgUi.view](g.d, perso("logosHave"));
  return `${opsSeg("data-lg-view", lgUi.view, [["acts", "🎴 The actions"], ["frags", "💎 Where to find logograms"], ["make", "🧪 Make"]])}${body}
    <p class="muted small">Names and effects: game data. Recipes and places: <a href="${LG_WIKI}" target="_blank" rel="noopener">Console Games Wiki ↗</a>.</p>`;
}
// Une recette : les mnémés avec leur image. Un clic montre où les trouver
const lgRecipe = (D, r) => `<div class="lg-rec">${r.map(([id, n]) => { const m = D.mn.find((x) => x.id === id);
  return `<button class="lg-mn" data-lg-mn="${id}" title="Where to find this mneme"><img src="${opsPic(m.i)}" alt="" loading="lazy">${n > 1 ? `<b>${n} ×</b> ` : ""}${esc(lgShort(m.n))}</button>`; }).join(`<span class="muted">+</span>`)}</div>`;
function lgActsHtml(D, have) {
  const q = lostNorm(lgUi.q.trim()), n = D.acts.filter((a) => have[a.id]).length, next = LG_STEPS.find(([k]) => n < k);
  const list = D.acts.filter((a) => (lgUi.role === "all" || a.r.includes(lgUi.role)) && (lgUi.show === "all" || !!have[a.id] === (lgUi.show === "have")) && (!q || lostNorm(`${a.n} ${a.d}`).includes(q)));
  const card = (a) => `<div class="hs-plot">
      <div class="gather-item"><img src="${opsPic(a.i)}" alt="" loading="lazy"><b>${esc(lgShort(a.n))}</b><label class="fish-got"><input type="checkbox" data-lg-have="${a.id}" ${have[a.id] ? "checked" : ""}> I have it</label></div>
      <div class="muted small">No. ${a.id} · ${a.u ? `${a.u} use${a.u > 1 ? "s" : ""}` : "unlimited uses"} · ${opsTime(a)}<br>For: ${a.r.length === 5 ? "all jobs" : LOST_ROLES.filter(([k]) => a.r.includes(k)).map(([, l]) => l.toLowerCase()).join(", ")}</div>
      ${opsEff(a.d)}
      <div class="small"><b>${a.rec.length > 1 ? "Recipes, take your pick" : "Recipe"}</b>${a.rec.map((r) => lgRecipe(D, r)).join("")}</div></div>`;
  return `<div class="toolbar"><input id="lgQ" placeholder="Name or effect…" value="${esc(lgUi.q)}">
      ${lostSel("lgRole", "Role", [["all", "All roles"], ...LOST_ROLES], lgUi.role)}
      ${lostSel("lgShow", "Discovered or not", [["all", "All"], ["miss", "Missing"], ["have", "I have them"]], lgUi.show)}</div>
    <p class="muted small">${n} / ${D.acts.length} discovered.${next ? ` ${next[0] - n} more for the next one: ${next[1]}.` : " You have them all!"} Click a mneme to see where to find it.</p>
    ${[[1, "Wisdoms", "only one at a time"], [0, "Aegis and L actions", ""]].map(([w, l, s]) => { const x = list.filter((a) => a.w === w); return x.length ? `<h3 class="lo-h">${l} <span class="muted small">${x.length}${s ? ` · ${s}` : ""}</span></h3><div class="hs-list">${x.map(card).join("")}</div>` : ""; }).join("") || `<p class="muted">No action for these filters.</p>`}`;
}
function lgFragsHtml(D) {
  const q = lostNorm(lgUi.fq.trim()), M = new Map(D.mn.map((m) => [m.id, m]));
  const list = D.logs.filter((f) => !q || lostNorm([f.n, ...f.a.map((i) => M.get(i).n)].join(" ")).includes(q));
  const card = (f) => `<div class="hs-plot">
      <div class="gather-item"><img src="${opsPic(f.i)}" alt="" loading="lazy"><b>${esc(lgFrag(f.n))}</b><button class="linkish" data-lg-mkt="${f.id}">market price</button></div>
      <div class="small lo-give"><b>Gives a random mneme</b>${f.a.map((i) => `<div class="lg-line${q && lostNorm(M.get(i).n).includes(q) ? " lo-ok" : ""}"><img src="${opsPic(M.get(i).i)}" alt="" loading="lazy">${esc(lgShort(M.get(i).n))}</div>`).join("")}</div>
      <div class="small lo-src"><b>Where to find it</b><ul>${f.nm.length ? `<li>${f.nm[0] > 54 ? "Hydatos" : "Pyros"}, notorious monsters: ${f.nm.map((i) => esc(EUREKA_NMS.find((n) => n[0] === i)[4])).join(", ")}</li>` : ""}${f.src.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div>`;
  return `<div class="toolbar"><input id="lgFq" placeholder="Logogram or mneme…" value="${esc(lgUi.fq)}">${lgUi.fq ? `<button class="ghost small" id="lgAll">Show all</button>` : ""}</div>
    <p class="muted small">Have your logograms analysed by Drake, at the Pyros or Hydatos camp: each becomes a mneme. “Transformed” means the enemy changed appearance with the weather.</p>
    <div class="hs-list lo-frags">${list.map(card).join("") || `<p class="muted">No logogram for this search.</p>`}</div>`;
}
function lgMakeHtml(D, have) {
  const st = perso("logosStock"), A = new Map(D.acts.map((a) => [String(a.id), a]));
  const can = (r, s = st) => r.every(([id, n]) => (s[id] || 0) >= n);
  const opts = (cur) => `<option value="">Choose…</option>${D.acts.map((a) => `<option value="${a.id}" ${cur === String(a.id) ? "selected" : ""}>${esc(lgShort(a.n))}</option>`).join("")}`;
  const a = A.get(lgUi.a), b = A.get(lgUi.b), hasStock = Object.keys(st).length > 0;
  // Parmi toutes les recettes : d'abord celles que la réserve permet, puis le moins de mnémés
  const pairs = (a?.rec || [null]).flatMap((x) => (b?.rec || [null]).map((y) => { const need = {}; [...(x || []), ...(y || [])].forEach(([id, n]) => { need[id] = (need[id] || 0) + n; });
    return { x, y, n: lgCount(x || []) + lgCount(y || []), ok: can(Object.entries(need)) }; })).sort((p, r) => (r.ok - p.ok) || (p.n - r.n));
  const best = (a || b) && pairs[0], twoWis = a && b && a.w && b.w;
  const plan = best ? `<div class="lg-plan">${[[a, best.x], [b, best.y]].filter(([k]) => k).map(([k, r]) => `<div><div class="gather-item"><img src="${opsPic(k.i)}" alt=""><b>${esc(lgShort(k.n))}</b></div>${lgRecipe(D, r)}</div>`).join("")}
      <p><b class="${best.n <= 3 ? "ok-text" : ""}">${LG_ODDS[best.n]}% success rate</b> with ${best.n} mneme${best.n > 1 ? "s" : ""}.${best.n > 3 ? " If it fails, you lose everything. To equip them at the same time, you do have to make them together. If you only want to discover them, make them one by one." : ""}${hasStock ? (best.ok ? " You have everything you need." : " You are missing mnemes.") : ""}${twoWis ? " Careful: two Wisdoms can't be used at the same time." : ""}</p></div>` : `<p class="muted small">Choose one or two actions: the app gives you the shortest recipe and your odds.</p>`;
  const made = D.acts.filter((k) => k.rec.some((r) => can(r))).sort((p, r) => !!have[p.id] - !!have[r.id]);
  return `<div class="panel"><h3>Prepare two actions</h3>
      <div class="toolbar"><select id="lgA" aria-label="First action">${opts(lgUi.a)}</select><select id="lgB" aria-label="Second action">${opts(lgUi.b)}</select></div>${plan}</div>
    <div class="panel"><h3>My mnemes</h3><p class="muted small">Note what you have in stock: the app tells you what you can make. It is kept on this device.</p>
      <div class="lg-stock">${D.mn.map((m) => `<label><img src="${opsPic(m.i)}" alt="" loading="lazy"><span>${esc(lgShort(m.n))}</span><input type="number" min="0" max="200" inputmode="numeric" data-lg-st="${m.id}" value="${st[m.id] || ""}" placeholder="0" aria-label="${esc(m.n)}"></label>`).join("")}</div>
      ${hasStock ? `<button class="ghost small" id="lgZero">Reset everything</button>` : ""}</div>
    ${hasStock ? `<div class="panel"><h3>You can make <span class="muted small">${made.length}</span></h3>${made.length ? `<div class="hs-list">${made.map((k) => `<div class="hs-plot"><div class="gather-item"><img src="${opsPic(k.i)}" alt="" loading="lazy"><b>${esc(lgShort(k.n))}</b>${have[k.id] ? "" : `<span class="tag ok">new</span>`}</div>${k.rec.filter((r) => can(r)).map((r) => lgRecipe(D, r)).join("")}</div>`).join("")}</div>` : `<p class="muted">Nothing for now with these mnemes.</p>`}</div>` : ""}`;
}
function bindLogos($tab) {
  const D = toolData.logos?.d; if (!D) return;
  const all = (s, ev, f) => $tab.querySelectorAll(s).forEach((b) => b.addEventListener(ev, () => f(b)));
  const top = () => document.querySelector(".bz-page")?.scrollIntoView({ block: "start" });
  all("[data-lg-view]", "click", (b) => { lgUi.view = b.dataset.lgView; renderTab(); });
  liveInput("lgQ", (v) => { lgUi.q = v; }); liveInput("lgFq", (v) => { lgUi.fq = v; });
  [["lgRole", "role"], ["lgShow", "show"], ["lgA", "a"], ["lgB", "b"]].forEach(([i, k]) => document.getElementById(i)?.addEventListener("change", (e) => { lgUi[k] = e.target.value; renderTab(); }));
  all("[data-lg-have]", "change", (b) => { const h = perso("logosHave"); b.checked ? (h[b.dataset.lgHave] = 1) : delete h[b.dataset.lgHave]; persoSave("logosHave", h); renderTab(); });
  all("[data-lg-mn]", "click", (b) => { Object.assign(lgUi, { view: "frags", fq: lgShort(D.mn.find((m) => m.id === +b.dataset.lgMn).n) }); renderTab(); top(); });
  all("[data-lg-mkt]", "click", (b) => { const f = D.logs.find((x) => x.id === +b.dataset.lgMkt); openMarket(f.id, f.n, f.i); });
  all("[data-lg-st]", "change", (b) => { const s = perso("logosStock"), n = Math.min(200, Math.max(0, Math.floor(+b.value || 0))); n ? (s[b.dataset.lgSt] = n) : delete s[b.dataset.lgSt]; persoSave("logosStock", s);
    setTimeout(() => { const id = document.activeElement?.dataset?.lgSt; renderTab(); if (id) document.querySelector(`[data-lg-st="${id}"]`)?.focus({ preventScroll: true }); }); });
  document.getElementById("lgAll")?.addEventListener("click", () => { lgUi.fq = ""; renderTab(); });
  document.getElementById("lgZero")?.addEventListener("click", () => { if (confirm("Reset all your mnemes to zero?")) { persoSave("logosStock", {}); renderTab(); } });
}

/* Jobs fantômes */
const pjUi = { view: "jobs", job: 1, q: "", tag: "all" };
const PJ_TAGS = [["soin", "Healing"], ["vie", "Raising"], ["def", "Protecting yourself, weakening the enemy"], ["att", "Increasing damage"], ["cristal", "Buffs near a crystal"], ["feu", "🔥 Fire"], ["glace", "❄️ Ice"], ["foudre", "⚡ Lightning"], ["vent", "🌪️ Wind"], ["lumiere", "Strong against undead"]];
const PJ_CE = [480, 720]; // expérience de soutien d'une confrontation : sud, nord (un aléa en vaut le tiers)
// Le freelance n'a pas d'expérience : il gagne un niveau à chaque job fini
const pjMastered = (D, lv) => D.jobs.filter((j) => j.id && lv[j.id] >= j.max).length;
const pjLevel = (D, lv, j) => j.id ? lv[j.id] || 0 : 1 + pjMastered(D, lv);
const pjLeft = (j, l) => j.xp.slice(Math.max(l, 1) - 1).reduce((s, x) => s + x, 0);
const pjNum = (n) => n.toLocaleString("en-GB");
function fantomeHtml() {
  const g = loadToolData("fantome"); if (!g.d) return dataWait(g);
  const D = g.d, lv = perso("fantomeLv");
  return `${opsSeg("data-pj-view", pjUi.view, [["jobs", "🎭 The jobs"], ["acts", "🎴 All actions"]])}${pjUi.view === "acts" ? pjActsHtml(D, lv) : pjJobsHtml(D, lv)}
    <p class="muted small">Names, levels, effects and experience: game data. How to get them: <a href="${PJ_WIKI}" target="_blank" rel="noopener">Console Games Wiki ↗</a>.</p>`;
}
const pjAct = (a, l, sub) => `<div class="hs-plot${!sub && l < a.l ? " pj-off" : ""}"><div class="gather-item"><img src="${opsPic(a.i)}" alt="" loading="lazy"><b>${esc(a.n)}</b>${sub ? "" : `<span class="tag${l >= a.l ? " ok" : ""}">lv. ${a.l}</span>`}</div>
    <div class="muted small">${sub ? `${esc(sub)} · ` : ""}${opsTime(a)}</div>${opsEff(a.d)}</div>`;
function pjJobsHtml(D, lv) {
  const have = D.jobs.filter((j) => pjLevel(D, lv, j) > 0).length, m = pjMastered(D, lv), full = m + (m === D.jobs.length - 1 ? 1 : 0), left = D.jobs.reduce((s, j) => s + (j.id ? pjLeft(j, lv[j.id] || 0) : 0), 0);
  const cell = (j) => { const l = pjLevel(D, lv, j);
    return `<div class="pj-job${pjUi.job === j.id ? " on" : ""}${l >= j.max ? " done" : ""}"><button data-pj-job="${j.id}" aria-pressed="${pjUi.job === j.id}"><img src="${opsPic(j.i)}" alt="" loading="lazy"><b>${esc(j.n)}</b></button>
      ${j.id ? `<select data-pj-lv="${j.id}" aria-label="My level in ${esc(j.n)}"><option value="0">Not unlocked</option>${Array.from({ length: j.max }, (_, i) => `<option value="${i + 1}" ${l === i + 1 ? "selected" : ""}>${i + 1 === j.max ? `Lv. ${j.max} · max ✓` : `Lv. ${i + 1} / ${j.max}`}</option>`).join("")}</select>` : `<span class="muted small">Lv. ${l} / ${j.max}</span>`}</div>`; };
  const j = D.jobs.find((x) => x.id === pjUi.job), l = pjLevel(D, lv, j), need = j.id ? pjLeft(j, l) : 0, ce = (x, i) => pjNum(Math.ceil(x / PJ_CE[i]));
  return `<div class="panel pj-sum"><b>${have} / ${D.jobs.length} jobs unlocked</b><b>${full} at maximum</b><b class="ok-text">+${full * 2}% damage and healing</b>
      <span class="muted small">${left ? `To finish everything: ${pjNum(left)} points, that is about ${ce(left, 1)} encounters in North Horn.` : "Everything is finished, well done!"}</span></div>
    ${[["South Horn", (x) => x.id < 16], ["North Horn", (x) => x.id >= 16]].map(([t, f]) => `<h3 class="lo-h">${t}</h3><div class="pj-grid">${D.jobs.filter(f).map(cell).join("")}</div>`).join("")}
    <p class="muted small">Choose your level in each box. Click a job to see its actions.</p>
    <div class="panel pj-one" id="pjOne"><div class="pj-head"><img src="${opsPic(j.i)}" alt=""><div><h3>Phantom ${esc(j.n)}</h3><div class="muted small">${l ? `Level ${l} out of ${j.max}` : `Not unlocked · ${j.max} levels`}</div></div><button class="ghost small" id="pjUp">↑ The jobs</button></div>
      <p>${esc(j.d)}</p>
      <p class="pj-how"><b>How to get it:</b> ${j.how[1] ? `<img src="${opsPic(j.how[1])}" alt=""> ` : ""}${esc(j.how[0])}.</p>
      <p><b>To finish it:</b> ${!j.id ? "it goes up on its own, one level for each other job brought to maximum." : need ? `${pjNum(need)} more points, that is about ${ce(need, 0)} encounters in South Horn or ${ce(need, 1)} in North Horn. A FATE is worth a third of an encounter.` : "done ✓"}</p>
      <h4>Its actions</h4><div class="hs-list">${j.a.map((a) => pjAct(a, l) + (a.s || []).map((s) => pjAct(s, l, j.id === 21 ? `Upgraded version of ${a.n}` : `With ${a.n}`)).join("")).join("")}</div>
      ${j.t.length ? `<h4>Its permanent bonuses</h4><div class="hs-list">${j.t.map((t) => `<div class="hs-plot${l < t.l ? " pj-off" : ""}"><div class="gather-item"><img src="${opsPic(t.i)}" alt="" loading="lazy"><b>${esc(t.n)}</b><span class="tag${l >= t.l ? " ok" : ""}">lv. ${t.l}</span></div>${opsEff(t.d)}</div>`).join("")}</div>` : ""}</div>`;
}
function pjActsHtml(D, lv) {
  const q = lostNorm(pjUi.q.trim()), ok = (a) => (pjUi.tag === "all" || a.t.includes(pjUi.tag)) && (!q || lostNorm(`${a.n} ${a.d}`).includes(q));
  const rows = D.jobs.flatMap((j) => j.a.flatMap((a) => [[j, a, a], ...(a.s || []).map((s) => [j, s, a])])).filter(([j, a]) => ok(a) || (pjUi.tag === "all" && q && lostNorm(j.n).includes(q)));
  return `<div class="toolbar"><input id="pjQ" placeholder="Action, effect or job…" value="${esc(pjUi.q)}">${lostSel("pjTag", "What it is for", [["all", "All uses"], ...PJ_TAGS], pjUi.tag)}</div>
    <p class="muted small">${rows.length} action${rows.length > 1 ? "s" : ""}. Fire, ice, lightning and wind actions deal 30% more damage to an enemy weak to them.</p>
    <div class="hs-list">${rows.map(([j, a, p]) => { const got = pjLevel(D, lv, j) >= p.l;
      return `<div class="hs-plot"><div class="gather-item"><img src="${opsPic(a.i)}" alt="" loading="lazy"><b>${esc(a.n)}</b>${got ? `<span class="tag ok">✓ I have it</span>` : ""}</div>
        <button class="linkish pj-from" data-pj-job="${j.id}"><img src="${opsPic(j.i)}" alt="" loading="lazy">${esc(j.n)}, level ${p.l}</button>
        <div class="muted small">${a !== p ? `${j.id === 21 ? "Upgraded version of" : "With"} ${esc(p.n)} · ` : ""}${opsTime(a)}</div>${opsEff(a.d)}</div>`; }).join("") || `<p class="muted">No action for these filters.</p>`}</div>`;
}
function bindFantome($tab) {
  if (!toolData.fantome?.d) return;
  const all = (s, ev, f) => $tab.querySelectorAll(s).forEach((b) => b.addEventListener(ev, () => f(b)));
  all("[data-pj-view]", "click", (b) => { pjUi.view = b.dataset.pjView; renderTab(); });
  all("[data-pj-job]", "click", (b) => { pjUi.job = +b.dataset.pjJob; pjUi.view = "jobs"; renderTab(); document.getElementById("pjOne")?.scrollIntoView({ block: "start", behavior: "smooth" }); });
  all("[data-pj-lv]", "change", (b) => { const v = perso("fantomeLv"); +b.value ? (v[b.dataset.pjLv] = +b.value) : delete v[b.dataset.pjLv]; persoSave("fantomeLv", v); renderTab(); });
  liveInput("pjQ", (v) => { pjUi.q = v; });
  document.getElementById("pjTag")?.addEventListener("change", (e) => { pjUi.tag = e.target.value; renderTab(); });
  document.getElementById("pjUp")?.addEventListener("click", () => document.querySelector(".bz-page")?.scrollIntoView({ block: "start", behavior: "smooth" }));
}
