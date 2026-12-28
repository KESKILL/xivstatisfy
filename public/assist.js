/* ---------- Assistants : artisanat, servants, cartes au trésor, réinitialisations ----------
   Données du jeu, recoupées avec FFXIV Teamcraft (licence MIT) : artisanat, desynth, macros, servants, tresors (public/data). */
const AS_JOBS = { 8: "Menuisier", 9: "Forgeron", 10: "Armurier", 11: "Orfèvre", 12: "Tanneur", 13: "Couturier", 14: "Alchimiste", 15: "Cuisinier" };
const AS_VIEWS = [["stock", "Avec mon stock"], ["log", "Carnet"], ["desynth", "Désynthèse"], ["food", "Nourriture"], ["macro", "Macros"]];
const AS_TC = { stock: "recipe-finder", log: "log-tracker", desynth: "desynth", food: "food-picker", macro: "macro-translator" };
const asUi = { q: "", max: 30, mine: true, logJob: null, logPage: null, hide: false, deJob: null, deLv: null, deMax: 60, st: [70, 0], kind: 0, hq: true, cur: "", macro: "", from: "auto", to: "en", rt: 0, trItem: null, trMap: null, trSel: null };
const asView = () => { const v = localStorage.getItem("asView"); return AS_VIEWS.some(([k]) => k === v) ? v : "stock"; };
const asLevel = (job) => (state.char?.roles || []).flatMap((r) => r.jobs).find((j) => crNorm(j.name) === crNorm(AS_JOBS[job]))?.level || 0;
const asBest = () => Object.keys(AS_JOBS).map(Number).sort((a, b) => asLevel(b) - asLevel(a))[0];
const asJobSel = (id, cur) => lostSel(id, "Métier", Object.entries(AS_JOBS).map(([k, l]) => [k, `${l}${asLevel(k) ? ` (niv. ${asLevel(k)})` : ""}`]), cur);
const asCredit = (path) => `<p class="muted small">Données du jeu, recoupées avec <a href="https://ffxivteamcraft.com/${path}" target="_blank" rel="noopener">FFXIV Teamcraft ↗</a> (licence MIT).</p>`;
const asImg = (i) => `<img src="${ICON6(i)}" alt="" loading="lazy">`;
let asIdx = null; // recettes par numéro et par ingrédient
function asIndex(D) {
  if (asIdx) return asIdx;
  const by = new Map(), use = new Map(), names = new Map();
  for (const r of D.rec) { by.set(r[0], r); for (let k = 0; k < r[7].length; k += 2) { const i = r[7][k]; if (i > 19) { use.has(i) ? use.get(i).push(r) : use.set(i, [r]); } } }
  for (const i of use.keys()) names.set(i, crNorm(D.it[i][0]));
  return (asIdx = { by, use, names });
}
function artisanatHtml() {
  const v = asView(), seg = `<div class="picker-row"><div class="seg">${AS_VIEWS.map(([k, l]) => `<button class="${v === k ? "active" : ""}" data-as-view="${k}">${l}</button>`).join("")}</div></div>`;
  const g = loadToolData(v === "desynth" ? "desynth" : v === "macro" ? "macros" : "artisanat"); if (!g.d) return seg + dataWait(g);
  return `${seg}<div class="ga-page">${{ stock: asStockHtml, log: asLogHtml, desynth: asDesynthHtml, food: asFoodHtml, macro: asMacroHtml }[v](g.d)}${asCredit(AS_TC[v])}</div>`;
}

