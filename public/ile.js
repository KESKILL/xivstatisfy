/* ---------- Félicité insulaire : fabrique, animaux, récolte, constructions ----------
   Données du jeu dans public/data/ile.json. Les pics de vente de chaque saison sont relevés par Overseas Casuals et lus en direct sur leur dépôt public. */
const IL_PEAKS = "https://raw.githubusercontent.com/Overseas-Casuals/recs-bot-java/HEAD/src/main/resources/allCraftPeaks.csv";
const IL_REPO = "https://github.com/Overseas-Casuals/recs-bot-java";
const IL_VIEWS = [["shop", "Fabrique"], ["animals", "Animaux"], ["gather", "Récolte"], ["build", "Constructions"]];
const IL_WEATHER = { 1: "Dégagé", 2: "Clair", 3: "Couvert", 4: "Brouillard", 7: "Pluie", 8: "Pluie torrentielle" };
const IL_RATES = [[1, 25], [2, 70], [3, 80], [7, 90], [4, 95], [8, 100]];
const IL_SIZE = { 1: ["petit", 64], 2: ["moyen", 65], 3: ["grand", 66] }, IL_RARE = { 1: "commun", 2: "peu commun", 3: "rare" };
const IL_CAT = { 1: "À récolter", 4: "Cultures", 5: "Élevage", x: "Expéditions de la grange" }, IL_EXP = [27, 28, 29, 30, 31, 83];
const ilUi = { peaks: null, wk: 0, first: 0, groove: 0, busy: null, run: 0, q: "", aShow: "todo", map: null, gq: "", kind: "b", err: "" };
const ilWin = new Map();
const ilView = () => { const v = localStorage.getItem("isleView"); return IL_VIEWS.some(([k]) => k === v) ? v : "shop"; };
const ilD = () => toolData.ile?.d;
const ilConf = () => ({ rank: 20, shops: 4, lvl: 5, land: 5, crop: true, pet: true, exp: true, ...perso("isleConf") });
const ilName = (i) => ilD().it[i]?.[0] || "", ilImg = (i) => ICON6(ilD().it[i]?.[1] || "000000");
const ilMat = (p) => ilD().pouch[p][0], ilCat = (p) => IL_EXP.includes(p) ? "x" : ilD().pouch[p][1];
const ilShort = (n) => n.replace(/ (manufacturée?s?|exotiques?|insulaires?)$/, "");

/* ----- Pics de vente ----- */
function ilParse(csv) {
  const o = {};
  for (const l of csv.split(/\r?\n/)) { const m = l.match(/^(\d+),.*,(\d+),"?([2-7][SW])"?,(\d+)$/); if (m && +m[2] < 200) { (o[m[1]] ||= { p: +m[4], k: {} }).k[m[2]] = m[3]; } }
  return o;
}
async function ilLoadPeaks() {
  if (ilUi.peaks) return;
  ilUi.peaks = { loading: true };
  let old = null; try { old = JSON.parse(localStorage.getItem("islePeaks")); } catch {}
  if (old && Date.now() - old.at < 7 * 864e5) ilUi.peaks = { d: old.d };
  else try {
    const r = await fetch(IL_PEAKS, { signal: AbortSignal.timeout(20e3) }), d = r.ok ? ilParse(await r.text()) : {};
    if (Object.keys(d).length < 100) throw new Error();
    ilUi.peaks = { d }; try { localStorage.setItem("islePeaks", JSON.stringify({ at: Date.now(), d })); } catch {}
  } catch { ilUi.peaks = old ? { d: old.d } : { err: "les pics de vente de la semaine ne répondent pas" }; }
  if (isleShown()) renderTab();
}
function ilItems(week, c) {
  const D = ilD(), s = ilUi.peaks.d[ilRow(week)]; if (!s) return [];
  return D.crafts.filter((x) => s.k[x.id]).map((x) => ({ ...x, pk: s.k[x.id], stock: IL_STOCK[s.k[x.id]], popId: +D.pop[s.p][x.id], pop: IL_POP[+D.pop[s.p][x.id]][1], ok: x.lv <= c.rank && x.m.every(([p]) => ({ 4: c.crop, 5: c.pet, x: c.exp })[ilCat(p)] !== false) }));
}
const ilKey = (week, c) => [week, ilUi.wk ? 0 : ilUi.first, ilUi.wk ? 0 : ilUi.groove, c.rank, c.shops, c.lvl, c.land, +c.crop, +c.pet, +c.exp].join("-");
const ilDate = (week, d) => new Date(IL_START + ((week - 1) * 7 + d) * IL_DAY).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
async function ilCompute() {
  const c = ilConf(), week = ilWeek(Date.now()) + ilUi.wk, key = ilKey(week, c), run = ++ilUi.run, first = ilUi.wk ? 0 : ilUi.first;
  const items = ilItems(week, c).filter((x) => x.ok), w = { rank: IL_RANKS[c.lvl - 1], max: IL_GROOVE[c.land], shops: c.shops };
  ilUi.busy = 0; ilUi.err = ""; renderTab();
  const r = items.length ? await ilSearch(items, w, first, ilUi.wk ? 0 : Math.min(ilUi.groove, w.max), (p) => { const e = document.getElementById("ilProg"); if (e) e.textContent = `${Math.round(p * 100)} %`; return run === ilUi.run; }) : null;
  if (run !== ilUi.run) return;
  ilUi.busy = null;
  if (r) { const all = Object.fromEntries(Object.entries(perso("islePlan")).filter(([k]) => +k.split("-")[0] >= ilWeek(Date.now())).slice(-5)); all[key] = { total: r.total, days: r.days, plan: r.plan.map((g) => g && g.map(([l, n]) => [l.map((x) => x.id), n])) }; persoSave("islePlan", all); }
  else ilUi.err = "Aucun produit possible avec ces réglages.";
  if (isleShown()) renderTab();
}

