// Sous-marins de compagnie : ma flotte, carte et déblocages, secteurs et butins, meilleurs trajets, montages.
// Données : jeu via XIVAPI ; déblocages, paliers et formules de SubmarineTracker, taux de butin de FFXIVGachaSpreadsheet
// (© 2023 Infi, licence MIT), relevés par les joueurs. Rien ne s'exécute ici avant l'appel de l'appli.

const SUB_CLASS = { 3: ["Shark", "S"], 2: ["Unkiu", "U"], 1: ["Whale", "W"], 4: ["Coelacanth", "C"], 5: ["Syldra", "Y"], 8: ["Shark II", "S+"], 7: ["Unkiu II", "U+"], 6: ["Whale II", "W+"], 9: ["Coelacanth II", "C+"], 10: ["Syldra II", "Y+"] };
const SUB_SLOT = ["Hull", "Stern", "Bow", "Bridge"], SUB_STAT = ["Surveillance", "Retrieval", "Speed", "Range", "Favor"];
const SUB_TABS = [["mine", "My submersibles"], ["routes", "Best voyages"], ["map", "Map and unlocks"], ["sectors", "Sectors and loot"], ["builds", "Builds"], ["guide", "Beginner's guide"]];
const subUi = { map: 1, mode: "unlock", sel: 0, plan: [], q: "", sMap: 0, goal: "exp", item: 0, itemQ: "", limit: 24, sort: "total", rMap: 0, only: true, key: "", res: null, busy: false, bSort: 2, bMin: [0, 0, 0, 0, 0], bRoute: true, bT3: true, bOpt: true, bFav: true };
const subD = () => toolData.subs.d;
const secName = (id) => { const s = subD().sectors[id]; return `${s.l} · ${s.n}`; };
const hms = (s) => { const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return `${d ? d + " j " : ""}${h} h ${String(m).padStart(2, "0")}`; };

/* ---------- Flotte ---------- */
const getSubs = () => { const l = perso("subs").list || []; return [0, 1, 2, 3].map((i) => ({ n: `Submarine ${i + 1}`, back: 0, r: "", rank: 1, exp: 0, parts: [3, 4, 1, 2], route: [], ...l[i] })); };
const subCur = () => perso("subs").cur || 0;
const saveSub = (i, patch) => { const l = getSubs(); Object.assign(l[i], patch); persoSave("subs", { ...perso("subs"), list: l }); };
const subPart = (id) => subD().parts.find((p) => p[0] === id);
// [surveillance, récupération, vitesse, portée, faveur], capacité utilisée et rang minimal
function subStats(rank, parts) {
  const R = subD().ranks[Math.min(Math.max(rank, 1), subD().ranks.length) - 1], P = parts.map(subPart);
  return { rank, st: [0, 1, 2, 3, 4].map((i) => R[2 + i] + P.reduce((s, p) => s + p[5 + i], 0)), cost: P.reduce((s, p) => s + p[4], 0), cap: R[0], need: Math.max(...P.map((p) => p[3])) };
}
const subCode = (parts) => parts.map((id) => SUB_CLASS[subPart(id)[2]][1]).join(" ");
const curBuild = () => { const s = getSubs()[subCur()]; return { ...subStats(s.rank, s.parts), sub: s }; };
const subUnlocked = () => perso("subsUnlock");