/* ----- Ce que je peux fabriquer avec mon stock ----- */
function asMakeable(D, pool) {
  const X = asIndex(D), seen = new Set(), out = [];
  for (const i in pool) for (const r of X.use.get(+i) || []) {
    if (seen.has(r[0])) continue; seen.add(r[0]);
    const lv = asLevel(r[2]), low = lv < r[3]; if (asUi.mine && low) continue;
    let max = Infinity, miss = [], used = 0;
    for (let k = 0; k < r[7].length; k += 2) { const id = r[7][k], n = r[7][k + 1]; if (id <= 19) continue; const h = pool[id] || 0; if (h < n) miss.push([id, n - h]); else used++; max = Math.min(max, Math.floor(h / n)); }
    if (used) out.push({ r, miss, max, low });
  }
  return out.sort((a, b) => a.miss.length - b.miss.length || b.r[3] - a.r[3] || a.r[2] - b.r[2]);
}
function asStockHtml(D) {
  const pool = perso("asPool"), ids = Object.keys(pool), q = crNorm(asUi.q), X = asIndex(D);
  const hits = q.length > 1 ? [...X.names].filter(([, n]) => n.includes(q)).sort((a, b) => a[1].indexOf(q) - b[1].indexOf(q) || a[1].length - b[1].length).slice(0, 12) : [];
  const res = ids.length ? asMakeable(D, pool) : [], ready = res.filter((x) => !x.miss.length).length, shown = res.slice(0, asUi.max);
  return `<div class="toolbar"><input id="asQ" placeholder="Ajouter un matériau que tu as…" aria-label="Matériau" value="${esc(asUi.q)}" autocomplete="off"></div>
    ${hits.length ? `<div class="cr-hits">${hits.map(([i]) => `<button class="cr-hit" data-as-add="${i}">${asImg(D.it[i][1])}<span><b>${esc(D.it[i][0])}</b></span></button>`).join("")}</div>` : q.length > 1 ? `<p class="muted">Aucun matériau de recette avec ce nom.</p>` : ""}
    ${ids.length ? `<div class="panel"><div class="gear-head"><h3>Mon stock</h3><button class="ghost small" id="asClear">Tout vider</button></div><div class="il-mats">${ids.map((i) => `<div class="gather-item">${asImg(D.it[i]?.[1] || "000000")}<span>${esc(D.it[i]?.[0] || "?")}</span><input type="number" class="as-n" min="0" value="${pool[i]}" data-as-n="${i}" aria-label="Quantité de ${esc(D.it[i]?.[0] || "")}"><button class="remove" data-as-del="${i}" aria-label="Retirer">×</button></div>`).join("")}</div></div>` : `<p class="muted">Ajoute les matériaux que tu as : l'appli te dit ce que tu peux fabriquer, et ce qu'il manque pour le reste.</p>`}
    <div class="cr-chk"><label class="small"><input type="checkbox" id="asMine" ${asUi.mine ? "checked" : ""}> Seulement les recettes de mon niveau</label></div>
    ${ids.length ? `<p class="small">${ready ? `<b>${num(ready)}</b> recette${ready > 1 ? "s" : ""} faisable${ready > 1 ? "s" : ""} tout de suite` : "Rien de faisable tout de suite"}${res.length > ready ? `, ${num(res.length - ready)} où il manque quelque chose` : ""}. Les cristaux ne sont pas comptés.</p>
    <div class="hs-list">${shown.map(({ r, miss, max, low }) => `<div class="hs-plot ${miss.length ? "" : "tool-open"}"><div class="gather-item">${asImg(D.it[r[1]][1])}<b>${esc(D.it[r[1]][0])}</b></div>
      <div class="muted small">${AS_JOBS[r[2]]} niv. ${r[3]}${"★".repeat(r[5])}${low ? " · niveau trop bas" : ""}${r[4] > 1 ? ` · donne ${r[4]}` : ""}${r[6] ? `<br>📕 ${esc(D.it[r[6]]?.[0] || "Livre de maître")}` : ""}</div>
      ${miss.length ? `<div class="small">Il manque : ${miss.map(([i, n]) => `${num(n)} × ${esc(D.it[i][0])}`).join(", ")}</div>` : `<div class="small">Faisable <b>${num(max)} fois</b></div><button class="ghost small" data-as-made="${r[0]}">J'en ai fait une</button>`}</div>`).join("")}</div>
    ${res.length > shown.length ? `<p><button class="ghost small" id="asMore">Voir plus (${num(res.length - shown.length)} restantes)</button></p>` : ""}` : ""}`;
}

/* ----- Carnet d'artisanat ----- */
function asLogHtml(D) {
  asUi.logJob ||= asBest(); const X = asIndex(D), done = perso("craftLog"), pages = D.log[asUi.logJob - 8], all = pages.flatMap((p) => p[2]), n = all.filter((i) => done[i]).length;
  return `<div class="toolbar">${asJobSel("asLogJob", asUi.logJob)}<b>${num(n)} / ${num(all.length)} recettes faites</b></div><div class="bar"><span style="width:${pct(n, all.length)}%"></span></div>
    <div class="cr-chk"><label class="small"><input type="checkbox" id="asHide" ${asUi.hide ? "checked" : ""}> Cacher ce qui est fait</label></div>
    <div class="as-log">${pages.map(([, book, ids], k) => {
      const c = ids.filter((i) => done[i]).length, full = c === ids.length; if (asUi.hide && full) return "";
      const rs = ids.map((i) => X.by.get(i)), lv = rs.map((r) => r[3]), a = Math.min(...lv), b = Math.max(...lv), open = asUi.logPage === k;
      return `<div class="hs-plot"><button class="as-page" data-as-page="${k}" aria-expanded="${open}"><b>${book ? `📕 ${esc(D.it[book]?.[0] || "Livre de maître")}` : a === b ? `Niveau ${a}` : `Niveaux ${a} à ${b}`}</b><span class="tag ${full ? "ok" : ""}">${c} / ${ids.length}</span></button>
        ${open ? `<button class="linkish small" data-as-all="${k}">${full ? "Tout décocher" : "Tout cocher"}</button><div class="il-mats">${rs.filter((r) => !asUi.hide || !done[r[0]]).map((r) => `<label class="gather-item">${asImg(D.it[r[1]][1])}<span>${esc(D.it[r[1]][0])} <span class="muted small">niv. ${r[3]}${"★".repeat(r[5])}</span></span><input type="checkbox" data-as-done="${r[0]}" ${done[r[0]] ? "checked" : ""}></label>`).join("")}</div>` : ""}</div>`;
    }).join("")}</div><p class="muted small">Le jeu ne donne pas ton carnet au Lodestone : c'est toi qui coches.</p>`;
}

/* ----- Désynthèse ----- */
function asDesynthHtml(L) {
  asUi.deJob ||= asBest(); asUi.deLv ??= 1;
  const mid = Math.round(asUi.deLv / 10) * 10, l = L.filter((o) => o[4] === asUi.deJob && Math.abs(o[3] - mid) <= 10).sort((a, b) => !b[5] - !a[5] === 0 ? (a[5] && b[5] ? a[5] - b[5] : !b[6] - !a[6] || b[7] - a[7] || (a[6]?.[1] || 0) - (b[6]?.[1] || 0)) : !a[5] - !b[5]);
  return `<div class="toolbar">${asJobSel("asDeJob", asUi.deJob)}${lvNum("asDeLv", "Niveau de désynthèse", asUi.deLv, 1, 999)}</div>
    <p class="muted small">Ton niveau de désynthèse est dans la fiche de ton personnage, en jeu. L'appli montre les objets autour de ce niveau, les plus faciles à avoir en premier. La désynthèse détruit l'objet.</p>
    ${l.length ? `<div class="hs-list">${l.slice(0, asUi.deMax).map((o) => `<div class="hs-plot"><div class="gather-item">${asImg(o[2])}<b>${esc(o[1])}</b></div><div class="small">Niveau d'objet ${o[3]}</div><div class="muted small">${[o[5] ? `🪙 ${num(o[5])} gils chez un PNJ` : "", o[6] ? `🔨 ${AS_JOBS[o[6][0]] || "Fabriqué"} niv. ${o[6][1]}` : "", o[7] ? "🎣 Récolte ou pêche" : ""].filter(Boolean).join("<br>")}</div>${o[8] ? `<button class="linkish small" data-as-mkt="${o[0]}">Voir le prix au marché</button>` : ""}</div>`).join("")}</div>
    ${l.length > asUi.deMax ? `<p><button class="ghost small" id="asDeMore">Voir plus (${num(l.length - asUi.deMax)} restants)</button></p>` : ""}` : `<p class="muted">Aucun objet facile à avoir autour de ce niveau pour ce métier.</p>`}`;
}

/* ----- Nourriture et potions ----- */
function asFoodHtml(D) {
  const S = Object.entries(D.st).map(([k, l]) => [+k, l]).filter(([k]) => D.foods.some((f) => f[3] === asUi.kind && f[6].some((b) => b[0] === k))).sort((a, b) => a[1].localeCompare(b[1], "fr"));
  if (!S.some(([k]) => k === asUi.st[0])) asUi.st = [S[0][0], 0]; if (!S.some(([k]) => k === asUi.st[1])) asUi.st[1] = 0;
  const [s1, s2] = asUi.st, mine = +asUi.cur || 0;
  const val = (f, s) => { const b = f[6].find((x) => x[0] === s); if (!b) return -1; const h = asUi.hq && f[5], p = h ? b[3] : b[1], m = h ? b[4] : b[2]; return !b[5] ? p : s === s1 && mine ? Math.min(m || Infinity, Math.floor(mine * p / 100)) : m || p; };
  const l = D.foods.filter((f) => f[3] === asUi.kind && val(f, s1) >= 0 && (!s2 || val(f, s2) >= 0)).sort((a, b) => val(b, s1) - val(a, s1) || (s2 ? val(b, s2) - val(a, s2) : 0) || b[4] - a[4]);
  const txt = (f) => { const h = asUi.hq && f[5]; return [...f[6]].sort((a, b) => (b[0] === s1) - (a[0] === s1) || (b[0] === s2) - (a[0] === s2)).map((b) => { const p = h ? b[3] : b[1], m = h ? b[4] : b[2]; return `${b[0] === s1 || b[0] === s2 ? "<b>" : ""}${esc(D.st[b[0]])} +${p}${b[5] ? " %" : ""}${b[5] && m ? ` (max ${num(m)})` : ""}${b[0] === s1 || b[0] === s2 ? "</b>" : ""}`; }).join("<br>"); };
  return `<div class="toolbar">${lostSel("asKind", "Type", [[0, "Nourriture"], [1, "Potions"]], asUi.kind)}${lostSel("asSt1", "Stat principale", S, s1)}${lostSel("asSt2", "Deuxième stat", [[0, "Pas d'autre stat"], ...S.filter(([k]) => k !== s1)], s2)}${lvNum("asCur", `Ma stat (${D.st[s1]})`, asUi.cur, 0, 99999)}</div>
    <div class="cr-chk"><label class="small"><input type="checkbox" id="asHq" ${asUi.hq ? "checked" : ""}> En qualité HQ</label></div>
    ${l.length ? `<div class="hs-list">${l.slice(0, 30).map((f) => `<div class="hs-plot"><div class="gather-item">${asImg(f[2])}<b>${esc(f[1])}${asUi.hq && f[5] ? " HQ" : ""}</b></div><div class="small">${txt(f)}</div>${mine && f[6].find((b) => b[0] === s1)[5] ? `<div class="small">Pour toi : <b>+${num(val(f, s1))}</b> ${esc(D.st[s1])}</div>` : ""}<button class="linkish small" data-as-food="${f[0]}">Voir le prix au marché</button></div>`).join("")}</div>` : `<p class="muted">Rien ne donne ces deux stats à la fois.</p>`}
    <p class="muted small">Les bonus en % sont plafonnés. Écris ta stat pour voir ce que tu gagnes vraiment${l.length > 30 ? ". Les 30 meilleurs sont affichés" : ""}.</p>`;
}

/* ----- Traducteur de macros ----- */
const AS_LANG = [["fr", "Français"], ["en", "Anglais"], ["de", "Allemand"], ["ja", "Japonais"]];
const asKey = (s) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
let asNames = null;
function asTranslate(L, text, from, to) {
  asNames ||= AS_LANG.map((_, k) => { const m = new Map(); for (const n of L) if (n[k] && !m.has(asKey(n[k]))) m.set(asKey(n[k]), n); return m; });
  const RE = /^(\s*\/(?:ac|action|aaction|pvpac|pvpaction|blueaction|bluespell|gaction|generalaction|micon|macroicon)\s+)(?:["“”«]\s*([^"“”»]+?)\s*["“”»]|([^<"]+?))(\s*<.*|\s+[^<]*)?$/i, lines = text.split(/\r?\n/), T = AS_LANG.findIndex(([k]) => k === to);
  const parse = lines.map((l) => { const m = l.match(RE); if (!m) return null; if (m[2]) return { pre: m[1], name: m[2], post: m[4] || "" }; const rest = l.slice(m[1].length), c = rest.indexOf("<"); return { pre: m[1], name: (c < 0 ? rest : rest.slice(0, c)).trim(), post: c < 0 ? "" : " " + rest.slice(c), bare: true }; });
  const look = (p, k) => { if (!p) return null; const hit = asNames[k].get(asKey(p.name)); if (hit || !p.bare) return hit ? { n: hit, tail: "" } : null; const w = p.name.split(" "); for (let i = w.length - 1; i > 0; i--) { const h = asNames[k].get(asKey(w.slice(0, i).join(" "))); if (h) return { n: h, tail: " " + w.slice(i).join(" ") }; } return null; };
  let F = AS_LANG.findIndex(([k]) => k === from); if (F < 0) F = AS_LANG.map((_, k) => parse.filter((p) => look(p, k)).length).reduce((b, n, k, a) => n > a[b] ? k : b, 0);
  const bad = []; const out = lines.map((l, i) => { const p = parse[i]; if (!p) return l; const h = look(p, F); if (!h || !h.n[T]) { bad.push(p.name); return l; } return `${p.pre}"${h.n[T]}"${h.tail}${p.post}`; });
  return { out: out.join("\n"), bad, F, n: parse.filter(Boolean).length };
}
function asMacroHtml(L) {
  const r = asUi.macro.trim() ? asTranslate(L, asUi.macro, asUi.from, asUi.to) : null;
  return `<div class="toolbar">${lostSel("asFrom", "Langue de départ", [["auto", "Langue détectée toute seule"], ...AS_LANG.map(([k, l]) => [k, `Depuis : ${l}`])], asUi.from)}${lostSel("asTo", "Langue d'arrivée", AS_LANG.map(([k, l]) => [k, `Vers : ${l}`]), asUi.to)}</div>
    <div class="as-mac"><label class="small">Ta macro<textarea id="asMacro" rows="12" spellcheck="false" placeholder='/ac "Travail prudent" <wait.3>'>${esc(asUi.macro)}</textarea></label>
    <label class="small">Traduite<textarea id="asOut" rows="12" readonly>${r ? esc(r.out) : ""}</textarea></label></div>
    <div class="cr-btns"><button class="primary" id="asCopy" ${r ? "" : "disabled"}>Copier</button></div>
    ${r ? `<p class="small">${r.n ? `${r.n - r.bad.length} action${r.n - r.bad.length > 1 ? "s" : ""} traduite${r.n - r.bad.length > 1 ? "s" : ""} sur ${r.n}, depuis : ${AS_LANG[r.F][1].toLowerCase()}.` : "Aucune action trouvée dans cette macro."}</p>${r.bad.length ? `<p class="error">Pas reconnu, laissé tel quel : ${esc([...new Set(r.bad)].join(", "))}</p>` : ""}` : ""}
    <p class="muted small">Marche avec les macros de craft, de récolte et de combat. Seuls les noms d'actions changent : le texte et les <code>&lt;wait&gt;</code> restent pareils.</p>`;
}
function bindArtisanat($tab) {
  $tab.querySelectorAll("[data-as-view]").forEach((b) => b.addEventListener("click", () => { localStorage.setItem("asView", b.dataset.asView); renderTab(); }));
  const $p = $tab.querySelector(".ga-page"); if (!$p) return;
  liveInput("asQ", (v) => { asUi.q = v; }); liveInput("asMacro", (v) => { asUi.macro = v; });
  const set = (key, id, v) => { const o = perso(key); v ? (o[id] = v) : delete o[id]; persoSave(key, o); };
  $p.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || b.disabled) return; const d = b.dataset, D = toolData.artisanat?.d;
    if (d.asAdd) { set("asPool", d.asAdd, perso("asPool")[d.asAdd] || 1); asUi.q = ""; renderTab(); const n = document.querySelector(`[data-as-n="${d.asAdd}"]`); n?.focus(); n?.select(); return; }
    if (d.asDel) set("asPool", d.asDel, 0);
    else if (b.id === "asClear") persoSave("asPool", {});
    else if (b.id === "asMore") asUi.max += 60; else if (b.id === "asDeMore") asUi.deMax += 120;
    else if (d.asMade) { const o = perso("asPool"), r = asIndex(D).by.get(+d.asMade); for (let k = 0; k < r[7].length; k += 2) if (r[7][k] > 19) { o[r[7][k]] -= r[7][k + 1]; if (!(o[r[7][k]] > 0)) delete o[r[7][k]]; } if (asIndex(D).use.has(r[1])) o[r[1]] = (o[r[1]] || 0) + r[4]; persoSave("asPool", o); }
    else if (d.asPage) asUi.logPage = asUi.logPage === +d.asPage ? null : +d.asPage;
    else if (d.asAll) { const o = perso("craftLog"), ids = D.log[asUi.logJob - 8][+d.asAll][2], full = ids.every((i) => o[i]); ids.forEach((i) => { full ? delete o[i] : (o[i] = 1); }); persoSave("craftLog", o); }
    else if (d.asMkt) { const o = toolData.desynth.d.find((x) => x[0] === +d.asMkt); return openMarket(o[0], o[1], o[2]); }
    else if (d.asFood) { const f = D.foods.find((x) => x[0] === +d.asFood); return openMarket(f[0], f[1], f[2]); }
    else if (b.id === "asCopy") { const t = document.getElementById("asOut"); navigator.clipboard?.writeText(t.value).then(() => { b.textContent = "Copié ✔"; }, () => { t.select(); }); return; }
    else return; renderTab();
  });
  $p.addEventListener("change", (e) => {
    const t = e.target, d = t.dataset;
    if (d.asN) set("asPool", d.asN, Math.max(0, Math.floor(+t.value) || 0)); else if (t.id === "asMine") asUi.mine = t.checked;
    else if (t.id === "asLogJob") { asUi.logJob = +t.value; asUi.logPage = null; } else if (t.id === "asHide") asUi.hide = t.checked; else if (d.asDone) set("craftLog", d.asDone, +t.checked);
    else if (t.id === "asDeJob") { asUi.deJob = +t.value; asUi.deMax = 60; } else if (t.id === "asDeLv") { asUi.deLv = Math.max(1, Math.min(999, Math.floor(+t.value) || 1)); asUi.deMax = 60; }
    else if (t.id === "asKind") asUi.kind = +t.value; else if (t.id === "asSt1") { asUi.st[0] = +t.value; if (asUi.st[1] === +t.value) asUi.st[1] = 0; asUi.cur = ""; } else if (t.id === "asSt2") asUi.st[1] = +t.value;
    else if (t.id === "asCur") asUi.cur = Math.max(0, Math.floor(+t.value) || 0) || ""; else if (t.id === "asHq") asUi.hq = t.checked;
    else if (t.id === "asFrom") asUi.from = t.value; else if (t.id === "asTo") asUi.to = t.value; else return;
    renderTab();
  });
}

