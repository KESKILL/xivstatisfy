/* ---------- Eurêka : actions Logos, et Lunule : jobs fantômes ----------
   Données : public/data/logos.json et fantome.json. Noms, effets, niveaux et icônes : données du jeu (XIVAPI).
   Recettes et provenance des éclats : ffxiv.consolegameswiki.com. */
const LG_WIKI = "https://ffxiv.consolegameswiki.com/wiki/Logos_Actions", PJ_WIKI = "https://ffxiv.consolegameswiki.com/wiki/Phantom_Job";
const lgUi = { view: "acts", q: "", role: "all", show: "all", fq: "", a: "", b: "" };
const LG_ODDS = [100, 100, 100, 100, 70, 50, 30]; // réussite selon le nombre de mnémés
const LG_STEPS = [[10, "première amélioration de l'arme"], [20, "deuxième amélioration de l'arme"], [30, "troisième amélioration de l'arme"], [50, "les tenues élémentaires"], [56, "les tenues élémentaires +1"]];
const opsPic = (i) => ICON6(String(i).padStart(6, "0"));
const opsSeg = (attr, cur, list) => `<div class="picker-row"><div class="seg">${list.map(([k, l]) => `<button class="${cur === k ? "active" : ""}" aria-pressed="${cur === k}" ${attr}="${k}">${l.replace(/^[^\p{L}\d]+/u, "")}</button>`).join("")}</div></div>`;
const opsEff = (d) => { const e = esc(d).replace(/\n+/g, "<br>"); return d.length > 200 ? `<details class="small lo-eff"><summary>Voir l'effet</summary><div>${e}</div></details>` : `<div class="small lo-eff">${e}</div>`; };
const opsTime = (a) => `${a.ca ? `incantation ${lostSecs(a.ca)}` : "instantané"}${a.re ? ` · recharge ${lostSecs(a.re)}` : ""}`;
const lgShort = (n) => n.replace(/^Évocation Logos\s*:\s*/, "");
const lgFrag = (n) => cap1(n.replace("Éclat Logos ", "").replace(" non identifié", "").replace(/^(de |d')/, ""));
const cap1 = (s) => s[0].toUpperCase() + s.slice(1);
const lgCount = (r) => r.reduce((s, [, n]) => s + n, 0);

function logosHtml() {
  const g = loadToolData("logos"); if (!g.d) return dataWait(g);
  const body = { acts: lgActsHtml, frags: lgFragsHtml, make: lgMakeHtml }[lgUi.view](g.d, perso("logosHave"));
  return `${opsSeg("data-lg-view", lgUi.view, [["acts", "🎴 Les actions"], ["frags", "💎 Où trouver les éclats"], ["make", "🧪 Fabriquer"]])}${body}
    <p class="muted small">Noms et effets : données du jeu. Recettes et lieux : <a href="${LG_WIKI}" target="_blank" rel="noopener">Console Games Wiki ↗</a>.</p>`;
}
// Une recette : les mnémés avec leur image. Un clic montre où les trouver
const lgRecipe = (D, r) => `<div class="lg-rec">${r.map(([id, n]) => { const m = D.mn.find((x) => x.id === id);
  return `<button class="lg-mn" data-lg-mn="${id}" title="Où trouver ce mnémé"><img src="${opsPic(m.i)}" alt="" loading="lazy">${n > 1 ? `<b>${n} ×</b> ` : ""}${esc(lgShort(m.n))}</button>`; }).join(`<span class="muted">+</span>`)}</div>`;
function lgActsHtml(D, have) {
  const q = lostNorm(lgUi.q.trim()), n = D.acts.filter((a) => have[a.id]).length, next = LG_STEPS.find(([k]) => n < k);
  const list = D.acts.filter((a) => (lgUi.role === "all" || a.r.includes(lgUi.role)) && (lgUi.show === "all" || !!have[a.id] === (lgUi.show === "have")) && (!q || lostNorm(`${a.n} ${a.d}`).includes(q)));
  const card = (a) => `<div class="hs-plot">
      <div class="gather-item"><img src="${opsPic(a.i)}" alt="" loading="lazy"><b>${esc(lgShort(a.n))}</b><label class="fish-got"><input type="checkbox" data-lg-have="${a.id}" ${have[a.id] ? "checked" : ""}> je l'ai</label></div>
      <div class="muted small">N° ${a.id} · ${a.u ? `${a.u} utilisation${a.u > 1 ? "s" : ""}` : "utilisations illimitées"} · ${opsTime(a)}<br>Pour : ${a.r.length === 5 ? "tous les jobs" : LOST_ROLES.filter(([k]) => a.r.includes(k)).map(([, l]) => l.toLowerCase()).join(", ")}</div>
      ${opsEff(a.d)}
      <div class="small"><b>${a.rec.length > 1 ? "Recettes, au choix" : "Recette"}</b>${a.rec.map((r) => lgRecipe(D, r)).join("")}</div></div>`;
  return `<div class="toolbar"><input id="lgQ" placeholder="Nom ou effet…" value="${esc(lgUi.q)}">
      ${lostSel("lgRole", "Rôle", [["all", "Tous les rôles"], ...LOST_ROLES], lgUi.role)}
      ${lostSel("lgShow", "Découvertes ou non", [["all", "Toutes"], ["miss", "Il me manque"], ["have", "Je les ai"]], lgUi.show)}</div>
    <p class="muted small">${n} / ${D.acts.length} découvertes.${next ? ` Encore ${next[0] - n} pour la suite : ${next[1]}.` : " Tu les as toutes !"} Clique sur un mnémé pour savoir où le trouver.</p>
    ${[[1, "Mémoires", "une seule à la fois"], [0, "Égide et évocations", ""]].map(([w, l, s]) => { const x = list.filter((a) => a.w === w); return x.length ? `<h3 class="lo-h">${l} <span class="muted small">${x.length}${s ? ` · ${s}` : ""}</span></h3><div class="hs-list">${x.map(card).join("")}</div>` : ""; }).join("") || `<p class="muted">Aucune action pour ces filtres.</p>`}`;
}
function lgFragsHtml(D) {
  const q = lostNorm(lgUi.fq.trim()), M = new Map(D.mn.map((m) => [m.id, m]));
  const list = D.logs.filter((f) => !q || lostNorm([f.n, ...f.a.map((i) => M.get(i).n)].join(" ")).includes(q));
  const card = (f) => `<div class="hs-plot">
      <div class="gather-item"><img src="${opsPic(f.i)}" alt="" loading="lazy"><b>${esc(lgFrag(f.n))}</b><button class="linkish" data-lg-mkt="${f.id}">prix au marché</button></div>
      <div class="small lo-give"><b>Donne un mnémé au hasard</b>${f.a.map((i) => `<div class="lg-line${q && lostNorm(M.get(i).n).includes(q) ? " lo-ok" : ""}"><img src="${opsPic(M.get(i).i)}" alt="" loading="lazy">${esc(lgShort(M.get(i).n))}</div>`).join("")}</div>
      <div class="small lo-src"><b>Où le trouver</b><ul>${f.nm.length ? `<li>${f.nm[0] > 54 ? "Hydatos" : "Pyros"}, monstres notoires : ${f.nm.map((i) => esc(EUREKA_NMS.find((n) => n[0] === i)[4])).join(", ")}</li>` : ""}${f.src.map((x) => `<li>${esc(x)}</li>`).join("")}</ul></div></div>`;
  return `<div class="toolbar"><input id="lgFq" placeholder="Éclat ou mnémé…" value="${esc(lgUi.fq)}">${lgUi.fq ? `<button class="ghost small" id="lgAll">Tout afficher</button>` : ""}</div>
    <p class="muted small">Fais analyser tes éclats par Drake, au camp de Pyros ou d'Hydatos : chacun devient un mnémé. « Transformé » veut dire que l'ennemi a changé d'apparence avec la météo.</p>
    <div class="hs-list lo-frags">${list.map(card).join("") || `<p class="muted">Aucun éclat pour cette recherche.</p>`}</div>`;
}
function lgMakeHtml(D, have) {
  const st = perso("logosStock"), A = new Map(D.acts.map((a) => [String(a.id), a]));
  const can = (r, s = st) => r.every(([id, n]) => (s[id] || 0) >= n);
  const opts = (cur) => `<option value="">Choisir…</option>${D.acts.map((a) => `<option value="${a.id}" ${cur === String(a.id) ? "selected" : ""}>${esc(lgShort(a.n))}</option>`).join("")}`;
  const a = A.get(lgUi.a), b = A.get(lgUi.b), hasStock = Object.keys(st).length > 0;
  // Parmi toutes les recettes : d'abord celles que la réserve permet, puis le moins de mnémés
  const pairs = (a?.rec || [null]).flatMap((x) => (b?.rec || [null]).map((y) => { const need = {}; [...(x || []), ...(y || [])].forEach(([id, n]) => { need[id] = (need[id] || 0) + n; });
    return { x, y, n: lgCount(x || []) + lgCount(y || []), ok: can(Object.entries(need)) }; })).sort((p, r) => (r.ok - p.ok) || (p.n - r.n));
  const best = (a || b) && pairs[0], twoWis = a && b && a.w && b.w;
  const plan = best ? `<div class="lg-plan">${[[a, best.x], [b, best.y]].filter(([k]) => k).map(([k, r]) => `<div><div class="gather-item"><img src="${opsPic(k.i)}" alt=""><b>${esc(lgShort(k.n))}</b></div>${lgRecipe(D, r)}</div>`).join("")}
      <p><b class="${best.n <= 3 ? "ok-text" : ""}">${LG_ODDS[best.n]} % de réussite</b> avec ${best.n} mnémé${best.n > 1 ? "s" : ""}.${best.n > 3 ? " Si ça rate, tu perds tout. Pour les équiper en même temps, il faut pourtant les fabriquer ensemble. Si tu veux seulement les découvrir, fais-les une par une." : ""}${hasStock ? (best.ok ? " Tu as tout ce qu'il faut." : " Il te manque des mnémés.") : ""}${twoWis ? " Attention : deux Mémoires ne s'utilisent pas en même temps." : ""}</p></div>` : `<p class="muted small">Choisis une ou deux actions : l'appli te donne la recette la plus courte et tes chances.</p>`;
  const made = D.acts.filter((k) => k.rec.some((r) => can(r))).sort((p, r) => !!have[p.id] - !!have[r.id]);
  return `<div class="panel"><h3>Préparer deux actions</h3>
      <div class="toolbar"><select id="lgA" aria-label="Première action">${opts(lgUi.a)}</select><select id="lgB" aria-label="Deuxième action">${opts(lgUi.b)}</select></div>${plan}</div>
    <div class="panel"><h3>Mes mnémés</h3><p class="muted small">Note ce que tu as en réserve : l'appli te dit ce que tu peux fabriquer. C'est gardé sur cet appareil.</p>
      <div class="lg-stock">${D.mn.map((m) => `<label><img src="${opsPic(m.i)}" alt="" loading="lazy"><span>${esc(lgShort(m.n))}</span><input type="number" min="0" max="200" inputmode="numeric" data-lg-st="${m.id}" value="${st[m.id] || ""}" placeholder="0" aria-label="${esc(m.n)}"></label>`).join("")}</div>
      ${hasStock ? `<button class="ghost small" id="lgZero">Tout remettre à zéro</button>` : ""}</div>
    ${hasStock ? `<div class="panel"><h3>Tu peux fabriquer <span class="muted small">${made.length}</span></h3>${made.length ? `<div class="hs-list">${made.map((k) => `<div class="hs-plot"><div class="gather-item"><img src="${opsPic(k.i)}" alt="" loading="lazy"><b>${esc(lgShort(k.n))}</b>${have[k.id] ? "" : `<span class="tag ok">nouvelle</span>`}</div>${k.rec.filter((r) => can(r)).map((r) => lgRecipe(D, r)).join("")}</div>`).join("")}</div>` : `<p class="muted">Rien pour l'instant avec ces mnémés.</p>`}</div>` : ""}`;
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
  document.getElementById("lgZero")?.addEventListener("click", () => { if (confirm("Remettre tous tes mnémés à zéro ?")) { persoSave("logosStock", {}); renderTab(); } });
}

/* Jobs fantômes */
const pjUi = { view: "jobs", job: 1, q: "", tag: "all" };
const PJ_TAGS = [["soin", "Soigner"], ["vie", "Ranimer"], ["def", "Se protéger, affaiblir l'ennemi"], ["att", "Augmenter les dégâts"], ["cristal", "Bonus près d'un cristal"], ["feu", "🔥 Feu"], ["glace", "❄️ Glace"], ["foudre", "⚡ Foudre"], ["vent", "🌪️ Vent"], ["lumiere", "Fort contre les morts-vivants"]];
const PJ_CE = [480, 720]; // expérience de soutien d'une confrontation : sud, nord (un aléa en vaut le tiers)
// Le freelance n'a pas d'expérience : il gagne un niveau à chaque job fini
const pjMastered = (D, lv) => D.jobs.filter((j) => j.id && lv[j.id] >= j.max).length;
const pjLevel = (D, lv, j) => j.id ? lv[j.id] || 0 : 1 + pjMastered(D, lv);
const pjLeft = (j, l) => j.xp.slice(Math.max(l, 1) - 1).reduce((s, x) => s + x, 0);
const pjNum = (n) => n.toLocaleString("fr-FR");
function fantomeHtml() {
  const g = loadToolData("fantome"); if (!g.d) return dataWait(g);
  const D = g.d, lv = perso("fantomeLv");
  return `${opsSeg("data-pj-view", pjUi.view, [["jobs", "🎭 Les jobs"], ["acts", "🎴 Toutes les actions"]])}${pjUi.view === "acts" ? pjActsHtml(D, lv) : pjJobsHtml(D, lv)}
    <p class="muted small">Noms, niveaux, effets et expérience : données du jeu. Obtention : <a href="${PJ_WIKI}" target="_blank" rel="noopener">Console Games Wiki ↗</a>.</p>`;
}
const pjAct = (a, l, sub) => `<div class="hs-plot${!sub && l < a.l ? " pj-off" : ""}"><div class="gather-item"><img src="${opsPic(a.i)}" alt="" loading="lazy"><b>${esc(a.n)}</b>${sub ? "" : `<span class="tag${l >= a.l ? " ok" : ""}">niv. ${a.l}</span>`}</div>
    <div class="muted small">${sub ? `${esc(sub)} · ` : ""}${opsTime(a)}</div>${opsEff(a.d)}</div>`;
function pjJobsHtml(D, lv) {
  const have = D.jobs.filter((j) => pjLevel(D, lv, j) > 0).length, m = pjMastered(D, lv), full = m + (m === D.jobs.length - 1 ? 1 : 0), left = D.jobs.reduce((s, j) => s + (j.id ? pjLeft(j, lv[j.id] || 0) : 0), 0);
  const cell = (j) => { const l = pjLevel(D, lv, j);
    return `<div class="pj-job${pjUi.job === j.id ? " on" : ""}${l >= j.max ? " done" : ""}"><button data-pj-job="${j.id}" aria-pressed="${pjUi.job === j.id}"><img src="${opsPic(j.i)}" alt="" loading="lazy"><b>${esc(j.n)}</b></button>
      ${j.id ? `<select data-pj-lv="${j.id}" aria-label="Mon niveau en ${esc(j.n)}"><option value="0">Pas débloqué</option>${Array.from({ length: j.max }, (_, i) => `<option value="${i + 1}" ${l === i + 1 ? "selected" : ""}>${i + 1 === j.max ? `Niv. ${j.max} · max ✓` : `Niv. ${i + 1} / ${j.max}`}</option>`).join("")}</select>` : `<span class="muted small">Niv. ${l} / ${j.max}</span>`}</div>`; };
  const j = D.jobs.find((x) => x.id === pjUi.job), l = pjLevel(D, lv, j), need = j.id ? pjLeft(j, l) : 0, ce = (x, i) => pjNum(Math.ceil(x / PJ_CE[i]));
  return `<div class="panel pj-sum"><b>${have} / ${D.jobs.length} jobs débloqués</b><b>${full} au maximum</b><b class="ok-text">+${full * 2} % de dégâts et de soins</b>
      <span class="muted small">${left ? `Pour tout finir : ${pjNum(left)} points, soit environ ${ce(left, 1)} confrontations au nord de l'île.` : "Tout est fini, bravo !"}</span></div>
    ${[["Sud de l'île", (x) => x.id < 16], ["Nord de l'île", (x) => x.id >= 16]].map(([t, f]) => `<h3 class="lo-h">${t}</h3><div class="pj-grid">${D.jobs.filter(f).map(cell).join("")}</div>`).join("")}
    <p class="muted small">Choisis ton niveau dans chaque case. Clique sur un job pour voir ses actions.</p>
    <div class="panel pj-one" id="pjOne"><div class="pj-head"><img src="${opsPic(j.i)}" alt=""><div><h3>${esc(j.n)} fantôme</h3><div class="muted small">${l ? `Niveau ${l} sur ${j.max}` : `Pas débloqué · ${j.max} niveaux`}</div></div><button class="ghost small" id="pjUp">↑ Les jobs</button></div>
      <p>${esc(j.d)}</p>
      <p class="pj-how"><b>Comment l'avoir :</b> ${j.how[1] ? `<img src="${opsPic(j.how[1])}" alt=""> ` : ""}${esc(j.how[0])}.</p>
      <p><b>Pour le finir :</b> ${!j.id ? "il monte tout seul, d'un niveau à chaque autre job mis au maximum." : need ? `encore ${pjNum(need)} points, soit environ ${ce(need, 0)} confrontations au sud ou ${ce(need, 1)} au nord. Un aléa vaut un tiers de confrontation.` : "c'est fait ✓"}</p>
      <h4>Ses actions</h4><div class="hs-list">${j.a.map((a) => pjAct(a, l) + (a.s || []).map((s) => pjAct(s, l, j.id === 21 ? `Version améliorée de ${a.n}` : `Avec ${a.n}`)).join("")).join("")}</div>
      ${j.t.length ? `<h4>Ses bonus permanents</h4><div class="hs-list">${j.t.map((t) => `<div class="hs-plot${l < t.l ? " pj-off" : ""}"><div class="gather-item"><img src="${opsPic(t.i)}" alt="" loading="lazy"><b>${esc(t.n)}</b><span class="tag${l >= t.l ? " ok" : ""}">niv. ${t.l}</span></div>${opsEff(t.d)}</div>`).join("")}</div>` : ""}</div>`;
}
function pjActsHtml(D, lv) {
  const q = lostNorm(pjUi.q.trim()), ok = (a) => (pjUi.tag === "all" || a.t.includes(pjUi.tag)) && (!q || lostNorm(`${a.n} ${a.d}`).includes(q));
  const rows = D.jobs.flatMap((j) => j.a.flatMap((a) => [[j, a, a], ...(a.s || []).map((s) => [j, s, a])])).filter(([j, a]) => ok(a) || (pjUi.tag === "all" && q && lostNorm(j.n).includes(q)));
  return `<div class="toolbar"><input id="pjQ" placeholder="Action, effet ou job…" value="${esc(pjUi.q)}">${lostSel("pjTag", "À quoi ça sert", [["all", "Tous les usages"], ...PJ_TAGS], pjUi.tag)}</div>
    <p class="muted small">${rows.length} action${rows.length > 1 ? "s" : ""}. Les actions de feu, glace, foudre et vent font 30 % de dégâts en plus sur un ennemi qui y est sensible.</p>
    <div class="hs-list">${rows.map(([j, a, p]) => { const got = pjLevel(D, lv, j) >= p.l;
      return `<div class="hs-plot"><div class="gather-item"><img src="${opsPic(a.i)}" alt="" loading="lazy"><b>${esc(a.n)}</b>${got ? `<span class="tag ok">✓ je l'ai</span>` : ""}</div>
        <button class="linkish pj-from" data-pj-job="${j.id}"><img src="${opsPic(j.i)}" alt="" loading="lazy">${esc(j.n)}, niveau ${p.l}</button>
        <div class="muted small">${a !== p ? `${j.id === 21 ? "Version améliorée de" : "Avec"} ${esc(p.n)} · ` : ""}${opsTime(a)}</div>${opsEff(a.d)}</div>`; }).join("") || `<p class="muted">Aucune action pour ces filtres.</p>`}</div>`;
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
