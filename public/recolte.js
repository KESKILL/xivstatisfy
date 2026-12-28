/* ---------- Récolte : où trouver chaque objet, ma liste, collection et réduction, carnet ----------
   Données : public/data/recolte.json (fichiers de FFXIV Teamcraft, licence MIT, comparés aux données du jeu). Les horaires sont dans tools.js. */
const GA_VIEWS = [["find", "Où récolter"], ["hours", "Horaires"], ["list", "Ma liste"], ["coll", "Collection et réduction"], ["log", "Carnet"]];
const GA_TYPE = ["⛏️ Mineur · minerai", "⛏️ Mineur · pierre", "🪓 Botaniste · coupe", "🪓 Botaniste · fauche", "🔱 Pêcheur · harpon", "🔱 Pêcheur · harpon"];
const GA_LOG = ["⛏️ Minerai", "⛏️ Pierre", "🪓 Coupe", "🪓 Fauche"];
const GA_LV = Array.from({ length: 10 }, (_, i) => [i, `Niv. ${i * 10 + 1} à ${i * 10 + 10}`]);
const gaUi = { q: "", job: "all", lv: "all", sel: null, map: null, coll: "col", collLv: "9", log: "0", todo: "all", max: 60 };
const gaView = () => { const v = localStorage.getItem("gaView"); return GA_VIEWS.some(([k]) => k === v) ? v : "find"; };
const gaD = () => toolData.recolte?.d;
const gaJobOk = (n, job) => job === "all" || (n.t < 2 ? "min" : n.t < 4 ? "bot" : "spear") === job;
const gaPlace = (n) => { const D = gaD(), z = D.maps[n.m][0]; return `${z}${n.p && n.p !== z ? ` · ${n.p}` : ""} (${n.x} ; ${n.y})`; };
const gaIcon = (i) => ICON6(gaD().items[i][1]);
let gaIdx = null;
// objet → points où il se trouve (les points sans horaires d'abord)
function gaNodes(i) {
  if (!gaIdx) {
    gaIdx = new Map();
    for (const n of gaD().nodes) for (const x of [...n.i, ...(n.h || [])]) { if (!gaIdx.has(x)) gaIdx.set(x, []); gaIdx.get(x).push(n); }
    for (const l of gaIdx.values()) l.sort((a, b) => !!a.s - !!b.s || a.l - b.l);
  }
  return gaIdx.get(+i) || [];
}
const gaTimed = (i) => { const l = gaNodes(i); return l.length > 0 && l.every((n) => n.s); };
function gaWhen(n, now = Date.now()) {
  const w = nodeWindow(n, now);
  return `<span class="tag ${w.open ? "ok" : ""}">${w.open ? `ouvert · encore ${inTxt(w.end - now)}` : `dans ${inTxt(w.start - now)}`}</span>`;
}
function recolteHtml() {
  const v = gaView(), seg = `<div class="picker-row"><div class="seg">${GA_VIEWS.map(([k, l]) => `<button class="${v === k ? "active" : ""}" data-ga-view="${k}">${l}</button>`).join("")}</div></div>`;
  if (v === "hours") return seg + gatherHtml();
  const g = loadToolData("recolte"); if (!g.d) return seg + dataWait(g);
  return `${seg}<div class="ga-page">${v === "list" ? gaListHtml() : v === "coll" ? gaCollHtml() : v === "log" ? gaLogHtml() : gaFindHtml()}
    <p class="muted small">Données <a href="https://ffxivteamcraft.com/gathering-location" target="_blank" rel="noopener">FFXIV Teamcraft ↗</a> (licence MIT), figées au moment où la page a été faite : un point ajouté par un futur patch n'y sera pas.</p></div>`;
}