/* ---------- Servants : la tentative qui rapporte le plus ---------- */
const RT_JOBS = { 1: "Combattant ou mage", 16: "Mineur", 17: "Botaniste", 18: "Pêcheur" };
const rtPx = { key: "", at: 0, busy: false, err: null, r: {} };
const rtGet = () => { const o = perso("retainer"), j = RT_JOBS[o.job] ? o.job : 16; return { job: j, lv: 1, il: 1, ga: 0, pe: 0, sort: "gil", ...(o[j] || {}) }; };
const rtCan = (L, c) => L.filter((t) => t[3] === c.job && t[4] <= c.lv && t[5] <= (c.job === 1 ? c.il : c.ga)).map((t) => { const s = c.job === 1 ? c.il : c.pe, q = t[8].filter(([v]) => s >= v), nx = t[8].find(([v]) => s < v); return { t, n: q[q.length - 1]?.[1] || t[8][0][1], nx }; });
async function rtLoad(ids) {
  const home = charHome().world, key = home + ids.join(); if (!home || rtPx.busy || (rtPx.key === key && Date.now() - rtPx.at < 600e3)) return;
  Object.assign(rtPx, { key, at: Date.now(), busy: true, err: null, r: {} });
  try { for (let k = 0; k < ids.length; k += 100) for (const x of (await getJson(`${UNI}/aggregated/${encodeURIComponent(home)}/${ids.slice(k, k + 100).join(",")}`)).results || []) rtPx.r[x.itemId] = x; } catch (e) { rtPx.err = e.message; }
  rtPx.busy = false; if (state.tab === "activities" && state.activity === "retainer") renderTab();
}
function retainerHtml() {
  const g = loadToolData("servants"); if (!g.d) return dataWait(g);
  const c = rtGet(), home = charHome().world, can = rtCan(g.d, c), ids = can.filter((x) => x.t[9]).map((x) => x.t[0]);
  const head = `<div class="toolbar">${lostSel("rtJob", "Métier du servant", Object.entries(RT_JOBS), c.job)}${lvNum("rt_lv", "Niveau", c.lv, 1, 100)}${c.job === 1 ? lvNum("rt_il", "Niveau d'objet moyen", c.il, 1, 9999) : lvNum("rt_ga", "Collecte", c.ga, 0, 99999) + lvNum("rt_pe", "Savoir-faire", c.pe, 0, 99999)}${lostSel("rtSort", "Trier", [["gil", "Rapporte le plus"], ["sold", "Se vend le plus vite"], ["exp", "Donne le plus d'exp"]], c.sort)}</div>
    <p class="muted small">Recopie les stats de ton servant depuis sa fiche en jeu. L'appli les garde pour chaque métier.</p>`, foot = asCredit("retainer-ventures") + `<p class="muted small">Prix <a href="https://universalis.app/" target="_blank" rel="noopener">Universalis ↗</a>, remontés par les joueurs.</p>`;
  if (!can.length) return `${head}<p class="muted">Aucune tentative possible avec ces stats.</p>${foot}`;
  if (!home) return `${head}<p class="error">Le monde de ton personnage n'est pas connu, impossible de lire les prix.</p>`;
  if (ids.length) rtLoad(ids);
  if (rtPx.busy) return `${head}<p class="loading">Lecture des prix sur ${esc(home)}…</p>${foot}`;
  if (rtPx.err) return `${head}<p class="error">Prix indisponibles : ${esc(rtPx.err)}</p><button class="ghost small" id="rtRetry">Réessayer</button>${foot}`;
  const rows = can.map((x) => ({ ...x, p: dvRow([x.t[0], 1, x.n, 0, 0, 0], rtPx) })).sort((a, b) => c.sort === "exp" ? b.t[6] - a.t[6] : c.sort === "sold" ? b.p.sold - a.p.sold : b.p.rate - a.p.rate);
  return `${head}<div class="tbl-wrap"><table class="hs-table dv-table"><thead><tr><th>Objet rapporté</th><th>Valeur</th><th>Vendus par jour</th><th>Exp</th></tr></thead><tbody>${rows.slice(0, 40).map(({ t, n, nx, p }) => `<tr><td><div class="gather-item">${asImg(t[2])}<span>${t[9] ? `<button class="linkish dv-name" data-rt-mkt="${t[0]}" title="Voir le marché">${esc(t[1])}</button>` : `<b>${esc(t[1])}</b>`}<span class="muted small dv-sub">${n} objets · niv. ${t[4]}${nx ? ` · ${nx[1]} avec ${num(nx[0])} ${c.job === 1 ? "de niveau d'objet" : "de savoir-faire"}` : ""}</span></span></div></td><td><b>${p.price ? gil(p.rate) : "—"}</b>${p.price ? `<div class="muted small">${gil(p.price)} pièce</div>` : ""}</td><td>${p.price ? dvSold(p.sold) : "—"}</td><td>${num(t[6])}</td></tr>`).join("")}</tbody></table></div>
    <p class="muted small">${num(can.length)} tentatives possibles${can.length > 40 ? ", les 40 premières sont affichées" : ""}. Chacune dure 1 h et coûte 1 jeton de tâche. Prix prudent, avant la taxe de vente. Mineur, botaniste et pêcheur : l'objet doit déjà être dans ton propre carnet pour y envoyer un servant.</p>${foot}`;
}
function bindRetainer($tab) {
  const save = (f) => { const o = perso("retainer"), c = rtGet(); f(o, c); persoSave("retainer", o); renderTab(); };
  document.getElementById("rtJob")?.addEventListener("change", (e) => save((o) => { o.job = +e.target.value; }));
  document.getElementById("rtSort")?.addEventListener("change", (e) => save((o, c) => { o.job = c.job; o[c.job] = { ...o[c.job], sort: e.target.value }; }));
  $tab.querySelectorAll('input[id^="rt_"]').forEach((i) => i.addEventListener("change", () => save((o, c) => { o.job = c.job; o[c.job] = { ...o[c.job], [i.id.slice(3)]: Math.max(+i.min, Math.min(+i.max, Math.floor(+i.value) || 0)) }; })));
  document.getElementById("rtRetry")?.addEventListener("click", () => { rtPx.key = ""; renderTab(); });
  $tab.querySelectorAll("[data-rt-mkt]").forEach((b) => b.addEventListener("click", () => { const t = toolData.servants.d.find((x) => x[0] === +b.dataset.rtMkt); openMarket(t[0], t[1], t[2]); }));
}