/* ---------- Trajets : mêmes formules que le jeu, relevées par SubmarineTracker ---------- */
const vec = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const legDist = (a, s) => Math.floor(vec(a, s.p) * .035) + s.d;
const legTime = (a, s, speed) => Math.floor(vec(a, s.p) * 3990 / (speed * 100) * 60) + Math.floor(s.t * 7000 / (speed * 100) * 60);
function routeInfo(ids, speed) {
  const D = subD(); let at = D.start[D.sectors[ids[0]].m], dist = 0, time = 43200;
  for (const id of ids) { const s = D.sectors[id]; dist += legDist(at, s); time += legTime(at, s, Math.max(speed, 1)); at = s.p; }
  return { ids, dist, time, tank: ids.reduce((n, id) => n + D.sectors[id].c, 0) };
}
// Meilleur ordre pour des secteurs donnés : le plus court en portée
function bestOrder(ids, speed) {
  let best = null;
  const go = (left, path) => { if (!left.length) { const r = routeInfo(path, speed); if (!best || r.dist < best.dist || (r.dist === best.dist && r.time < best.time)) best = r; return; } left.forEach((x, i) => go(left.filter((_, j) => j !== i), [...path, x])); };
  go(ids, []); return best;
}
const sectorExp = (s, st) => Math.floor(s.x * (st[1] >= s.b[3] ? 1.25 : 1));
const tierOdds = (s, surv) => (surv >= s.b[1] && s.p3) || (surv >= s.b[0] && s.p2) || [1];
const lootRate = (s, l, surv) => (tierOdds(s, surv)[l[0] - 1] || 0) * l[2];
function lootQty(s, l, ret) { const r = ret >= s.b[3] ? l[5] : ret >= s.b[2] ? l[4] : l[3]; return r ? (r[0] + r[1]) / 2 : l[6]; }
// Rang atteint après un gain d'EXP
function rankAfter(rank, exp, gain) { const R = subD().ranks; let left = exp + gain; while (rank < R.length && left >= R[rank - 1][1]) { left -= R[rank - 1][1]; rank++; } return rank; }
const sectorGil = (s, st) => s.i.reduce((n, l) => n + lootRate(s, l, st[0]) * lootQty(s, l, st[1]) * subD().items[l[1]][3], 0);
const sectorItem = (s, st, item) => s.i.reduce((n, l) => n + (l[1] === item ? lootRate(s, l, st[0]) * lootQty(s, l, st[1]) : 0), 0);
function searchMap(map, b, allowed, limit, value) {
  const D = subD(), S = Object.entries(D.sectors).filter(([id, s]) => s.m === map && s.r <= b.rank && allowed(+id)).map(([id, s]) => ({ id: +id, s, v: value(s) }));
  const speed = Math.max(b.st[2], 1), range = b.st[3], n = S.length, nodes = [D.start[map], ...S.map((x) => x.s.p)];
  const dist = nodes.map((a) => S.map((x) => legDist(a, x.s))), time = nodes.map((a) => S.map((x) => legTime(a, x.s, speed)));
  const found = new Map(), path = [];
  const go = (at, d, t, v, mask) => {
    for (let i = 0; i < n; i++) {
      if (mask & (1 << i)) continue;
      const d2 = d + dist[at][i], t2 = t + time[at][i];
      if (d2 > range || t2 > limit) continue;
      const m = mask | (1 << i), v2 = v + S[i].v, old = found.get(m);
      path.push(S[i].id);
      if (v2 > 0 && (!old || t2 < old.time)) found.set(m, { ids: [...path], dist: d2, time: t2, v: v2, map });
      if (path.length < 5) go(i + 1, d2, t2, v2, m);
      path.pop();
    }
  };
  go(0, 0, 43200, 0, 0);
  return [...found.values()];
}
const goalValue = (b) => subUi.goal === "exp" ? (s) => sectorExp(s, b.st) : subUi.goal === "gil" ? (s) => sectorGil(s, b.st) : (s) => sectorItem(s, b.st, subUi.item);
function runRoutes() {
  const b = curBuild(), un = subUnlocked(), useUn = subUi.only && Object.keys(un).length > 0;
  const key = JSON.stringify([b.st, b.rank, subUi.goal, subUi.goal === "item" && subUi.item, subUi.limit, subUi.sort, subUi.rMap, useUn && un]);
  if (subUi.key === key) return;
  Object.assign(subUi, { key, res: null, busy: true });
  const maps = subUi.rMap ? [subUi.rMap] : Object.keys(subD().maps).map(Number), all = [], score = subUi.sort === "hour" ? (r) => r.v / r.time : (r) => r.v;
  const step = () => {
    if (subUi.key !== key) return;
    const m = maps.shift();
    if (m) { all.push(...searchMap(m, b, (id) => !useUn || un[id], subUi.limit ? subUi.limit * 3600 : Infinity, goalValue(b)).sort((x, y) => score(y) - score(x) || x.time - y.time).slice(0, 25)); setTimeout(step); return; }
    subUi.res = all.sort((x, y) => score(y) - score(x) || x.time - y.time).slice(0, 25); subUi.busy = false;
    if (state.tab === "activities" && state.activity === "subs") renderTab();
  };
  setTimeout(step);
}

