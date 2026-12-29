/* ---------- Leveling : meilleur équipement par niveau et calcul des mandats ----------
   Données du jeu dans public/data/level.json (origine des objets relevée par FFXIV Teamcraft, licence MIT). */
const LV_VIEWS = [["gear", "Gear"], ["leves", "Levequests"], ["gc", "Grand Company"]];
const LV_SLOTS = [["Weapon", [1, 13]], ["Off hand", [2]], ["Head", [3]], ["Body", [4]], ["Hands", [5]], ["Legs", [7]], ["Feet", [8]], ["Earrings", [9]], ["Necklace", [10]], ["Bracelet", [11]], ["Ring 1", [12]], ["Ring 2", [12]]];
const LV_SRC = [["g", "NPC (gil)"], ["c", "Crafted or market"], ["p", "Tomestones of poetics"], ["t", "Other exchanges"], ["d", "Dungeons"]];
const LV_STAT = { 1: "Strength", 2: "Dexterity", 4: "Intelligence", 5: "Mind", 10: "PR", 11: "PS", 70: "Craftsmanship", 71: "Control", 72: "Gathering", 73: "Perception" };
const LV_WORK = { c: [70, 71, 11], g: [72, 73, 10] }; // stats additionnées pour l'artisanat et la récolte
const lvUi = { job: null, level: null, exp: 0, goal: null, char: null, maps: null };
const lvIc = (i) => String(i).padStart(6, "0");
const lvView = () => { const v = localStorage.getItem("levelView"); return LV_VIEWS.some(([k]) => k === v) ? v : "gear"; };
const lvFits = (view, job) => view === "leves" ? lvLeveJob(job) : view === "gc" ? !!lvKind(job) : true;
const lvD = () => toolData.level?.d;
const lvSrcOn = () => ({ g: 1, c: 1, p: 1, t: 0, d: 0, ...perso("levelSrc") });
const lvOpt = () => ({ hq: 1, all: 1, big: 0, x2: 0, ...perso("levelOpt") });
const lvKind = (job) => job >= 16 && job <= 18 ? "g" : job >= 8 && job <= 15 ? "c" : "";
const lvLeveJob = (job) => (job >= 8 && job <= 15) || job === 18;

// Le job choisi, avec le niveau et l'exp du personnage quand on les connaît
function lvMine(j) {
  const names = [j[1], ...j.slice(3)].filter(Boolean).map(crNorm);
  return (state.char?.roles || []).flatMap((r) => r.jobs).find((x) => names.includes(crNorm(x.name)));
}
function lvPick(id, view) {
  const j = lvD().jobs.find((x) => x[0] === +id) || lvD().jobs[0], m = lvMine(j), cap = j[0] === 36 ? 80 : LEVEL_CAP;
  lvUi.job = j[0]; lvUi.level = Math.max(1, Math.min(cap - 1, m?.level || 1));
  const e = m && m.level === lvUi.level ? parseExp(m.exp) : null; lvUi.exp = e ? e[0] : 0;
  lvUi.goal = Math.min(LEVEL_CAP, (Math.floor(lvUi.level / 10) + 1) * 10); if (view) localStorage.setItem("levelView", view);
}
function lvInit(view) {
  if (lvUi.char !== state.charId) { lvUi.char = state.charId; lvUi.job = null; }
  if (lvUi.job && lvFits(view, lvUi.job)) return;
  const ok = lvD().jobs.filter((j) => lvFits(view, j[0])), m = ok.map((j) => [j[0], lvMine(j)?.level || 0]).filter(([, l]) => l && l < LEVEL_CAP).sort((a, b) => b[1] - a[1]);
  lvPick((m[0] || [ok[0][0]])[0]);
}
function openLevel(name, view) {
  const g = loadToolData("level"), go = () => {
    const j = lvD()?.jobs.find((x) => [x[1], ...x.slice(3)].filter(Boolean).map(crNorm).includes(crNorm(name)));
    if (j) { lvUi.char = state.charId; lvPick(j[0], view); } state.tab = "activities"; state.activity = "level"; render(); scrollTo(0, 0);
  };
  if (g.d) return go();
  let n = 0; const t = setInterval(() => { if (lvD() || ++n > 80) { clearInterval(t); go(); } }, 100);
}