/* ----- Affichage ----- */
function isleHtml() {
  const v = ilView();
  const g = loadToolData("ile"); if (!g.d) return dataWait(g);
  return `<div class="ga-page">${v === "animals" ? ilAnimalsHtml() : v === "gather" ? ilGatherHtml() : v === "build" ? ilBuildHtml() : ilShopHtml()}
    <p class="muted small">Données du jeu, recoupées avec <a href="https://ffxivteamcraft.com/island-workshop" target="_blank" rel="noopener">FFXIV Teamcraft ↗</a> (licence MIT)${v === "shop" ? ` et pics de vente relevés par <a href="${IL_REPO}" target="_blank" rel="noopener">Overseas Casuals ↗</a>` : ""}.</p></div>`;
}
function ilConfHtml(c) {
  const n = (k, l, a, b) => `<label class="small"><span>${l}</span><input type="number" min="${a}" max="${b}" value="${c[k]}" data-il-conf="${k}"></label>`, ck = (k, l) => `<label class="small"><input type="checkbox" data-il-flag="${k}" ${c[k] ? "checked" : ""}> ${l}</label>`;
  return `<details class="panel" id="ilConf" ${localStorage.getItem(`isleConf:${state.charId}`) ? "" : "open"}><summary><b>Mon île</b> <span class="muted small">rang ${c.rank}, ${c.shops} fabrique${c.shops > 1 ? "s" : ""} de niv. ${c.lvl}, ${c.land} édifice${c.land > 1 ? "s" : ""}</span></summary>
    <div class="cr-stats">${n("rank", "Rang de l'île", 1, 20)}${n("shops", "Fabriques", 1, 4)}${n("lvl", "Niveau des fabriques", 1, 5)}${n("land", "Édifices", 0, 5)}</div>
    <div class="cr-chk">${ck("crop", "J'ai des cultures")}${ck("pet", "J'ai des animaux d'élevage")}${ck("exp", "J'utilise les matériaux des expéditions de la grange")}</div>
    <p class="muted small">Décoche ce que tu n'as pas : les produits qui en demandent seront laissés de côté.</p></details>`;
}
function ilShopHtml() {
  const P = ilUi.peaks; if (!P?.d) { if (!P) ilLoadPeaks(); return P?.err ? `<p class="error">Impossible de charger : ${esc(P.err)}.</p><button class="ghost small" id="ilRetry">Réessayer</button>` : `<p class="loading">Chargement des ventes de la semaine…</p>`; }
  const now = Date.now(), cur = ilWeek(now), week = cur + ilUi.wk, today = ilUi.wk ? -1 : ilCycle(now), c = ilConf(), saved = perso("islePlan")[ilKey(week, c)];
  return `${ilConfHtml(c)}
    <div class="toolbar">${lostSel("ilWk", "Saison", [[0, "Cette saison"], [1, "Saison prochaine"]], ilUi.wk)}
      ${ilUi.wk ? "" : lostSel("ilFirst", "Début du planning", [[0, "Toute la saison"], ...[2, 3, 4, 5, 6].map((d) => [d, `À partir du cycle ${d + 1}`])], ilUi.first)}
      ${!ilUi.wk && ilUi.first ? `<label class="small">Enthousiasme actuel <input type="number" class="il-gr" id="ilGroove" min="0" max="45" value="${ilUi.groove}"></label>` : ""}
      <button class="primary" id="ilGo" ${ilUi.busy != null ? "disabled" : ""}>${saved ? "Recalculer" : "Calculer le planning"}</button></div>
    ${ilUi.busy != null ? `<p class="loading">Calcul en cours : <span id="ilProg">0 %</span></p>` : ""}${ilUi.err ? `<p class="error">${esc(ilUi.err)}</p>` : ""}
    <p class="muted small">Saison ${week}, du ${ilDate(week, 0)} au ${ilDate(week, 6)} ${ilUi.wk ? "" : `· on est au cycle ${today + 1} `}· un cycle commence à ${hhmm(IL_START + (week - 1) * 7 * IL_DAY)}, heure de ton appareil.${ilUi.first && !ilUi.wk ? " Les cycles d'avant comptent comme tes repos." : ""}</p>
    ${saved ? ilPlanHtml(saved, week, today, c) : ilUi.busy == null ? `<p class="muted">Clique sur « Calculer le planning » : l'appli cherche quoi fabriquer chaque jour pour gagner le plus d'assignats. Ça prend quelques secondes.</p>` : ""}
    ${ilSalesHtml(week, today, c)}`;
}
function ilPlanHtml(s, week, today, c) {
  const D = ilD(), by = new Map(D.crafts.map((x) => [x.id, x])), need = {};
  const list = (ids, n) => { let h = 0; return ids.map((id, k) => { const x = by.get(id), eff = k && ilLinked(x, by.get(ids[k - 1])); x.m.forEach(([p, a]) => { need[p] = (need[p] || 0) + a * n; }); h += x.h; return `<div class="gather-item"><img src="${ilImg(x.i)}" alt="" loading="lazy"><span>${esc(ilShort(ilName(x.i)))}${eff ? ` <span title="Production doublée">×2</span>` : ""}</span><span class="muted small il-h">${h - x.h} h → ${h} h</span></div>`; }).join(""); };
  const same = (g) => g.length < 2 || g[0][0].join() === g[1][0].join();
  const cards = s.plan.map((g, d) => `<div class="hs-plot ${d === today ? "tool-open" : ""}"><div class="tool-top"><b>Cycle ${d + 1}</b><span class="muted small">${ilDate(week, d)}${d === today ? " · aujourd'hui" : ""}</span></div>
      ${!g ? `<div class="muted">${ilUi.first && !ilUi.wk && d < ilUi.first ? "Déjà passé" : "Repos"}</div>` : same(g) ? `<div class="muted small">${c.shops > 1 ? `Les ${c.shops} fabriques` : "Fabrique 1"}</div>${list(g[0][0], c.shops)}`
        : `<div class="muted small">Fabriques 1 à ${g[0][1]}</div>${list(g[0][0], g[0][1])}<div class="muted small">Fabrique ${c.shops}</div>${list(g[1][0], g[1][1])}`}
      ${g ? `<div class="small"><b>${num(s.days[d].value)}</b> assignats · enthousiasme ${s.days[d].from} → ${s.days[d].to}</div>` : ""}</div>`).join("");
  const cats = {}; for (const [p, n] of Object.entries(need)) (cats[ilCat(+p)] ||= []).push([+p, n]);
  return `<div class="cr-head"><b>Environ ${num(s.total)} assignats insulaires azur</b></div><div class="hs-list">${cards}</div>
    <details class="panel"><summary><b>Matériaux pour tout le planning</b></summary><div class="il-mats">${Object.entries(cats).map(([k, l]) => `<div><b class="small">${IL_CAT[k] || "Autres"}</b>${l.sort((a, b) => b[1] - a[1]).map(([p, n]) => `<div class="gather-item"><img src="${ilImg(ilMat(p))}" alt="" loading="lazy"><span>${esc(ilName(ilMat(p)))}</span><b class="il-n">${num(n)}</b></div>`).join("")}</div>`).join("")}</div></details>`;
}
function ilSalesHtml(week, today, c) {
  const D = ilD(), q = crNorm(ilUi.q), d = Math.max(0, today), l = ilItems(week, c).filter((x) => !q || crNorm(ilName(x.i)).includes(q) || x.t.some((t) => crNorm(D.themes[t]).includes(q))).sort((a, b) => a.pk[0] - b.pk[0] || b.v * b.pop / b.h - a.v * a.pop / a.h);
  return `<details class="panel" id="ilSales" ${ilUi.sales ? "open" : ""}><summary><b>Ventes de la saison</b> <span class="muted small">le pic et la popularité de chaque produit</span></summary>
    <div class="toolbar"><input id="ilQ" placeholder="Produit ou catégorie…" aria-label="Produit ou catégorie" value="${esc(ilUi.q)}"></div>
    <div class="il-table"><table><thead><tr><th>Produit</th><th>Pic</th><th>Popularité</th><th>Disponibilité ${today >= 0 ? "aujourd'hui" : "au cycle 1"}</th><th>Prix</th><th>Durée</th></tr></thead><tbody>
    ${l.map((x) => `<tr class="${x.ok ? "" : "il-off"}"><td><b>${esc(ilShort(ilName(x.i)))}</b><div class="muted small">${x.t.map((t) => esc(D.themes[t])).join(", ")}${x.lv > c.rank ? ` · rang ${x.lv}` : ""}</div></td><td>cycle ${x.pk[0]}${x.pk[1] === "S" ? " <b>fort</b>" : " faible"}</td><td>${IL_POP[x.popId][0]}</td><td>${IL_SUPPLY[ilSupply(x.stock[d])][0]}</td><td>${x.v}</td><td>${x.h} h</td></tr>`).join("")}</tbody></table></div>
    <p class="muted small">Disponibilité si tu ne produis rien : plus un produit est introuvable, mieux il se vend.</p></details>`;
}