/* ---------- Affichage ---------- */
const subTab = () => { const t = localStorage.getItem("subsTab"); return SUB_TABS.some(([k]) => k === t) ? t : "mine"; };
const subPick = () => `<label>With <select id="suCur">${getSubs().map((s, i) => `<option value="${i}" ${i === subCur() ? "selected" : ""}>${esc(s.n)} (rang ${s.rank}, ${subCode(s.parts)})</option>`).join("")}</select></label>`;
const mapOpts = (cur, all) => `${all ? `<option value="0">All the maps</option>` : ""}${Object.entries(subD().maps).map(([k, n]) => `<option value="${k}" ${+k === cur ? "selected" : ""}>${k}. ${esc(n)}</option>`).join("")}`;
const statLine = (st) => `<div class="su-stats">${SUB_STAT.map((n, i) => `<span><b>${st[i]}</b> ${n}</span>`).join("")}</div>`;
const routeTxt = (ids) => ids.map((id) => subD().sectors[id].l).join(" → ");
const assignBtn = (ids) => `<button class="ghost small" data-su-assign="${ids.join()}">🚢 Give to ${esc(getSubs()[subCur()].n)}</button>`;
function subsAppHtml() {
  const g = loadToolData("subs"); if (!g.d) return dataWait(g);
  const t = subTab();
  return `<div class="picker-row su-tabs"><div class="seg">${SUB_TABS.map(([k, l]) => `<button class="${t === k ? "active" : ""}" aria-pressed="${t === k}" data-su-tab="${k}">${l}</button>`).join("")}</div></div>
    ${{ mine: subMineHtml, routes: subRoutesHtml, map: subMapHtml, sectors: subSectorsHtml, builds: subBuildsHtml, guide: subGuideHtml }[t]()}
    <p class="muted small">Game data, SubmarineTracker and FFXIVGachaSpreadsheet (© 2023 Infi, MIT licence). Loot rates measured by players: they are averages.</p>`;
}
function subMineHtml() {
  const now = Date.now(), subs = getSubs(), next = subs.filter((s) => s.back > now).sort((a, b) => a.back - b.back)[0], D = subD();
  return `<div class="gear-head"><p class="muted small">${next ? `Next return: ${esc(next.n)}, ${whenTxt(next.back)}.` : `Set the rank and parts of each submersible: the other pages use them. No submersible yet? <button class="linkish" data-su-tab="guide">Read the beginner's guide</button>.`}</p>${muteBtn()}</div>
    <div class="hs-list su-fleet">${subs.map((s, i) => { const b = subStats(s.rank, s.parts), r = s.route.length ? routeInfo(s.route, b.st[2]) : null, bad = b.need > s.rank ? `a part requires rank ${b.need}` : b.cost > b.cap ? `too heavy: ${b.cost} / ${b.cap}` : "";
      const far = r && (r.dist > b.st[3] ? "range too low" : s.route.some((id) => D.sectors[id].r > s.rank) ? "rank too low" : "");
      return `<div class="hs-plot ${s.back && s.back <= now ? "tool-open" : ""}">
      <input class="sub-name" data-sub-name="${i}" value="${esc(s.n)}" aria-label="Name of submersible ${i + 1}" maxlength="30">
      <div>${!s.back ? `<span class="tag">in port</span>` : s.back <= now ? `<span class="tag ok">back!</span> <span class="muted small">for ${whenTxt(s.back)}</span>` : `<span class="tag">in ${inTxt(s.back - now)}</span> <span class="muted small">${whenTxt(s.back)}</span>`}</div>
      <div class="su-parts"><label>Rank <input type="number" min="1" max="${D.ranks.length}" value="${s.rank}" data-su-rank="${i}"></label><label>Current EXP <input type="number" min="0" value="${s.exp || ""}" placeholder="0" data-su-exp="${i}"></label>
        ${SUB_SLOT.map((n, k) => `<label>${n} <select data-su-part="${i}:${k}">${D.parts.filter((p) => p[1] === k).map((p) => `<option value="${p[0]}" ${p[0] === s.parts[k] ? "selected" : ""}>${SUB_CLASS[p[2]][0]} (${SUB_CLASS[p[2]][1]}) · rang ${p[3]}</option>`).join("")}</select></label>`).join("")}</div>
      ${statLine(b.st)}${bad ? `<p class="error small">⚠️ ${bad}</p>` : `<p class="muted small">Capacity ${b.cost} / ${b.cap}</p>`}
      ${r ? `<p class="small"><b>${esc(D.maps[D.sectors[s.route[0]].m])}</b>: ${routeTxt(s.route)} <button class="linkish" data-su-noroute="${i}">remove</button><br><span class="muted">${hms(r.time)} · range ${r.dist} · ${r.tank} ceruleum tank${r.tank > 1 ? "s" : ""} · ${num(s.route.reduce((n, id) => n + sectorExp(D.sectors[id], b.st), 0))} EXP</span>${far ? `<br><span class="error">⚠️ ${far}</span>` : ""}</p>` : `<p class="muted small">No voyage: choose one in “Best voyages” or on the map.</p>`}
      ${s.back ? `<button class="ghost small" data-sub-clear="${i}">${s.back <= now ? "Collected" : "Cancel"}</button>`
        : `${r && !far && !bad ? `<button class="ghost small" data-su-go="${i}">▶ Set off (${hms(r.time)})</button>` : ""}
          <details class="su-man"><summary>Enter the duration by hand</summary><div class="sub-go">${[["d", "j", 9], ["h", "h", 23], ["m", "min", 59]].map(([k, l, m]) => `<label><input type="number" min="0" max="${m}" data-sub-${k}="${i}"> ${l}</label>`).join("")}<button class="ghost small" data-sub-go="${i}">Set off</button></div></details>`}
    </div>`; }).join("")}</div>`;
}
function subRoutesHtml() {
  const D = subD(), b = curBuild(), un = Object.keys(subUnlocked()).length, item = D.items[subUi.item];
  const head = `<div class="toolbar">${subPick()}
      <select id="suGoal" aria-label="Goal">${[["exp", "EXP"], ["gil", "Gil (sold to NPCs)"], ["item", "A specific item"]].map(([k, l]) => `<option value="${k}" ${subUi.goal === k ? "selected" : ""}>${l}</option>`).join("")}</select>
      <select id="suLimit" aria-label="Maximum duration">${[[24, "24 h max"], [36, "36 h max"], [48, "48 h max"], [0, "No limit"]].map(([k, l]) => `<option value="${k}" ${subUi.limit === k ? "selected" : ""}>${l}</option>`).join("")}</select>
      <select id="suRMap" aria-label="Map">${mapOpts(subUi.rMap, true)}</select>
      <select id="suSort" aria-label="Sort"><option value="total">Best total per voyage</option><option value="hour" ${subUi.sort === "hour" ? "selected" : ""}>Best per hour</option></select></div>
    ${subUi.goal === "item" ? `<div class="toolbar"><input id="suItem" list="suItems" placeholder="Item to farm…" value="${esc(item?.[0] || subUi.itemQ)}"><datalist id="suItems">${Object.values(D.items).map((x) => `<option value="${esc(x[0])}">`).join("")}</datalist></div>` : ""}
    <label class="small"><input type="checkbox" id="suOnly" ${subUi.only ? "checked" : ""}> Only my unlocked sectors ${un ? `(${un} ticked)` : `<span class="muted">(nothing ticked on the map: every sector of your rank is suggested)</span>`}</label>`;
  if (subUi.goal === "item" && !item) return head + `<p class="muted">Choose an item in the list.</p>`;
  runRoutes();
  const unit = (v) => subUi.goal === "exp" ? `${num(Math.round(v))} EXP` : subUi.goal === "gil" ? `≈ ${num(Math.round(v))} g` : `≈ ${v.toLocaleString("en-GB", { maximumFractionDigits: v < 1 ? 2 : 1 })} per voyage`;
  return `${head}${subUi.busy || !subUi.res ? `<p class="loading">Calculating voyages…</p>` : !subUi.res.length ? `<p class="muted">No voyage possible with this submersible and these settings.</p>` : `<div class="hs-list">${subUi.res.map((r, i) => `<div class="hs-plot">
      <div class="tool-top"><b>#${i + 1} · ${unit(r.v)}</b><span class="muted small">${hms(r.time)}</span></div>
      <div><span class="muted small">${esc(D.maps[r.map])}</span><br><b>${routeTxt(r.ids)}</b></div>
      <div class="muted small">${r.ids.map((id) => esc(D.sectors[id].n)).join(" → ")}<br>${subUi.goal === "exp" ? `rang ${b.rank} → ${rankAfter(b.rank, b.sub.exp, r.v)} · ` : ""}${subUi.goal === "item" ? "" : unit(r.v / r.time * 3600) + "/h · "}range ${r.dist} / ${b.st[3]} · ${r.ids.reduce((n, id) => n + D.sectors[id].c, 0)} tank(s)</div>${assignBtn(r.ids)}</div>`).join("")}</div>`}
    <p class="muted small">${subUi.goal === "exp" ? "Guaranteed EXP: +25% when your retrieval reaches a sector's optimal tier. The game can give more." : "Estimate on each sector's first loot roll; the second, possible with enough favor, isn't counted."}</p>`;
}
const unlockChain = (id) => { const c = []; for (let x = id; x; x = subD().sectors[x].u) c.unshift(x); return c; };
function sectorBoxHtml(id) {
  const D = subD(), s = D.sectors[id], b = curBuild(), un = subUnlocked(), next = Object.keys(D.sectors).filter((k) => D.sectors[k].u === +id), chain = unlockChain(+id);
  return `<div class="panel"><div class="gear-head"><h3>${esc(secName(id))}</h3><label class="small"><input type="checkbox" data-su-un="${id}" ${un[id] ? "checked" : ""}> unlocked</label></div>
    <p class="muted small">${esc(D.maps[s.m])} · rank ${s.r} · ${"★".repeat(s.s)} · ${num(s.x)} EXP · range ${s.d} · ${s.c} tank(s)</p>
    <p class="small">${s.u ? `🔓 Unlocked by exploring <button class="linkish" data-su-sec="${s.u}">${esc(secName(s.u))}</button>${D.sectors[s.u].m !== s.m ? ` (${esc(D.maps[D.sectors[s.u].m])})` : ""}` : "🔓 Open from the start"}${next.length ? `<br>➜ Opens ${next.map((k) => `<button class="linkish" data-su-sec="${k}">${esc(secName(k))}</button>`).join(", ")}` : ""}${s.k & 1 ? "<br>🚢 Also gives a new submersible" : ""}${s.k & 2 ? "<br>🗺️ Opens the next map" : ""}</p>
    ${chain.length > 1 ? `<details class="mkt-more"><summary>The whole chain (${chain.filter((x) => !un[x]).length} sector(s) to unlock)</summary><p class="small">${chain.map((x) => `${un[x] ? "✅" : "⬜"} ${esc(secName(x))}`).join("<br>")}</p></details>` : ""}
    ${tierHtml(s, b.st)}${lootHtml(s, b.st)}</div>`;
}
const okTag = (ok, t) => `<span class="${ok ? "ok-text" : "muted"}">${ok ? "✓" : "✗"} ${t}</span>`;
const tierHtml = (s, st) => `<p class="small">For ${esc(getSubs()[subCur()].n)}: ${okTag(st[0] >= s.b[0], `surveillance ${s.b[0]} (tier 2)`)} · ${okTag(st[0] >= s.b[1], `${s.b[1]} (tier 3)`)} · ${okTag(st[1] >= s.b[2], `retrieval ${s.b[2]} (normal)`)} · ${okTag(st[1] >= s.b[3], `${s.b[3]} (optimal)`)} · ${okTag(st[4] >= s.b[4], `favor ${s.b[4]} (second loot)`)}</p>`;
const lootHtml = (s, st) => `<div class="tbl-wrap"><table class="hs-table"><thead><tr><th>Loot</th><th>Tier</th><th>Your odds</th><th>Quantity</th></tr></thead><tbody>${s.i.map((l) => { const it = subD().items[l[1]], r = lootRate(s, l, st[0]), q = st[1] >= s.b[3] ? l[5] : st[1] >= s.b[2] ? l[4] : l[3];
  return `<tr><td><span class="su-it"><img src="${ICON6(it[1])}" alt="" loading="lazy">${esc(it[0])}${it[2] ? ` <button class="linkish" data-su-mkt="${l[1]}" title="Market price" aria-label="Price of ${esc(it[0])}">💰</button>` : ""}</span></td><td>${l[0]}</td><td>${r ? pc(r) : `<span class="muted">surveillance ${s.b[l[0] - 1 ? l[0] - 2 : 0]}</span>`}</td><td>${q ? (q[0] === q[1] ? q[0] : `${q[0]} to ${q[1]}`) : `≈ ${l[6]}`}</td></tr>`; }).join("")}</tbody></table></div>`;
function subMapHtml() {
  const D = subD(), un = subUnlocked(), ids = Object.keys(D.sectors).map(Number).filter((id) => D.sectors[id].m === subUi.map), P = (p) => `${p[0]},${p[1]}`;
  const chain = subUi.mode === "unlock" && subUi.sel ? new Set(unlockChain(subUi.sel)) : new Set(), plan = subUi.plan, b = curBuild(), st = D.start[subUi.map];
  const r = plan.length ? bestOrder(plan, b.st[2]) : null, max = (k) => Math.max(...plan.map((id) => D.sectors[id].b[k]));
  return `<div class="toolbar"><select id="suMap" aria-label="Map">${mapOpts(subUi.map)}</select>
      <div class="seg">${[["unlock", "Unlocks"], ["plan", "Prepare a voyage"]].map(([k, l]) => `<button class="${subUi.mode === k ? "active" : ""}" data-su-mode="${k}">${l}</button>`).join("")}</div>${subUi.mode === "plan" ? subPick() : ""}</div>
    <p class="muted small">${subUi.mode === "unlock" ? "Click a sector to see how to open it and what is found there. Tick “unlocked”: the sectors before it get ticked too." : "Click up to 5 sectors: the app puts them in the best order."} Unlocked: ${ids.filter((id) => un[id]).length} / ${ids.length}.</p>
    <div class="su-mapwrap"><svg class="su-map" viewBox="0 0 1000 1000" role="group" aria-label="Map ${esc(D.maps[subUi.map])}">
      ${ids.map((id) => { const s = D.sectors[id], f = D.sectors[s.u]; return f && f.m === s.m ? `<line x1="${f.p[0]}" y1="${f.p[1]}" x2="${s.p[0]}" y2="${s.p[1]}" class="${chain.has(id) && chain.has(s.u) ? "on" : ""}"/>` : ""; }).join("")}
      ${r ? `<polyline points="${[st, ...r.ids.map((id) => D.sectors[id].p)].map(P).join(" ")}"/>` : ""}
      <text class="su-start" x="${st[0]}" y="${st[1] + 14}">⚓</text>
      ${ids.map((id) => { const s = D.sectors[id], k = r ? r.ids.indexOf(id) : -1; return `<g tabindex="0" role="button" data-su-node="${id}" aria-label="${esc(secName(id))}${un[id] ? ", unlocked" : ""}" class="${un[id] ? "un" : ""} ${chain.has(id) ? "ch" : ""} ${subUi.mode === "unlock" && subUi.sel === id || k >= 0 ? "sel" : ""}"><title>${esc(secName(id))} · rang ${s.r}</title><circle cx="${s.p[0]}" cy="${s.p[1]}" r="25"/><text x="${s.p[0]}" y="${s.p[1] + 9}">${s.l}</text>${k >= 0 ? `<text class="su-n" x="${s.p[0] + 27}" y="${s.p[1] - 18}">${k + 1}</text>` : ""}</g>`; }).join("")}</svg></div>
    ${subUi.mode === "unlock" ? (subUi.sel && D.sectors[subUi.sel].m === subUi.map ? sectorBoxHtml(subUi.sel) : "")
      : r ? `<div class="panel"><h3>${routeTxt(r.ids)}</h3><p>${hms(r.time)} · range ${r.dist} / ${b.st[3]} ${r.dist > b.st[3] ? `<span class="error">too far for this submersible</span>` : ""}<br><span class="muted">${num(plan.reduce((n, id) => n + sectorExp(D.sectors[id], b.st), 0))} EXP · ≈ ${num(Math.round(plan.reduce((n, id) => n + sectorGil(D.sectors[id], b.st), 0)))} g at an NPC · ${r.tank} tank(s)</span></p>
        <p class="small">To have everything: ${okTag(b.st[0] >= max(1), `surveillance ${max(1)}`)} · ${okTag(b.st[1] >= max(3), `retrieval ${max(3)}`)} · ${okTag(b.st[4] >= max(4), `favor ${max(4)}`)}</p>
        <div class="lynn-btns">${assignBtn(r.ids)}<button class="ghost small" id="suToBuild">🔧 Find a build</button><button class="ghost small" id="suClear">Clear</button></div></div>` : ""}`;
}
function subSectorsHtml() {
  const D = subD(), q = subUi.q.trim().toLowerCase(), un = subUnlocked(), b = curBuild();
  const list = Object.entries(D.sectors).filter(([id, s]) => (!subUi.sMap || s.m === subUi.sMap) && (!q || secName(id).toLowerCase().includes(q) || s.i.some((l) => D.items[l[1]][0].toLowerCase().includes(q))));
  return `<div class="toolbar"><input id="suQ" placeholder="Item or sector…" value="${esc(subUi.q)}"><select id="suSMap" aria-label="Map">${mapOpts(subUi.sMap, true)}</select>${subPick()}</div>
    <p class="muted small">${list.length} sector(s)</p>
    ${list.slice(0, 160).map(([id, s]) => { const hit = q ? s.i.filter((l) => D.items[l[1]][0].toLowerCase().includes(q)) : [];
      return `<details class="su-sec" data-su-det="${id}"><summary>${un[id] ? "✅ " : ""}<b>${esc(secName(id))}</b> <span class="muted small">${subUi.sMap ? "" : esc(D.maps[s.m]) + " · "}rang ${s.r} · ${num(s.x)} EXP${s.u ? ` · after ${D.sectors[s.u].l}` : ""}</span>${hit.length ? `<br><span class="small">${hit.map((l) => `${esc(D.items[l[1]][0])}: ${pc(lootRate(s, l, b.st[0]))}`).join(" · ")}</span>` : ""}</summary><div></div></details>`; }).join("")}`;
}
function subBuildsHtml() {
  const D = subD(), b = curBuild(), plan = subUi.bRoute ? subUi.plan : [], max = (k) => Math.max(...plan.map((id) => D.sectors[id].b[k])), r = plan.length ? bestOrder(plan, b.st[2]) : null;
  const min = [...subUi.bMin]; if (r) { if (subUi.bT3) min[0] = Math.max(min[0], max(1)); if (subUi.bOpt) min[1] = Math.max(min[1], max(3)); if (subUi.bFav) min[4] = Math.max(min[4], max(4)); min[3] = Math.max(min[3], r.dist); }
  const rank = b.rank, R = D.ranks[rank - 1], by = [0, 1, 2, 3].map((k) => D.parts.filter((p) => p[1] === k && p[3] <= rank)), out = [];
  for (const h of by[0]) for (const s of by[1]) for (const w of by[2]) for (const g of by[3]) {
    const cost = h[4] + s[4] + w[4] + g[4]; if (cost > R[0]) continue;
    const st = [0, 1, 2, 3, 4].map((i) => R[2 + i] + h[5 + i] + s[5 + i] + w[5 + i] + g[5 + i]);
    if (st.every((v, i) => v >= min[i])) out.push({ ids: [h[0], s[0], w[0], g[0]], st, cost });
  }
  out.sort((x, y) => y.st[subUi.bSort] - x.st[subUi.bSort] || y.st.reduce((a, c) => a + c, 0) - x.st.reduce((a, c) => a + c, 0));
  return `<div class="toolbar">${subPick()}<label>Sort by <select id="suBSort">${SUB_STAT.map((n, i) => `<option value="${i}" ${subUi.bSort === i ? "selected" : ""}>${n}</option>`).join("")}</select></label></div>
    <div class="su-min">${SUB_STAT.map((n, i) => `<label>${n} min. <input type="number" min="0" max="999" data-su-min="${i}" value="${subUi.bMin[i] || ""}"></label>`).join("")}</div>
    ${subUi.plan.length ? `<p class="small"><label><input type="checkbox" data-su-b="bRoute" ${subUi.bRoute ? "checked" : ""}> For the voyage <b>${routeTxt(bestOrder(subUi.plan, 100).ids)}</b> (${esc(D.maps[D.sectors[subUi.plan[0]].m])})</label>${subUi.bRoute ? `: ${[["bT3", `tier 3 loot (${max(1)})`], ["bOpt", `optimal retrieval (${max(3)})`], ["bFav", `second loot (${max(4)})`]].map(([k, l]) => `<label><input type="checkbox" data-su-b="${k}" ${subUi[k] ? "checked" : ""}> ${l}</label>`).join(" ")}` : ""}</p>` : `<p class="muted small">Prepare a voyage on the map to look for builds that suit it.</p>`}
    <p class="muted small">${num(out.length)} build(s) possible at rank ${rank}${out.length > 50 ? ", first 50 shown" : ""}. S Shark, U Unkiu, W Whale, C Coelacanth, Y Syldra; + = version II. Order: hull, stern, bow, bridge.</p>
    <div class="tbl-wrap"><table class="hs-table"><thead><tr><th>Build</th>${SUB_STAT.map((n) => `<th>${n}</th>`).join("")}<th>Capacity</th>${r ? "<th>Length</th>" : ""}<th></th></tr></thead><tbody>
      ${out.slice(0, 50).map((o) => `<tr><td><b>${subCode(o.ids)}</b></td>${o.st.map((v) => `<td>${v}</td>`).join("")}<td>${o.cost} / ${R[0]}</td>${r ? `<td>${hms(routeInfo(r.ids, o.st[2]).time)}</td>` : ""}<td><button class="linkish" data-su-use="${o.ids.join()}">Use</button></td></tr>`).join("")}</tbody></table></div>`;
}
/* ---------- Guide débutant, écrit pour l'appli (faits recoupés : données du jeu, Console Games Wiki, site de girin) ---------- */
const subMats = { key: "", p: null, err: null, busy: false };
async function loadSubMats() {
  Object.assign(subMats, { busy: true, err: null }); renderTab();
  try {
    const w = await mktWorlds(), out = {};
    for (const r of (await getJson(`${UNI}/aggregated/${encodeURIComponent(w.home)}/${subD().mats.map((m) => m[0]).join(",")}`)).results) {
      const best = (k) => Math.min(...["nq", "hq"].map((q) => r[q]?.minListing?.[k]?.price || Infinity)); out[r.itemId] = [best("world"), best("dc")];
    }
    Object.assign(subMats, { p: out, key: w.home, dc: w.dc });
  } catch (e) { subMats.err = e.message; }
  subMats.busy = false; if (state.tab === "activities" && state.activity === "subs") renderTab();
}
function subGuideHtml() {
  const D = subD(), go = (t, l) => `<button class="linkish" data-su-tab="${t}">${l}</button>`, sec = (id) => `<button class="linkish" data-su-sec="${id}">${esc(secName(id))}</button>`;
  const P = subMats.p && subMats.key === charHome().world ? subMats.p : null, sum = (k) => D.mats.reduce((n, m) => n + (isFinite(P[m[0]]?.[k]) ? P[m[0]][k] * m[3] : 0), 0), miss = (k) => D.mats.filter((m) => !isFinite(P[m[0]]?.[k] ?? Infinity)).length;
  const path = (id) => unlockChain(id).map((x) => D.sectors[x].l).join(" → ");
  return `<div class="panel su-guide">
    <h3>What is it?</h3>
    <p>A submersible goes exploring on its own for several hours, then comes back with items and experience. You have nothing to do meanwhile, not even stay logged in. It belongs to the <b>free company</b>, not to a single player.</p>
    <h3>1. What you need first</h3>
    <ul><li>A free company with <b>a house</b>. The size doesn't matter. To buy one, the company must be at least rank 6 and have 4 members.</li>
      <li><b>The company workshop</b>: 800,000 gil, at the private chambers door in the house.</li>
      <li><b>The permissions</b>: if a button is greyed out, ask the company's leader to allow you.</li>
      <li><b>Company credits</b>, earned by members as they play: at least 10,100 to begin.</li></ul>
    <h3>2. Crafting the 4 parts</h3>
    <p>You need a hull, a stern, a bow and a bridge. At first, take everything in <b>Shark class</b>, the only one usable at rank 1.</p>
    <ol><li>At the workshop's schematic board, hand in 6 pieces of Mahogany Lumber to get the “submersible prototype I”.</li>
      <li>Choose a part, then bring the materials to the fabrication station. Several members can take part.</li>
      <li>Do the same for the other three: the workshop only does one project at a time.</li></ol>
    <details class="mkt-more" ${subMats.open ? "open" : ""}><summary>All the materials for the first submersible (schematic included)</summary>
      <p><button class="ghost small" id="suMats">${subMats.busy ? "Reading prices…" : `💰 See what it costs on ${esc(charHome().world)}`}</button>${subMats.err ? ` <span class="error">Prices unavailable: ${esc(subMats.err)}</span>` : ""}</p>
      ${P ? `<p>About <b>${gil(sum(0))}</b> on ${esc(subMats.key)}${miss(0) ? ` (${miss(0)} item(s) with no listing)` : ""}, or <b>${gil(sum(1))}</b> looking for the cheapest on ${esc(subMats.dc)}${miss(1) ? ` (${miss(1)} with no listing)` : ""}. <span class="muted">Calculated from the cheapest listing: there isn't always enough at that price.</span></p>` : ""}
      <div class="tbl-wrap"><table class="hs-table"><thead><tr><th>Material</th><th>Quantity</th>${P ? `<th>Price per unit</th>` : ""}</tr></thead><tbody>${D.mats.map((m) => `<tr><td><span class="su-it"><img src="${ICON6(m[2])}" alt="" loading="lazy">${esc(m[1])}</span></td><td>${m[3]}</td>${P ? `<td>${isFinite(P[m[0]]?.[0]) ? gil(P[m[0]][0]) : "—"}</td>` : ""}</tr>`).join("")}</tbody></table></div></details>
    <h3>3. Registering and sending it</h3>
    <ol><li>Buy with company credits, from the residential district's caretaker: 1 <b>Dive Credit</b> (10,000) and some <b>Barrels of Ceruleum</b> (100 each). Barrels are the fuel.</li>
      <li>At the workshop's voyage control panel, register the submersible and install the 4 parts.</li>
      <li>Choose sector ${sec(2)} and send it. It needs 1 barrel and about ${hms(routeInfo([2], subStats(1, [3, 4, 1, 2]).st[2]).time)}.</li>
      <li>Note the departure in ${go("mine", "🚢 My submersibles")}: the app notifies you on return if it is open.</li></ol>
    <h3>4. Getting the 3 other submersibles</h3>
    <p>Exploring a sector can reveal another, but <b>it isn't guaranteed</b>: if it doesn't appear, send the submersible to the same place again. Each new submersible also needs its 4 parts and starts again at rank 1.</p>
    <div class="tbl-wrap"><table class="hs-table"><thead><tr><th>Submarine</th><th>Sector to explore</th><th>Rank</th><th>Path</th><th>Dive Credits</th></tr></thead><tbody>${[[2, 10, 3], [3, 15, 5], [4, 20, 7]].map(([n, id, c]) => `<tr><td>${n}<sup>e</sup></td><td>${sec(id)}</td><td>${D.sectors[id].r}</td><td>${path(id)}</td><td>${c} (${num(c * 10000)} credits)</td></tr>`).join("")}</tbody></table></div>
    <h3>5. Making it progress</h3>
    <ul><li>Look at ${go("routes", "🧭 Best routes")} with the “EXP” goal, and choose a duration that suits your play times. A submersible waiting in port earns nothing.</li>
      <li>New parts become usable with rank: ${[2, 1, 4, 5].map((c) => `${SUB_CLASS[c][0]} at rank ${D.parts.find((p) => p[2] === c)[3]}`).join(", ")}, then the II versions at rank ${D.parts.find((p) => p[2] === 8)[3]}. Compare them in ${go("builds", "🔧 Builds")}.</li>
      <li>Tick your sectors on the ${go("map", "🗺️ Map")} so the app only suggests those.</li></ul>
    <h3>6. What the stats are for</h3>
    <ul><li><b>Range</b>: how far it goes, and how many sectors it does in one voyage (5 at most).</li><li><b>Speed</b>: shorter voyages.</li><li><b>Surveillance</b>: better items.</li><li><b>Retrieval</b>: more items at once.</li><li><b>Favor</b>: a chance to search the sector a second time.</li></ul>
    <h3>7. Good to know</h3>
    <ul><li><b>Repairs</b>: parts wear out with each voyage. Wait until they are at 0%, then use Magitek Repair Materials.</li>
      <li><b>Earning gil</b>: the “Salvaged” jewellery sells for a lot to any merchant, up to ${num(Math.max(...Object.values(D.items).map((x) => x[3])))} gil each. Try the “Gil” goal in ${go("routes", "🧭 Best routes")}.</li>
      <li><b>4 vessels out at most</b>, submersibles and airships together.</li></ul>
    <p class="muted small">Guide written for this app. Facts cross-checked with game data, <a href="https://ffxiv.consolegameswiki.com/wiki/Subaquatic_Voyages" target="_blank" rel="noopener">Console Games Wiki ↗</a> and <a href="${SUBS}/en/guide/beginner/" target="_blank" rel="noopener">girin's beginner guide ↗</a>. Prices can change with patches.</p></div>`;
}
function bindSubsApp($tab) {
  if (!toolData.subs?.d) return;
  const D = subD(), all = (s, ev, f) => $tab.querySelectorAll(s).forEach((e) => e.addEventListener(ev, () => f(e))), one = (id, ev, f) => document.getElementById(id)?.addEventListener(ev, (e) => { f(e.target); renderTab(); });
  const tab = (k) => { localStorage.setItem("subsTab", k); renderTab(); };
  bindMute($tab);
  all("[data-su-tab]", "click", (e) => tab(e.dataset.suTab));
  one("suCur", "change", (e) => persoSave("subs", { ...perso("subs"), cur: +e.value }));
  // Flotte
  all("[data-sub-name]", "change", (e) => saveSub(+e.dataset.subName, { n: e.value.trim() || `Submarine ${+e.dataset.subName + 1}` }));
  all("[data-su-rank]", "change", (e) => { saveSub(+e.dataset.suRank, { rank: Math.min(D.ranks.length, Math.max(1, Math.floor(+e.value) || 1)) }); renderTab(); });
  all("[data-su-exp]", "change", (e) => { saveSub(+e.dataset.suExp, { exp: Math.max(0, Math.floor(+e.value) || 0) }); });
  all("[data-su-part]", "change", (e) => { const [i, k] = e.dataset.suPart.split(":").map(Number), p = [...getSubs()[i].parts]; p[k] = +e.value; saveSub(i, { parts: p }); renderTab(); });
  all("[data-sub-clear]", "click", (e) => { saveSub(+e.dataset.subClear, { back: 0 }); renderTab(); });
  all("[data-su-noroute]", "click", (e) => { saveSub(+e.dataset.suNoroute, { route: [] }); renderTab(); });
  all("[data-su-go]", "click", (e) => { const i = +e.dataset.suGo, s = getSubs()[i]; saveSub(i, { back: Date.now() + routeInfo(s.route, subStats(s.rank, s.parts).st[2]).time * 1000 }); renderTab(); });
  all("[data-sub-go]", "click", (e) => { const i = +e.dataset.subGo, v = (k) => Math.max(0, +$tab.querySelector(`[data-sub-${k}="${i}"]`).value || 0), ms = ((v("d") * 24 + v("h")) * 60 + v("m")) * 60e3; if (ms) { saveSub(i, { back: Date.now() + ms }); renderTab(); } else $tab.querySelector(`[data-sub-h="${i}"]`).focus(); });
  all("[data-su-assign]", "click", (e) => { saveSub(subCur(), { route: e.dataset.suAssign.split(",").map(Number) }); tab("mine"); });
  // Trajets
  one("suGoal", "change", (e) => { subUi.goal = e.value; }); one("suLimit", "change", (e) => { subUi.limit = +e.value; }); one("suRMap", "change", (e) => { subUi.rMap = +e.value; });
  one("suSort", "change", (e) => { subUi.sort = e.value; }); one("suOnly", "change", (e) => { subUi.only = e.checked; });
  one("suItem", "change", (e) => { subUi.itemQ = e.value; const q = e.value.trim().toLowerCase(), it = Object.entries(D.items); subUi.item = +((it.find(([, x]) => x[0].toLowerCase() === q) || (q && it.find(([, x]) => x[0].toLowerCase().includes(q))) || [0])[0]); });
  // Carte
  one("suMap", "change", (e) => { subUi.map = +e.value; subUi.sel = 0; subUi.plan = []; });
  all("[data-su-mode]", "click", (e) => { subUi.mode = e.dataset.suMode; renderTab(); });
  const node = (id) => { if (subUi.mode === "unlock") subUi.sel = id; else { const p = subUi.plan; subUi.plan = p.includes(id) ? p.filter((x) => x !== id) : p.length < 5 ? [...p, id] : p; } renderTab(); document.querySelector(`[data-su-node="${id}"]`)?.focus({ preventScroll: true }); };
  $tab.querySelectorAll("[data-su-node]").forEach((g) => { g.addEventListener("click", () => node(+g.dataset.suNode)); g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); node(+g.dataset.suNode); } }); });
  all("[data-su-sec]", "click", (e) => { subUi.sel = +e.dataset.suSec; subUi.map = D.sectors[subUi.sel].m; subUi.plan = []; subUi.mode = "unlock"; tab("map"); });
  all("[data-su-un]", "change", (e) => { const u = subUnlocked(), id = +e.dataset.suUn; if (e.checked) unlockChain(id).forEach((x) => { u[x] = 1; }); else Object.keys(D.sectors).filter((x) => unlockChain(+x).includes(id)).forEach((x) => delete u[x]); persoSave("subsUnlock", u); renderTab(); });
  one("suClear", "click", () => { subUi.plan = []; });
  document.getElementById("suToBuild")?.addEventListener("click", () => { subUi.bRoute = true; tab("builds"); });
  // Secteurs : le tableau de butin n'est construit qu'à l'ouverture
  liveInput("suQ", (v) => { subUi.q = v; }); one("suSMap", "change", (e) => { subUi.sMap = +e.value; });
  const mkt = (root) => root.querySelectorAll("[data-su-mkt]").forEach((x) => x.addEventListener("click", () => { const it = D.items[x.dataset.suMkt]; openMarket(x.dataset.suMkt, it[0], it[1]); }));
  mkt($tab);
  all("[data-su-det]", "toggle", (e) => { const box = e.lastElementChild; if (e.open && !box.innerHTML) { const s = D.sectors[e.dataset.suDet], st = curBuild().st; box.innerHTML = tierHtml(s, st) + lootHtml(s, st); mkt(box); } });
  document.getElementById("suMats")?.addEventListener("click", async () => { if (!subMats.busy) { subMats.open = true; await loadSubMats(); } });
  // Montages
  one("suBSort", "change", (e) => { subUi.bSort = +e.value; });
  all("[data-su-min]", "change", (e) => { subUi.bMin[+e.dataset.suMin] = Math.max(0, +e.value || 0); renderTab(); });
  all("[data-su-b]", "change", (e) => { subUi[e.dataset.suB] = e.checked; renderTab(); });
  all("[data-su-use]", "click", (e) => { saveSub(subCur(), { parts: e.dataset.suUse.split(",").map(Number) }); tab("mine"); });
}