/* ----- Équipement ----- */
const lvSum = (o, k) => k.reduce((a, s) => a + (o.st[s] || 0), 0);
let lvPool = { key: "" };
function lvItems(job, src) {
  const D = lvD(), key = job + LV_SRC.map(([k]) => (src[k] ? k : "")).join(""); if (lvPool.key === key) return lvPool.l;
  const at = D.jobs.findIndex((j) => j[0] === job), ok = new Set(Object.keys(D.cats).filter((c) => D.cats[c].includes(at)).map(Number)), main = D.jobs[at][2], kind = lvKind(job), l = [];
  for (const a of D.items) {
    if (!ok.has(a[6])) continue; const from = LV_SRC.map(([k]) => k).filter((k) => a[10][k] && src[k]); if (!from.length) continue;
    const o = { id: a[0], n: a[1], ic: a[2], s: a[3], l: a[4], v: a[5], u: a[7], d: a[8], st: a[9], r: a[10], gc: a[11], from };
    const p = kind ? lvSum(o, LV_WORK[kind]) : o.st[main] || 0;
    o.sc = kind ? p * 1e4 + o.v : [1, 13].includes(o.s) ? o.d * 1e7 + p * 1e4 + o.v : p * 1e4 + o.v; o.p = p; l.push(o);
  }
  l.sort((a, b) => b.sc - a.sc || !!a.gc - !!b.gc || LV_SRC.findIndex(([k]) => k === a.from[0]) - LV_SRC.findIndex(([k]) => k === b.from[0]) || a.l - b.l);
  lvPool = { key, l }; return l;
}
function lvSet(job, level, src) {
  const l = lvItems(job, src).filter((o) => o.l <= level), out = [];
  LV_SLOTS.forEach(([, s], k) => {
    const good = l.filter((o) => s.includes(o.s));
    out.push(good.find((o) => k !== 11 || !out[10] || !out[10].u || o.id !== out[10].id) || null);
  });
  return out;
}
const lvPlace = (p) => p ? ` · ${esc(lvD().pl[p[0]] || "")} (${p[1]} ; ${p[2]})` : "";
function lvFrom(o) {
  const D = lvD(), r = o.r, jobN = (id) => D.jobs.find((j) => j[0] === id)?.[1] || "";
  return o.from.map((k) => k === "g" ? `🪙 ${num(r.g[0])} gil${lvPlace(r.g[1])}` : k === "c" ? `🔨 ${r.c[0].map(jobN).join(", ")} lv. ${r.c[1]}`
    : k === "p" ? `💠 ${num(r.p[0])} tomestones of poetics${lvPlace(r.p[1])}` : k === "t" ? `🔁 ${r.t[0].map(([c, n]) => `${num(n)} × ${esc(D.cur[c] || "?")}`).join(" + ")}${lvPlace(r.t[1])}`
      : `🏰 ${r.d.map((i) => esc(D.dg[i])).join(", ")}`).join("<br>");
}
function lvStats(o, job) {
  const kind = lvKind(job), k = kind ? LV_WORK[kind] : [lvD().jobs.find((j) => j[0] === job)[2]];
  return [!kind && o.d ? `Damage ${o.d}` : "", ...k.map((s) => (o.st[s] ? `${LV_STAT[s]} +${o.st[s]}` : ""))].filter(Boolean).join(" · ");
}
function lvJobSel(view = "gear") {
  return lostSel("lvJob", "Job", lvD().jobs.filter((j) => lvFits(view, j[0])).map((j) => { const m = lvMine(j); return [j[0], `${esc(j[1])}${m?.level ? ` (lv. ${m.level})` : ""}`]; }), lvUi.job);
}
const lvNum = (id, label, v, a, b) => `<label class="small lv-num">${label} <input type="number" id="${id}" min="${a}" max="${b}" value="${v}"></label>`;
function lvGearHtml() {
  const src = lvSrcOn(), job = lvUi.job, cap = job === 36 ? 80 : LEVEL_CAP, lvl = lvUi.level, set = lvSet(job, lvl, src), have = perso("levelHave");
  const next = LV_SLOTS.map(() => null); // à quel niveau chaque pièce sera dépassée
  for (let k = lvl + 1; k < cap && next.some((x) => x == null); k++) lvSet(job, k, src).forEach((o, i) => { if (next[i] == null && o && o.sc > (set[i]?.sc ?? -1)) next[i] = k; });
  const soon = {}; next.forEach((k, i) => { if (k && k <= lvl + 5) (soon[k] ||= []).push(LV_SLOTS[i][0]); });
  const todo = set.filter((o) => o && !have[o.id]), gil = todo.filter((o) => o.from[0] === "g").reduce((a, o) => a + o.r.g[0], 0), poe = todo.filter((o) => o.from[0] === "p").reduce((a, o) => a + o.r.p[0], 0);
  const cards = LV_SLOTS.map(([n], i) => {
    const o = set[i]; if (!o) return i === 1 || i === 11 ? "" : `<div class="hs-plot"><div class="muted small">${n}</div><div class="muted">Nothing at this level with these choices</div></div>`;
    return `<div class="hs-plot ${have[o.id] ? "lv-have" : ""}"><div class="muted small">${n}${next[i] ? ` · better at lv. ${next[i]}` : ""}</div>
      <div class="gather-item"><img src="${ICON6(lvIc(o.ic))}" alt="" loading="lazy"><b>${esc(o.n)}</b><label class="fish-got"><input type="checkbox" data-lv-have="${o.id}" ${have[o.id] ? "checked" : ""}> I have it</label></div>
      <div class="small">Lv. ${o.l} · item level ${o.v}${o.gc ? " · Grand Company" : ""}</div><div class="muted small">${lvStats(o, job)}</div><div class="small">${lvFrom(o)}</div>
      ${o.from.includes("c") ? `<button class="linkish small" data-lv-mkt="${o.id}">See the market price</button>` : ""}</div>`;
  }).join("");
  return `<div class="toolbar">${lvJobSel()}${lvNum("lvLevel", "Level", lvl, 1, cap - 1)}<button class="ghost small" data-lv-step="-1" aria-label="Previous level">−</button><button class="ghost small" data-lv-step="1" aria-label="Next level">+</button></div>
    <div class="cr-chk">${LV_SRC.map(([k, l]) => `<label class="small"><input type="checkbox" data-lv-src="${k}" ${src[k] ? "checked" : ""}> ${l}</label>`).join("")}</div>
    ${todo.length ? `<p class="small">You are missing ${todo.length} piece${todo.length > 1 ? "s" : ""}${gil || poe ? `, including ${[gil ? `<b>${num(gil)} gil</b> at NPCs` : "", poe ? `<b>${num(poe)} tomestones of poetics</b>` : ""].filter(Boolean).join(" and ")}` : ""}.</p>` : set.some(Boolean) ? `<p class="small">You already have everything ✔</p>` : ""}
    <p class="muted small">${Object.keys(soon).length ? `Next changes: ${Object.entries(soon).map(([k, l]) => `lv. ${k} (${l.join(", ").toLowerCase()})`).join(" · ")}.` : "Nothing better in the next 5 levels: you can keep this gear."}</p>
    <div class="hs-list">${cards}</div>
    <p class="muted small">Compared in normal quality: an HQ piece is slightly better. ${lvKind(job) ? "" : "For weapons, damage comes before everything else. "}Rare raid items are not suggested.</p>`;
}