/* ----- Animaux ----- */
const ilAlways = (a) => a.s == null && !a.w;
function ilNext(a, now) {
  let w = ilWin.get(a.id);
  if (!w || w.end <= now) { w = fishNext({ s: a.s ?? 0, e: a.s == null ? 24 : a.s + 3, w: a.w ? [a.w] : [], pw: [] }, IL_RATES, now) || { start: Infinity, end: now + 3600e3 }; ilWin.set(a.id, w); }
  return w;
}
const ilTag = (w, now) => w.start === Infinity ? `<span class="tag">pas avant longtemps</span>` : `<span class="tag ${w.start <= now ? "ok" : ""}">${w.start <= now ? `là · encore ${inTxt(w.end - now)}` : `dans ${inTxt(w.start - now)}`}</span>`;
const ilMap = (key, x, y, r) => ilUi.map === key ? `<div class="strat-img ga-map" title="Cliquer pour agrandir"><img src="${XIV}/asset/map/h1m2/01" alt="Carte de l'île" loading="lazy"><span class="ga-pin" style="left:${(x - 1) / 0.41}%;top:${(y - 1) / 0.41}%;width:${r}%;height:${r}%"></span><span class="zoom-hint">⤢</span></div>` : `<button class="ghost small" data-il-map="${key}">🗺️ Voir la carte</button>`;
function ilAnimalsHtml() {
  const D = ilD(), now = Date.now(), got = perso("isleGot"), fav = perso("isleFav"), k = Math.floor(now / (8 * HOUR_MS));
  const l = D.animals.filter((a) => ilUi.aShow === "all" || (ilUi.aShow === "rare" ? a.u[0] === 3 : !got[a.id])).map((a) => ({ a, w: ilAlways(a) ? null : ilNext(a, now) })).sort((p, q) => !p.w - !q.w || (p.w ? (q.w.start <= now) - (p.w.start <= now) || (p.w.start <= now ? p.w.end - q.w.end : p.w.start - q.w.start) : q.a.u[0] - p.a.u[0]));
  const card = ({ a, w }) => `<div class="hs-plot ${w && w.start <= now ? "tool-open" : ""}"><div class="gather-item"><img src="${ICON6(a.ic)}" alt="" loading="lazy"><b>${esc(a.n)}</b>${w ? `<button class="linkish" data-il-fav="${a.id}" aria-pressed="${!!fav[a.id]}" aria-label="Alerte pour ${esc(a.n)}" title="${fav[a.id] ? "Ne plus m'alerter" : "M'alerter"}">${fav[a.id] ? "🔔" : "🔕"}</button>` : ""}<label class="fish-got"><input type="checkbox" data-il-got="${a.id}" ${got[a.id] ? "checked" : ""}> Capturé</label></div>
      ${w ? ilTag(w, now) : `<span class="tag ok">toujours là</span>`}
      <div class="muted small">${IL_RARE[a.u[0]]} · ${IL_SIZE[a.z][0]} · X ${a.x} ; Y ${a.y}${a.w || a.s != null ? `<br>${[a.w ? `Temps : ${IL_WEATHER[a.w]}` : "", a.s != null ? `de ${a.s} h à ${(a.s + 3) % 24} h (Eorzéa)` : ""].filter(Boolean).join(" · ")}` : ""}
        <br>À prendre avec : ${esc(ilName(ilMat(IL_SIZE[a.z][1])))}<br>Donne : ${a.r.map((i) => esc(ilName(i).replace(" d'animal d'élevage", ""))).join(", ")}</div>${ilMap("a" + a.id, a.x, a.y, 5)}</div>`;
  return `<div class="toolbar">${lostSel("ilShow", "Afficher", [["todo", "Pas encore capturés"], ["rare", "Seulement les rares"], ["all", "Tous"]], ilUi.aShow)}${muteBtn()}<b>${D.animals.filter((a) => got[a.id]).length} / ${D.animals.length} capturés</b></div>
    <p class="muted small">🕐 ${etClock(now)} en Eorzéa · temps sur l'île : ${IL_WEATHER[slotWeather(IL_RATES, k)]}, puis ${IL_WEATHER[slotWeather(IL_RATES, k + 1)]} dans ${inTxt((k + 1) * 8 * HOUR_MS - now)}. La cloche t'alerte tant que l'appli est ouverte.</p>
    <div class="hs-list">${l.map(card).join("") || `<p class="muted">Tu les as tous, bravo !</p>`}</div>`;
}
function ilAlerts() {
  if (!state.charId) return; const fav = perso("isleFav"); if (!Object.keys(fav).length) return;
  const g = loadToolData("ile"); if (!g.d) return;
  const now = Date.now(), lead = (+localStorage.getItem("gaLead") || 0) * 60e3;
  for (const a of g.d.animals) if (fav[a.id] && !ilAlways(a)) { const w = ilNext(a, now), soon = w.start - now; if (soon <= 0 ? -soon < 60e3 : soon <= lead) toolAlert(`isle:${a.id}:${w.start}`, `${a.n}, Félicité insulaire${soon > 0 ? `, dans ${Math.max(1, Math.round(soon / 60e3))} minute${soon >= 90e3 ? "s" : ""}` : ""}`); }
}
setInterval(ilAlerts, 15e3);