/* ---------- Cartes au trésor : retrouver l'endroit ---------- */
const TR_ZOOM = 6;
function tresorHtml() {
  const g = loadToolData("tresors"); if (!g.d) return dataWait(g);
  const D = g.d, items = Object.keys(D.it).map(Number).sort((a, b) => b - a); if (!D.it[asUi.trItem]) asUi.trItem = items[0];
  const pts = D.pt.map((p, i) => [...p, i]).filter((p) => p[0] === asUi.trItem), maps = [...new Set(pts.map((p) => p[1]))].sort((a, b) => D.maps[a][1].localeCompare(D.maps[b][1], "fr"));
  if (!maps.includes(asUi.trMap)) asUi.trMap = maps[0];
  const [url, zone, sf] = D.maps[asUi.trMap], pc = (v) => (v - 1) * sf / 41, src = `${XIV}/asset/map/${url}`, list = pts.filter((p) => p[1] === asUi.trMap).sort((a, b) => a[3] - b[3] || a[2] - b[2]), sel = list.find((p) => p[4] === asUi.trSel);
  const thumb = (p) => { // morceau de carte centré sur le coffre, comme sur le parchemin
    const pos = (v) => Math.max(0, Math.min(100, (v / 100 * TR_ZOOM - 0.5) / (TR_ZOOM - 1) * 100)), at = (v) => v * TR_ZOOM - pos(v) * (TR_ZOOM - 1), x = pc(p[2]), y = pc(p[3]);
    return `<button class="tr-spot ${sel === p ? "active" : ""}" data-tr-spot="${p[4]}" aria-label="X ${p[2]}, Y ${p[3]}"><span class="tr-crop" style="background-image:url('${src}');background-size:${TR_ZOOM * 100}%;background-position:${pos(x)}% ${pos(y)}%"><i style="left:${at(x)}%;top:${at(y)}%">✖</i></span><span class="small">X ${p[2]} ; Y ${p[3]}</span></button>`; };
  return `<div class="ga-page"><div class="toolbar">${lostSel("trItem", "Carte", items.map((i) => [i, `${esc(D.it[i][0])}${D.it[i][2] > 1 ? ` (${D.it[i][2]} joueurs)` : " (seul)"}`]), asUi.trItem)}${lostSel("trMap", "Zone", maps.map((m) => [m, esc(D.maps[m][1])]), asUi.trMap)}</div>
    <p class="muted small">Déchiffre ta carte en jeu, choisis sa zone ici, puis compare le dessin du parchemin avec les images. Clique sur la bonne pour la voir sur la grande carte.</p>
    ${sel ? `<div class="strat-img ga-map" title="Cliquer pour agrandir"><img src="${src}" alt="Carte : ${esc(zone)}"><span class="ga-pin" style="left:${pc(sel[2])}%;top:${pc(sel[3])}%;width:3.5%;height:3.5%"></span><span class="zoom-hint">⤢</span></div><p><b>${esc(zone)}, X ${sel[2]} ; Y ${sel[3]}</b></p>` : ""}
    <div class="tr-grid">${list.map(thumb).join("")}</div>${asCredit("treasure-finder")}</div>`;
}
function bindTresor($tab) {
  document.getElementById("trItem")?.addEventListener("change", (e) => { asUi.trItem = +e.target.value; asUi.trSel = null; renderTab(); });
  document.getElementById("trMap")?.addEventListener("change", (e) => { asUi.trMap = +e.target.value; asUi.trSel = null; renderTab(); });
  $tab.querySelectorAll("[data-tr-spot]").forEach((b) => b.addEventListener("click", () => { asUi.trSel = +b.dataset.trSpot; renderTab(); document.querySelector(".ga-map")?.scrollIntoView({ block: "center" }); }));
  $tab.querySelector(".ga-map")?.addEventListener("click", (e) => openLightbox(e.currentTarget));
}