/* ----- Où récolter ----- */
function gaHits() {
  const D = gaD(), q = crNorm(gaUi.q); if (q.length < 2 && gaUi.lv === "all") return null;
  gaNodes(0);
  return [...gaIdx.keys()].filter((i) => { const x = D.items[i]; return x && (!q || crNorm(x[0]).includes(q)) && (gaUi.lv === "all" || Math.floor((Math.max(1, x[3]) - 1) / 10) === +gaUi.lv) && gaNodes(i).some((n) => gaJobOk(n, gaUi.job)); })
    .sort((a, b) => (q ? crNorm(D.items[b][0]).startsWith(q) - crNorm(D.items[a][0]).startsWith(q) : 0) || D.items[a][3] - D.items[b][3] || D.items[a][0].localeCompare(D.items[b][0]));
}
const gaLvTxt = (x) => x[3] ? `niv. ${x[3]}${x[4] ? " " + "★".repeat(x[4]) : ""}` : "";
function gaFindHtml() {
  const D = gaD(), hits = gaHits(), row = (i) => `<button class="cr-hit" data-ga-item="${i}"><img src="${gaIcon(i)}" alt="" loading="lazy"><span><b>${esc(D.items[i][0])}</b><span class="muted small">${[gaLvTxt(D.items[i]), gaTimed(i) ? "⏰ à horaires" : ""].filter(Boolean).join(" · ")}</span></span></button>`;
  return `<div class="toolbar"><input id="gfQ" placeholder="Objet à récolter…" aria-label="Objet à récolter" value="${esc(gaUi.q)}">
      ${lostSel("gfJob", "Métier", [["all", "Tous les métiers"], ["min", "⛏️ Mineur"], ["bot", "🪓 Botaniste"], ["spear", "🔱 Harpon"]], gaUi.job)}
      ${lostSel("gfLv", "Niveau", [["all", "Tous les niveaux"], ...GA_LV], gaUi.lv)}</div>
    ${gaUi.sel ? gaItemHtml(gaUi.sel) : !hits ? `<p class="muted">Écris le nom d'un objet, ou choisis un niveau pour voir tout ce qui s'y récolte.</p>`
      : hits.length ? `<div class="cr-hits ga-hits">${hits.slice(0, gaUi.max).map(row).join("")}</div>${hits.length > gaUi.max ? `<button class="ghost small" id="gfMore">Voir plus (${hits.length - gaUi.max} restants)</button>` : ""}` : `<p class="muted">Rien ne correspond. Cet objet ne se récolte peut-être pas (monstre, achat ou fabrication).</p>`}`;
}
function gaItemHtml(i) {
  const D = gaD(), x = D.items[i], ns = gaNodes(i), inList = perso("gatherList")[i], fav = perso("gatherFav")[i], got = perso("gatherLog")[i];
  const c = D.col[i], red = D.red[i], inLog = D.log.some((l) => l.some((p) => p[1].includes(+i)));
  return `<button class="ghost small" id="gfBack">← Retour à la recherche</button>
    <div class="panel ga-item"><div class="gather-item"><img src="${gaIcon(i)}" alt=""><b>${esc(x[0])}</b></div>
      <div class="muted small">${[gaLvTxt(x), x[5] ? `savoir-faire ${num(x[5])} nécessaire` : ""].filter(Boolean).join(" · ")}</div>
      <div class="cr-btns"><button class="ghost small" data-ga-add="${i}">${inList ? "✓ Dans ma liste" : "🧺 Ajouter à ma liste"}</button>
        ${ns.some((n) => n.s) ? `<button class="ghost small" data-ga-fav="${i}" aria-pressed="${!!fav}">${fav ? "🔔 Alerte activée" : "🔕 M'alerter à l'ouverture"}</button>` : ""}
        ${x[2] ? `<button class="ghost small" data-ga-mkt="${i}">💰 Prix au marché</button>` : ""}
        ${inLog ? `<label class="fish-got"><input type="checkbox" data-ga-log="${i}" ${got ? "checked" : ""}> Récolté dans le carnet</label>` : ""}</div>
      ${c ? `<div class="small">🎁 Objet de collection : ${gaScrip(c)}</div>` : ""}
      ${red ? `<div class="small">♻️ Réduction éthérée : ${red.map((r) => esc(D.items[r][0])).join(", ")}</div>` : ""}</div>
    <div class="hs-list">${ns.map((n) => gaNodeHtml(n, i)).join("")}</div>`;
}
function gaNodeHtml(n, i) {
  const D = gaD(), a = D.ae[n.a], others = [...n.i, ...(n.h || [])].filter((x) => x !== +i);
  return `<div class="hs-plot"><div class="tool-top"><b>${esc(D.maps[n.m][0])}</b>${n.s ? gaWhen(n) : ""}</div>
      <div class="small">${n.p && n.p !== D.maps[n.m][0] ? `${esc(n.p)} · ` : ""}X ${n.x} ; Y ${n.y}</div>
      <div class="muted small">${GA_TYPE[n.t]} · point de niv. ${n.l}${n.k ? ` · ${GATHER_KIND[n.k]}` : ""}
        ${a ? `<br>Éthérite la plus proche : ${esc(a[0])}` : ""}
        ${n.s ? `<br>Heure d'Eorzéa : ${n.s.map((s) => `${s} h`).join(", ")} pendant ${n.d / 60} h` : ""}
        ${n.f ? `<br>📕 Il faut : ${esc(D.items[n.f][0])}` : ""}
        ${(n.h || []).includes(+i) ? "<br>Objet caché : il n'apparaît pas à chaque fois" : ""}
        ${n.b ? `<br>Bonus possibles : ${n.b.map((b) => esc(D.bonus[b])).join(" ; ")}` : ""}</div>
      ${others.length ? `<details class="small"><summary>Aussi ici (${others.length})</summary>${others.map((x) => `<button class="linkish ga-other" data-ga-item="${x}">${esc(D.items[x][0])}</button>`).join("")}</details>` : ""}
      ${gaUi.map === n.id ? gaMapHtml(n) : `<button class="ghost small" data-ga-map="${n.id}">🗺️ Voir la carte</button>`}</div>`;
}
function gaMapHtml(n) {
  const D = gaD(), [z, , u, sf] = D.maps[n.m], p = (v) => (v - 1) * sf / 41, r = Math.max(1.5, n.r * sf / 2048);
  const a = D.ae[n.a];
  return `<div class="strat-img ga-map" title="Cliquer pour agrandir"><img src="${XIV}/asset/map/${u}" alt="Carte : ${esc(z)}" loading="lazy">
      ${a ? `<span class="ga-ae" style="left:${p(a[1])}%;top:${p(a[2])}%"></span>` : ""}<span class="ga-pin" style="left:${p(n.x)}%;top:${p(n.y)}%;width:${r * 2}%;height:${r * 2}%"></span><span class="zoom-hint">⤢</span></div>
    <div class="muted small">🔴 point de récolte${a ? " · 🔵 éthérite" : ""}</div>`;
}

/* ----- Ma liste : tout ranger pour changer de zone le moins possible ----- */
function gaPlan(ids) {
  const timed = ids.filter(gaTimed), zones = []; let left = ids.filter((i) => !gaTimed(i) && gaNodes(i).length);
  while (left.length) {
    const by = {}; for (const i of left) for (const m of new Set(gaNodes(i).filter((n) => !n.s).map((n) => n.m))) (by[m] ||= []).push(i);
    const [m, l] = Object.entries(by).sort((a, b) => b[1].length - a[1].length)[0];
    zones.push([+m, l]); left = left.filter((i) => !l.includes(i));
  }
  return { timed, zones };
}
function gaListHtml() {
  const D = gaD(), L = perso("gatherList"), ids = Object.keys(L).map(Number).filter((i) => D.items[i]), done = ids.filter((i) => L[i].ok).length, now = Date.now();
  if (!ids.length) return `<p class="muted">Ta liste est vide. Dans « Où récolter », ouvre un objet et clique sur « Ajouter à ma liste ». Les objets seront rangés par zone pour te téléporter le moins possible.</p>`;
  const { timed, zones } = gaPlan(ids);
  const row = (i, n) => `<div class="ga-row ${L[i].ok ? "ok" : ""}"><input type="checkbox" data-ga-ok="${i}" ${L[i].ok ? "checked" : ""} aria-label="${esc(D.items[i][0])} récolté"><img src="${gaIcon(i)}" alt="" loading="lazy">
      <div><button class="linkish" data-ga-item="${i}">${esc(D.items[i][0])}</button><div class="muted small">${GA_TYPE[n.t].split(" · ")[0]} · ${esc(n.s ? gaPlace(n) : `${n.p} (${n.x} ; ${n.y})`)}</div></div>
      ${n.s ? gaWhen(n, now) : ""}<input type="number" min="1" max="9999" value="${L[i].n}" data-ga-n="${i}" aria-label="Quantité de ${esc(D.items[i][0])}"><button class="ghost small" data-ga-del="${i}" aria-label="Enlever ${esc(D.items[i][0])}">🗑️</button></div>`;
  const next = (i) => gaNodes(i).map((n) => [n, nodeWindow(n, now)]).sort((a, b) => b[1].open - a[1].open || a[1].start - b[1].start)[0];
  return `<div class="cr-head"><b>${done} / ${ids.length} récolté${done > 1 ? "s" : ""}</b><span class="cr-btns"><button class="ghost small" id="gaDropOk" ${done ? "" : "disabled"}>Enlever les récoltés</button><button class="ghost small" id="gaDropAll">Vider la liste</button></span></div>
    ${timed.length ? `<div class="panel ga-zone"><b>⏰ À horaires, dans l'ordre d'ouverture</b>${timed.map((i) => [i, next(i)]).sort((a, b) => b[1][1].open - a[1][1].open || a[1][1].start - b[1][1].start).map(([i, [n]]) => row(i, n)).join("")}</div>` : ""}
    ${zones.map(([m, l]) => { const ns = l.map((i) => [i, gaNodes(i).find((n) => n.m === m && !n.s)]), ae = [...new Set(ns.map(([, n]) => D.ae[n.a]?.[0]).filter(Boolean))];
      return `<div class="panel ga-zone"><b>${esc(D.maps[m][0])}</b> <span class="muted small">${ae.length ? `Éthérite : ${esc(ae.join(", "))}` : ""}</span>${ns.map(([i, n]) => row(i, n)).join("")}</div>`; }).join("")}`;
}

/* ----- Objets de collection et réduction éthérée ----- */
const gaScrip = (c) => `${[[3, 4], [5, 6], [7, 8]].map(([r, s]) => `${num(c[r])} → ${c[s]}`).join(" · ")} ${esc(gaD().items[c[0]][0].replace(/^Assignat/, "assignats").replace(" de récolteur", ""))}`;
function gaCollHtml() {
  const D = gaD(), now = Date.now(), where = (i) => { const n = gaNodes(i)[0]; return n ? `<div class="muted small">${GA_TYPE[n.t].split(" · ")[0]} · ${esc(gaPlace(n))} ${n.s ? gaWhen(n, now) : ""}</div>` : ""; };
  const row = (i, sub) => `<div class="ga-row"><img src="${gaIcon(i)}" alt="" loading="lazy"><div><button class="linkish" data-ga-item="${i}">${esc(D.items[i][0])}</button>${sub}${where(i)}</div></div>`;
  const pick = `<div class="toolbar">${lostSel("gcKind", "Type", [["col", "Objets de collection"], ["red", "Réduction éthérée"]], gaUi.coll)}${gaUi.coll === "col" ? lostSel("gcLv", "Niveau", [["all", "Tous les niveaux"], ...GA_LV.slice(5)], gaUi.collLv) : ""}</div>`;
  if (gaUi.coll === "red") {
    const by = {}; for (const [i, l] of Object.entries(D.red)) if (gaNodes(i).length) for (const r of l) (by[r] ||= []).push(+i);
    return `${pick}<p class="muted small">Ce que donne chaque objet quand tu le réduis (en plus des cristaux et agrégats). Il doit être récolté en objet de collection.</p>
      ${Object.entries(by).sort((a, b) => Math.max(...b[1].map((i) => D.items[i][3])) - Math.max(...a[1].map((i) => D.items[i][3]))).map(([r, l]) => `<div class="panel ga-zone"><div class="gather-item"><img src="${gaIcon(r)}" alt="" loading="lazy"><b>${esc(D.items[r][0])}</b>${D.items[r][2] ? `<button class="linkish" data-ga-mkt="${r}" title="Prix au marché" aria-label="Prix de ${esc(D.items[r][0])}">💰</button>` : ""}</div>${l.sort((a, b) => D.items[b][3] - D.items[a][3]).map((i) => row(i, "")).join("")}</div>`).join("")}`;
  }
  const l = Object.entries(D.col).filter(([, c]) => gaUi.collLv === "all" || Math.floor((c[1] - 1) / 10) === +gaUi.collLv).sort((a, b) => b[1][1] - a[1][1] || b[1][8] - a[1][8]);
  return `${pick}<p class="muted small">Valeur de collection à atteindre → assignats gagnés, pour les trois paliers.</p>
    <div class="panel ga-zone">${l.map(([i, c]) => row(+i, `<div class="small">niv. ${c[1]}${c[2] !== c[1] ? ` à ${c[2]}` : ""} · ${gaScrip(c)}</div>`)).join("") || `<p class="muted">Rien à ce niveau.</p>`}</div>`;
}

/* ----- Carnet de récolte ----- */
function gaLogCount() {
  const D = gaD(), got = perso("gatherLog"), ids = [...new Set(D.log[+gaUi.log].flatMap((p) => p[1]))], n = ids.filter((i) => got[i]).length;
  return `${GA_LOG[gaUi.log]} : ${n} / ${ids.length} (${Math.floor(n / ids.length * 100)} %)`;
}
function gaLogHtml() {
  const D = gaD(), got = perso("gatherLog"), todo = gaUi.todo === "todo";
  return `<div class="toolbar">${lostSel("glKind", "Carnet", GA_LOG.map((l, i) => [i, l]), gaUi.log)}${lostSel("glTodo", "Afficher", [["all", "Tout afficher"], ["todo", "Ce qui me manque"]], gaUi.todo)}<b id="glCount">${gaLogCount()}</b></div>
    <p class="muted small">Le jeu ne partage pas ton carnet : coche toi-même ce que tu as déjà récolté.</p>
    ${D.log[+gaUi.log].map(([lv, ids], k) => { const l = todo ? ids.filter((i) => !got[i]) : ids; return l.length ? `<div class="panel ga-zone"><div class="cr-head"><b>À partir du niv. ${lv}</b><button class="ghost small" data-ga-page="${k}">${ids.every((i) => got[i]) ? "Tout décocher" : "Tout cocher"}</button></div><div class="ga-log">${l.map((i) => `<div class="ga-row"><input type="checkbox" data-ga-log="${i}" ${got[i] ? "checked" : ""} aria-label="${esc(D.items[i][0])} récolté"><img src="${gaIcon(i)}" alt="" loading="lazy"><div><button class="linkish" data-ga-item="${i}">${esc(D.items[i][0])}</button><div class="muted small">${gaLvTxt(D.items[i])}${gaTimed(i) ? " · ⏰" : ""}</div></div></div>`).join("")}</div></div>` : ""; }).join("") || `<p class="muted">Carnet complet, bravo !</p>`}`;
}

function bindRecolte($tab) {
  $tab.querySelectorAll("[data-ga-view]").forEach((b) => b.addEventListener("click", () => { localStorage.setItem("gaView", b.dataset.gaView); renderTab(); }));
  if (gaView() === "hours") return bindGather($tab);
  const $p = $tab.querySelector(".ga-page"); if (!$p) return;
  liveInput("gfQ", (v) => { gaUi.q = v; gaUi.sel = null; gaUi.max = 60; });
  const D = gaD(), toggle = (key, i, val) => { const o = perso(key); val ? (o[i] = val) : delete o[i]; persoSave(key, o); };
  $p.addEventListener("click", (e) => {
    const fig = e.target.closest(".strat-img"); if (fig) return openLightbox(fig);
    const b = e.target.closest("button"); if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.gaItem) { gaUi.sel = +d.gaItem; gaUi.map = null; localStorage.setItem("gaView", "find"); renderTab(); document.querySelector(".ga-item")?.scrollIntoView({ block: "center" }); return; }
    if (d.gaMap) gaUi.map = +d.gaMap;
    else if (d.gaAdd) toggle("gatherList", d.gaAdd, perso("gatherList")[d.gaAdd] ? null : { n: 1 });
    else if (d.gaFav) toggle("gatherFav", d.gaFav, perso("gatherFav")[d.gaFav] ? null : 1);
    else if (d.gaMkt) { const x = D.items[d.gaMkt]; return openMarket(d.gaMkt, x[0], x[1]); }
    else if (d.gaDel) toggle("gatherList", d.gaDel, null);
    else if (d.gaPage) { const o = perso("gatherLog"), ids = D.log[+gaUi.log][+d.gaPage][1], all = ids.every((i) => o[i]); ids.forEach((i) => { all ? delete o[i] : (o[i] = 1); }); persoSave("gatherLog", o); }
    else if (b.id === "gfBack") gaUi.sel = null;
    else if (b.id === "gfMore") gaUi.max += 120;
    else if (b.id === "gaDropOk") { const o = perso("gatherList"); for (const i of Object.keys(o)) if (o[i].ok) delete o[i]; persoSave("gatherList", o); }
    else if (b.id === "gaDropAll") { if (!confirm("Vider toute ta liste de récolte ?")) return; persoSave("gatherList", {}); }
    else return;
    renderTab();
  });
  $p.addEventListener("change", (e) => {
    const t = e.target, d = t.dataset, set = { gfJob: "job", gfLv: "lv", gcKind: "coll", gcLv: "collLv", glKind: "log", glTodo: "todo" }[t.id];
    if (set) { gaUi[set] = t.value; if (t.id === "gfJob" || t.id === "gfLv") { gaUi.sel = null; gaUi.max = 60; } return renderTab(); }
    if (d.gaLog) { toggle("gatherLog", d.gaLog, t.checked ? 1 : null); const c = document.getElementById("glCount"); if (c) c.textContent = gaLogCount(); }
    else if (d.gaOk) { const o = perso("gatherList"); o[d.gaOk].ok = t.checked; persoSave("gatherList", o); renderTab(); }
    else if (d.gaN) { const o = perso("gatherList"); t.value = o[d.gaN].n = Math.max(1, Math.min(9999, Math.floor(+t.value) || 1)); persoSave("gatherList", o); }
  });
}