/* ----- Récolte et constructions ----- */
function ilGatherHtml() {
  const D = ilD(), q = crNorm(ilUi.gq), l = D.gather.filter(([i]) => !q || crNorm(ilName(i)).includes(q)).sort((a, b) => ilName(a[0]).localeCompare(ilName(b[0])));
  const uses = (i) => { const p = D.pouch.findIndex((x) => x[0] === i); return D.crafts.filter((c) => c.m.some(([m]) => m === p)).map((c) => ilShort(ilName(c.i))); };
  return `<div class="toolbar"><input id="ilGq" placeholder="Matériau…" aria-label="Matériau" value="${esc(ilUi.gq)}"></div>
    <div class="hs-list">${l.map(([i, x, y, r]) => { const u = uses(i); return `<div class="hs-plot"><div class="gather-item"><img src="${ilImg(i)}" alt="" loading="lazy"><b>${esc(ilName(i))}</b></div><div class="muted small">Autour de X ${x} ; Y ${y}</div>${u.length ? `<details class="small"><summary>Sert à ${u.length} produit${u.length > 1 ? "s" : ""}</summary>${esc(u.join(", "))}</details>` : ""}${ilMap("g" + i, x, y, r / 10.24)}</div>`; }).join("") || `<p class="muted">Aucun matériau ne correspond.</p>`}</div>`;
}
function ilBuildHtml() {
  const D = ilD(), got = perso("isleBuilt"), K = ilUi.kind, l = K === "t" ? D.recs.filter((r) => r.i).map((r) => ({ k: "T" + r.i, n: ilName(r.i), ic: D.it[r.i][1], m: r.m })) : K === "c" ? D.recs.filter((r) => !r.i && r.p).map((r) => ({ k: "", n: ilName(ilMat(r.p)), ic: D.it[ilMat(r.p)][1], m: r.m })) : K === "l" ? D.lands : D.builds;
  const need = {}; if (K !== "c") for (const b of l) if (!got[b.k]) for (const [p, n] of b.m) need[p] = (need[p] || 0) + n;
  const mats = (m) => m.map(([p, n]) => `<div class="gather-item"><img src="${ilImg(ilMat(p))}" alt="" loading="lazy"><span>${esc(ilName(ilMat(p)))}</span><b class="il-n">${num(n)}</b></div>`).join("");
  return `<div class="toolbar">${lostSel("ilKind", "Type", [["b", "Bâtiments"], ["l", "Édifices"], ["t", "Outils"], ["c", "Fourrages et pièges"]], K)}</div>
    ${Object.keys(need).length ? `<details class="panel"><summary><b>Tout ce qu'il me reste à réunir</b> <span class="muted small">sans ce que tu as coché</span></summary><div class="il-mats">${mats(Object.entries(need).sort((a, b) => b[1] - a[1]))}</div></details>` : ""}
    <div class="hs-list">${l.map((b) => `<div class="hs-plot"><div class="gather-item"><img src="${ICON6(b.ic)}" alt="" loading="lazy"><b>${esc(b.n)}</b>${b.k ? `<label class="fish-got"><input type="checkbox" data-il-built="${b.k}" ${got[b.k] ? "checked" : ""}> Fait</label>` : ""}</div>${mats(b.m)}</div>`).join("")}</div>`;
}

function bindIsle($tab) {
  const $p = $tab.querySelector(".ga-page"); if (!$p) return;
  bindMute($tab); liveInput("ilQ", (v) => { ilUi.q = v; }); liveInput("ilGq", (v) => { ilUi.gq = v; });
  document.getElementById("ilSales")?.addEventListener("toggle", (e) => { ilUi.sales = e.target.open; });
  const flip = (key, id, on) => { const o = perso(key); on ? (o[id] = 1) : delete o[id]; persoSave(key, o); };
  $p.addEventListener("click", (e) => {
    const fig = e.target.closest(".strat-img"); if (fig) return openLightbox(fig);
    const b = e.target.closest("button"); if (!b || b.disabled) return; const d = b.dataset;
    if (b.id === "ilGo") return ilCompute();
    if (b.id === "ilRetry") { ilUi.peaks = null; return renderTab(); }
    if (d.ilMap) { ilUi.map = d.ilMap; renderTab(); } else if (d.ilFav) { flip("isleFav", d.ilFav, !perso("isleFav")[d.ilFav]); renderTab(); }
  });
  $p.addEventListener("change", (e) => {
    const t = e.target, d = t.dataset, stop = () => { ilUi.run++; ilUi.busy = null; ilUi.err = ""; };
    if (d.ilConf || d.ilFlag) { const c = ilConf(); if (d.ilFlag) c[d.ilFlag] = t.checked; else c[d.ilConf] = Math.max(+t.min, Math.min(+t.max, Math.floor(+t.value) || 0)); persoSave("isleConf", c); stop(); renderTab(); document.getElementById("ilConf").open = true; }
    else if (t.id === "ilWk") { ilUi.wk = +t.value; stop(); renderTab(); } else if (t.id === "ilFirst") { ilUi.first = +t.value; stop(); renderTab(); }
    else if (t.id === "ilGroove") { ilUi.groove = Math.max(0, Math.min(45, Math.floor(+t.value) || 0)); stop(); renderTab(); }
    else if (t.id === "ilShow") { ilUi.aShow = t.value; renderTab(); } else if (t.id === "ilKind") { ilUi.kind = t.value; renderTab(); }
    else if (d.ilGot) { flip("isleGot", d.ilGot, t.checked); renderTab(); } else if (d.ilBuilt) { flip("isleBuilt", d.ilBuilt, t.checked); renderTab(); }
  });
}