/* ----- Mandats ----- */
const lvLeveExp = (l, level, o) => (l[2] < LEVEL_CAP - 10 && level >= LEVEL_CAP - 10 ? 1000 : l[5] * (o.hq && l[1] !== 18 ? 2 : 1) * (o.x2 ? 2 : 1)) * (o.all ? l[7] + 1 : 1);
function lvPlan(job, level, exp, goal, o, skip) {
  const D = lvD(), pool = D.leves.map((l, i) => [l, i]).filter(([l, i]) => l[1] === job && (o.big || l[8] === 1) && !skip[i]), rows = []; let n = 0, stuck = false;
  while (level < goal && n < 3000) {
    let best = null, bv = 0; for (const p of pool) { if (p[0][2] > level) continue; const v = lvLeveExp(p[0], level, o) / p[0][8]; if (v > bv || (v === bv && best && p[0][4] < best[0][4])) { bv = v; best = p; } }
    if (!best) { stuck = true; break; }
    const [l, i] = best; let row = rows[rows.length - 1]; if (!row || row.i !== i) rows.push(row = { l, i, from: level, n: 0, exp: 0 });
    const e = lvLeveExp(l, level, o); row.n++; row.exp += e; exp += e; n++;
    while (level < goal && exp >= D.exp[level]) { exp -= D.exp[level]; level++; } row.to = level;
  }
  return { rows, level, exp, stuck: stuck || level < goal };
}
function lvLevesHtml() {
  const D = lvD(), o = lvOpt(), skip = perso("levelSkip"), job = lvUi.job, fish = job === 18, p = lvPlan(job, lvUi.level, lvUi.exp, lvUi.goal, o, skip);
  const each = (l) => (o.all ? l[7] + 1 : 1), cost = p.rows.reduce((a, r) => a + r.n * r.l[8], 0), gil = p.rows.reduce((a, r) => a + r.n * r.l[6] * each(r.l) * (o.hq && !fish ? 2 : 1) * (o.x2 ? 2 : 1), 0), need = {};
  for (const r of p.rows) need[r.l[3]] = (need[r.l[3]] || 0) + r.n * r.l[4] * each(r.l);
  const ck = (k, l) => `<label class="small"><input type="checkbox" data-lv-opt="${k}" ${o[k] ? "checked" : ""}> ${l}</label>`, off = Object.keys(skip).filter((i) => D.leves[i]?.[1] === job).length;
  return `<div class="toolbar">${lvJobSel("leves")}${lvNum("lvLevel", "Level", lvUi.level, 1, LEVEL_CAP - 1)}${lvNum("lvExp", "EXP", lvUi.exp, 0, D.exp[lvUi.level] - 1)}${lvNum("lvGoal", "Up to level", lvUi.goal, lvUi.level + 1, LEVEL_CAP)}</div>
    <div class="cr-chk">${fish ? "" : ck("hq", "I deliver HQ (doubled rewards)")}${ck("all", "I repeat all possible deliveries")}${ck("big", "Large-scale leves (10 allowances)")}${ck("x2", "Doubled exp bonus")}</div>
    ${p.rows.length ? `<div class="cr-head"><b>${num(cost)} leve allowance${cost > 1 ? "s" : ""}</b> <span class="muted small">that is ${num(Math.ceil(cost / 6))} day${cost > 6 ? "s" : ""} of allowances (3 every 12 h, 100 at most) · about ${num(gil)} gil earned</span></div>
    <div class="hs-list">${p.rows.map((r) => { const [n, , lv, it, am, , , , c, a, b, from] = r.l; return `<div class="hs-plot"><div class="tool-top"><b>Lv. ${r.from} → ${r.to}</b><span class="tag ok">${r.n} times</span></div>
      <div class="gather-item"><img src="${ICON6(lvIc(D.li[it][1]))}" alt="" loading="lazy"><b>${num(r.n * am * each(r.l))} × ${esc(D.li[it][0])}</b></div>
      <div class="small">Leve “${esc(n)}” (lv. ${lv}${c > 1 ? ", large-scale leve" : ""})</div>
      <div class="muted small">${am} item${am > 1 ? "s" : ""} per delivery${each(r.l) > 1 ? `, ${each(r.l)} deliveries per leve` : ""}<br>Pick up: ${esc(from)}${D.pl[b] && D.pl[b] !== from ? ` (${esc(D.pl[b])})` : ""}${fish && a !== b ? ` · fishing hole: ${esc(D.pl[a] || "?")}` : ""}<br>${num(Math.round(r.exp / r.n))} exp per leve</div>
      <div class="cr-btns"><button class="linkish small" data-lv-lmkt="${it}">See the market price</button><button class="linkish small" data-lv-skip="${r.i}">Not that one</button></div></div>`; }).join("")}</div>` : ""}
    ${p.stuck ? `<p class="error">No leve goes further than level ${p.level} with these choices.</p>` : ""}
    ${off ? `<button class="ghost small" id="lvUnskip">Put back the ${off} leve${off > 1 ? "s" : ""} set aside${off > 1 ? "s" : ""}</button>` : ""}
    ${Object.keys(need).length > 1 ? `<details class="panel"><summary><b>All the items to prepare</b></summary><div class="il-mats">${Object.entries(need).map(([i, n]) => `<div class="gather-item"><img src="${ICON6(lvIc(D.li[i][1]))}" alt="" loading="lazy"><span>${esc(D.li[i][0])}</span><b class="il-n">${num(n)}</b></div>`).join("")}</div></details>` : ""}
    <p class="muted small">At each level, the app picks the leve that gives the most exp per allowance. From level ${LEVEL_CAP - 10}, lower leves give almost nothing any more. Miner, botanist and combat leves are not included: the game doesn't show their exp.</p>`;
}
/* ----- Approvisionnement de Grande Compagnie ----- */
function lvGcHtml() {
  const g = loadToolData("compagnie"); if (!g.d) return dataWait(g);
  const D = g.d, job = lvUi.job, m = lvMine(lvD().jobs.find((j) => j[0] === job)), top = Math.max(1, Math.min(LEVEL_CAP, lvUi.gc?.job === job ? lvUi.gc.lv : m?.level || 1)), craft = lvKind(job) === "c", rows = [];
  for (let l = top; l >= Math.max(1, top - (top === LEVEL_CAP ? 4 : 5)); l--) for (const [i, n, xp, s] of D.lv[l]?.[job] || []) rows.push({ i, n, xp, s, l });
  return `<div class="toolbar">${lvJobSel("gc")}${lvNum("lvGc", "Level", top, 1, LEVEL_CAP)}</div>
    <p class="muted small">Every day, your Grand Company asks for one item per class. The day's item is part of this list: so you can prepare them ahead. New request at ${hhmm(nextReset("gc"))}.</p>
    <div class="tbl-wrap"><table class="hs-table dv-table"><thead><tr><th>Item</th><th>Quantity</th><th>EXP</th><th>Seals</th></tr></thead><tbody>${rows.map((r) => `<tr><td><div class="gather-item"><img src="${ICON6(D.it[r.i][1])}" alt="" loading="lazy"><span><button class="linkish dv-name" data-lv-gmkt="${r.i}" title="See the market">${esc(D.it[r.i][0])}</button><span class="muted small dv-sub">level ${r.l}</span></span></div></td><td>${r.n}</td><td>${num(r.xp)}${craft ? `<div class="muted small">HQ: ${num(r.xp * 2)}</div>` : ""}</td><td>${num(r.s)}${craft ? `<div class="muted small">HQ: ${num(r.s * 2)}</div>` : ""}</td></tr>`).join("")}</tbody></table></div>`;
}
function levelHtml() {
  const v = lvView(), seg = `<div class="picker-row"><div class="seg">${LV_VIEWS.map(([k, l]) => `<button class="${v === k ? "active" : ""}" data-lv-view="${k}">${l}</button>`).join("")}</div></div>`;
  const g = loadToolData("level"); if (!g.d) return seg + dataWait(g);
  lvInit(v);
  return `${seg}<div class="ga-page">${v === "leves" ? lvLevesHtml() : v === "gc" ? lvGcHtml() : lvGearHtml()}<p class="muted small">Game data, cross-checked with <a href="https://ffxivteamcraft.com/${v === "leves" ? "levequests" : v === "gc" ? "gc-supply" : "leveling-equipment"}" target="_blank" rel="noopener">FFXIV Teamcraft ↗</a> (MIT licence).</p></div>`;
}
function bindLevel($tab) {
  $tab.querySelectorAll("[data-lv-view]").forEach((b) => b.addEventListener("click", () => { localStorage.setItem("levelView", b.dataset.lvView); renderTab(); }));
  const $p = $tab.querySelector(".ga-page"); if (!$p) return;
  const cap = () => (lvUi.job === 36 ? 80 : LEVEL_CAP) - 1, level = (v) => { lvUi.level = Math.max(1, Math.min(cap(), Math.floor(v) || 1)); lvUi.exp = 0; lvUi.goal = Math.max(lvUi.goal, lvUi.level + 1); };
  const flip = (key, id, on) => { const o = perso(key); on ? (o[id] = 1) : delete o[id]; persoSave(key, o); };
  $p.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset, D = lvD();
    if (d.lvStep) { level(lvUi.level + +d.lvStep); renderTab(); }
    else if (d.lvMkt) { const o = D.items.find((x) => x[0] === +d.lvMkt); openMarket(o[0], o[1], lvIc(o[2])); } else if (d.lvGmkt) openMarket(d.lvGmkt, ...toolData.compagnie.d.it[d.lvGmkt]); else if (d.lvLmkt) openMarket(d.lvLmkt, D.li[d.lvLmkt][0], lvIc(D.li[d.lvLmkt][1]));
    else if (d.lvSkip) { flip("levelSkip", d.lvSkip, true); renderTab(); }
    else if (b.id === "lvUnskip") { const o = perso("levelSkip"); for (const i in o) if (D.leves[i]?.[1] === lvUi.job) delete o[i]; persoSave("levelSkip", o); renderTab(); }
  });
  $p.addEventListener("change", (e) => {
    const t = e.target, d = t.dataset;
    if (t.id === "lvJob") lvPick(t.value); else if (t.id === "lvGc") lvUi.gc = { job: lvUi.job, lv: Math.floor(+t.value) || 1 }; else if (t.id === "lvLevel") level(+t.value);
    else if (t.id === "lvExp") lvUi.exp = Math.max(0, Math.min(lvD().exp[lvUi.level] - 1, Math.floor(+t.value) || 0));
    else if (t.id === "lvGoal") lvUi.goal = Math.max(lvUi.level + 1, Math.min(LEVEL_CAP, Math.floor(+t.value) || 0));
    else if (d.lvSrc) persoSave("levelSrc", { ...lvSrcOn(), [d.lvSrc]: +t.checked }); else if (d.lvOpt) persoSave("levelOpt", { ...lvOpt(), [d.lvOpt]: +t.checked });
    else if (d.lvHave) flip("levelHave", d.lvHave, t.checked); else return;
    renderTab();
  });
}
// Boutons de l'onglet Jobs
document.addEventListener("click", (e) => { const b = e.target.closest("[data-lv-open]"); if (b) openLevel(b.dataset.lvName, b.dataset.lvOpen); });