/* ---------- Prochaines réinitialisations (dans « Ma semaine ») ---------- */
const RESETS = [["leve", "Autorisations de mandat (+3)", 12, 0], ["ocean", "Départ de la pêche en mer", 2, 0], ["daily", "Remise à zéro du jour (roulettes, tribus…)", 24, 15], ["gc", "Livraisons de Grande Compagnie", 24, 20], ["weekly", "Remise à zéro de la semaine", 168, 128]];
const resetNext = ([, , every, at], now) => { const s = every * 36e5, o = at * 36e5; return Math.floor((now - o) / s) * s + o + s; };
function resetsHtml() {
  const now = Date.now(), on = perso("resetOn");
  return `<details class="as-resets" ${localStorage.getItem("resetsOpen") === "1" ? "open" : ""}><summary>⏰ Prochaines remises à zéro</summary>${RESETS.map((r) => [r, resetNext(r, now)]).sort((a, b) => a[1] - b[1]).map(([r, t]) => `<div class="gather-item"><span class="small">${r[1]}<span class="muted dv-sub">${r[0] === "weekly" ? new Date(t).toLocaleDateString("fr-FR", { weekday: "long" }) + " " : ""}à ${hhmm(t)}, dans ${untilTxt(t - now)}</span></span><button class="linkish" data-reset-on="${r[0]}" aria-pressed="${!!on[r[0]]}" aria-label="Alerte : ${r[1]}" title="${on[r[0]] ? "Ne plus m'alerter" : "M'alerter"}">${on[r[0]] ? "🔔" : "🔕"}</button></div>`).join("")}<p class="muted small">La cloche t'alerte tant que l'appli est ouverte.</p></details>`;
}
function bindResets($root) {
  $root.querySelector(".as-resets")?.addEventListener("toggle", (e) => localStorage.setItem("resetsOpen", e.target.open ? "1" : "0"));
  $root.querySelectorAll("[data-reset-on]").forEach((b) => b.addEventListener("click", () => { const o = perso("resetOn"), k = b.dataset.resetOn; o[k] ? delete o[k] : (o[k] = 1); persoSave("resetOn", o); renderTab(); }));
}
function resetAlerts() {
  if (!state.charId) return; const on = perso("resetOn"), now = Date.now();
  for (const r of RESETS) if (on[r[0]]) { const t = resetNext(r, now - 60e3); if (t <= now) toolAlert(`reset:${r[0]}:${t}`, r[1]); }
}
setInterval(resetAlerts, 15e3);
