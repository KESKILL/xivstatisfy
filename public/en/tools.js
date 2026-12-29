// Outils refaits dans l'appli : marché, récolte, gros poissons, sous-marins, chocobo, Khloé, Touché-tourné, chaînes de CE.
// Chargé avant app.js : rien ici ne s'exécute avant que l'appli n'appelle ces fonctions.
// Données (public/data) : ff14-fish-tracker-app © 2019 icykoneko (MIT), FFXIV Teamcraft © 2017 Flavien Normand (MIT),
// FauxHollowsProbabilisticSolver © 2020 Thomas Butler (MIT, d'après le tableur de u/Ylandah), noms du jeu via XIVAPI.

const XIV = "https://v2.xivapi.com/api";
const ICON6 = (i) => `${XIV}/asset?path=ui/icon/${String(i).slice(0, 3)}000/${i}.tex&format=webp`;
const toolData = {};
function loadToolData(name) {
  if (toolData[name]) return toolData[name];
  toolData[name] = { loading: true };
  getJson(`/en/data/${name}.json`).then((d) => { toolData[name] = { d }; }, (e) => { toolData[name] = { err: e.message }; })
    .then(() => { if (["activities", "overview", "collections"].includes(state.tab) || curTool()) renderTab(); });
  return toolData[name];
}
const dataWait = (x) => x.err ? `<p class="error">Unreadable data: ${esc(x.err)}</p>` : `<p class="loading">Loading data…</p>`;
// Lien vers le site d'origine d'un outil refait
const siteLink = (url, name) => `<p><a class="ghost small" href="${url}" target="_blank" rel="noopener">${name} site ↗</a></p>`;
const whenTxt = (ms) => new Date(ms).toLocaleString("en-GB", { ...(new Date(ms).toDateString() === new Date().toDateString() ? {} : { weekday: "short", day: "numeric", month: "short" }), hour: "2-digit", minute: "2-digit" });
const inTxt = (ms) => ms < 60e3 ? "less than a minute" : ms > 86400e3 ? `${Math.floor(ms / 86400e3)} j ${Math.floor(ms % 86400e3 / 3600e3)} h` : dur(ms);

/* ---------- Alertes (récolte, sous-marins) : un message, un bip et une voix, tant que l'appli est ouverte ---------- */
const alerted = new Set();
function toolAlert(key, text, go = "", noWin = false) {
  if (alerted.has(key)) return;
  alerted.add(key);
  if (!noWin) winNotify(text, key, go);
  const t = document.createElement("div");
  t.className = "tool-toast"; t.setAttribute("role", "status"); t.textContent = "🔔 " + text;
  let box = document.getElementById("toolToasts");
  if (!box) { box = document.createElement("div"); box.id = "toolToasts"; document.body.appendChild(box); }
  box.appendChild(t); t.addEventListener("click", () => t.remove()); setTimeout(() => t.remove(), 20e3);
  if (localStorage.getItem("toolMute") === "1") return;
  try { const u = new SpeechSynthesisUtterance(text); u.lang = "en-GB"; speechSynthesis.speak(u); } catch {}
}
const muteBtn = () => `<button class="ghost small" data-tool-mute>${localStorage.getItem("toolMute") === "1" ? "🔇 Voice off" : "🔊 Voice on"}</button>`;
function checkAlerts() {
  if (!state.charId) return;
  const now = Date.now();
  for (const s of perso("subs").list || []) if (s.back && s.back <= now && now - s.back < 10 * 60e3) toolAlert(`sub:${s.n}:${s.back}`, `${s.n} is back`, "tool:subs");
  const favs = perso("gatherFav");
  if (Object.keys(favs).length) {
    const g = loadToolData("gather");
    if (g.d) for (const n of g.d.nodes) for (const i of n.i) if (favs[i]) {
      const w = nodeWindow(n, now);
      const lead = +localStorage.getItem("gaLead") || 0, soon = w.start - now;
      if (w.open ? now - w.start < 60e3 : soon <= lead * 60e3) toolAlert(`node:${i}:${w.start}`, `${g.d.items[i][0]}, ${n.z}${w.open ? "" : `, opens in ${Math.max(1, Math.round(soon / 60e3))} minute${soon >= 90e3 ? "s" : ""}`}`);
    }
  }
}
setInterval(checkAlerts, 15e3);
// Comptes à rebours : on redessine la page ouverte, sauf si on est en train de saisir ou de lire un détail
setInterval(() => {
  if (document.hidden || (state.tab !== "activities" && !isleShown())) return;
  const on = isleShown() ? ilView() === "animals" : (state.activity === "hunt" && huView() === "timer") || (state.activity === "clock" && ["hours", "list"].includes(gaView())) || (state.activity === "subs" && subTab() === "mine" && !document.querySelector(".su-man[open]"))
    || (state.activity === "ocean" && localStorage.getItem("fishView") === "big");
  if (on && !document.activeElement?.matches?.("#tab input, #tab select")) renderTab();
}, 30e3);

/* ---------- Marché : prix en direct (Universalis) ---------- */
const UNI = "https://universalis.app/api/v2";
const mkt = { q: "", busy: false, err: null, results: null, item: null, data: null, worlds: null, watch: null, watchAt: 0, watchKey: "", hq: "all" };
function charHome() {
  const m = (state.char?.world || "").match(/^\s*([^\s[]+)\s*(?:\[([^\]]+)\])?/) || [];
  return { world: m[1] || "", dc: m[2] || "" };
}
async function mktWorlds() {
  if (mkt.worlds) return mkt.worlds;
  const [dcs, ws] = await Promise.all([getJson(`${UNI}/data-centers`), getJson(`${UNI}/worlds`)]);
  const names = Object.fromEntries(ws.map((w) => [w.id, w.name])), home = charHome();
  const dc = dcs.find((d) => d.worlds.some((w) => names[w] === home.world));
  if (!dc) throw new Error(`World “${home.world}” unknown to Universalis.`);
  return (mkt.worlds = { dc: dc.name, names, ids: dc.worlds, home: home.world });
}
const mktDraw = () => { if (state.tab === "activities" && state.activity === "market") renderTab(); };
async function mktSearch(q) {
  mkt.q = q; const clean = q.replace(/["\\]/g, " ").trim();
  if (clean.length < 2) return;
  Object.assign(mkt, { busy: true, err: null, item: null, data: null, results: null }); mktDraw();
  try {
    const u = new URL(XIV + "/search");
    u.search = new URLSearchParams({ sheets: "Item", language: "fr", limit: "40", fields: "Name,Icon.id,LevelItem.value", query: `+Name@en~"${clean}" +ItemSearchCategory>0` });
    const j = await getJson(u.href);
    if (mkt.q !== q) return;
    mkt.results = j.results.map((r) => ({ id: r.row_id, n: r.fields.Name.replace(/\u00AD/g, ""), i: String(r.fields.Icon.id).padStart(6, "0"), l: r.fields.LevelItem?.value }));
  } catch (e) { mkt.err = "Search impossible: " + e.message; }
  mkt.busy = false; mktDraw();
}
async function mktOpen(item) {
  Object.assign(mkt, { item, data: null, err: null, busy: true }); mktDraw();
  try { const w = await mktWorlds(); const d = await getJson(`${UNI}/${encodeURIComponent(w.dc)}/${item.id}?entries=60`); if (mkt.item !== item) return; mkt.data = d; }
  catch (e) { if (mkt.item !== item) return; mkt.err = e.status === 404 ? "Universalis has no data for this item." : "Prices unavailable: " + e.message; }
  mkt.busy = false; mktDraw();
}
// Ouvre les prix d'un objet depuis une autre page
function openMarket(id, n, i) { state.tab = "activities"; state.activity = "market"; mktOpen({ id: +id, n, i }); render(); }
async function mktLoadWatch(force) {
  const ids = Object.keys(perso("mktWatch")), key = state.charId + ":" + ids.join();
  if (!ids.length || (!force && mkt.watchKey === key && Date.now() - mkt.watchAt < 300e3)) return;
  mkt.watchKey = key; mkt.watchAt = Date.now();
  try {
    const w = await mktWorlds(), out = {};
    for (let k = 0; k < ids.length; k += 100) for (const r of (await getJson(`${UNI}/aggregated/${encodeURIComponent(w.home)}/${ids.slice(k, k + 100).join(",")}`)).results) out[r.itemId] = r;
    mkt.watch = out;
  } catch (e) { mkt.watch = { err: e.message }; }
  mktDraw();
}
const gil = (n) => n == null ? "—" : `${num(Math.round(n))} g`;
function marketHtml() {
  const seg = siteLink("https://universalis.app/", "Universalis");
  mktLoadWatch();
  const watch = perso("mktWatch"), wids = Object.keys(watch), it = mkt.item;
  const form = `<form class="toolbar" id="mktForm"><input id="mktQ" placeholder="Name of an item, in English…" value="${esc(mkt.q)}" autocomplete="off"><button class="ghost">🔎 Search</button></form>`;
  let main = "";
  if (mkt.busy) main = `<p class="loading">Reading…</p>`;
  else if (mkt.err) main = `<p class="error">${esc(mkt.err)}</p>`;
  else if (it && mkt.data) main = marketItemHtml(it, mkt.data);
  else if (mkt.results) main = mkt.results.length ? `<div class="mkt-results">${mkt.results.map((r) => `<button class="mkt-hit" data-mkt="${r.id}"><img src="${ICON6(r.i)}" alt="" loading="lazy"><span>${esc(r.n)}</span><span class="muted small">ilvl ${r.l ?? "?"}</span></button>`).join("")}</div>${mkt.results.length === 40 ? `<p class="muted small">First 40 results: be more specific if you can't find it.</p>` : ""}`
    : `<p class="muted">No sellable item with this name.</p>`;
  const back = it && mkt.results ? `<p><button class="linkish" id="mktBack">← Results</button></p>` : "";
  const watchBox = wids.length ? `<div class="panel"><div class="gear-head"><h3>⭐ Followed items</h3><button class="ghost small" id="mktRefresh">↻ Refresh</button></div>
    ${mkt.watch?.err ? `<p class="error">${esc(mkt.watch.err)}</p>` : `<div class="tbl-wrap"><table class="hs-table"><thead><tr><th>Item</th><th>${esc(mkt.worlds?.home || "On your world")}</th><th>Cheapest on data center</th><th></th></tr></thead><tbody>
    ${wids.map((id) => { const r = mkt.watch?.[id];
      const best = (scope) => { const o = ["nq", "hq"].map((q) => ({ q, ...(r?.[q]?.minListing?.[scope] || {}) })).filter((x) => x.price).sort((a, b) => a.price - b.price)[0]; return o ? `${gil(o.price)}${o.q === "hq" ? " HQ" : ""}${scope === "dc" && o.worldId ? `<div class="muted small">${esc(mkt.worlds?.names[o.worldId] || "")}</div>` : ""}` : r ? "—" : "…"; };
      return `<tr><td><button class="linkish" data-mkt-watch="${id}">${esc(watch[id].n)}</button></td><td>${best("world")}</td><td>${best("dc")}</td><td><button class="remove" data-mkt-del="${id}" title="Stop following" aria-label="Stop following ${esc(watch[id].n)}">×</button></td></tr>`; }).join("")}</tbody></table></div>`}</div>` : "";
  return `${seg}${form}${back}${main}${watchBox}
    <p class="muted small">Universalis prices, sent in by players: check the update date. Item names: XIVAPI.</p>`;
}
function marketItemHtml(it, d) {
  const w = mkt.worlds, ls = (d.listings || []).filter((l) => mkt.hq === "all" || l.hq === (mkt.hq === "hq")).sort((a, b) => a.pricePerUnit - b.pricePerUnit);
  const sales = (d.recentHistory || []).filter((l) => mkt.hq === "all" || l.hq === (mkt.hq === "hq"));
  const units = sales.reduce((s, x) => s + x.quantity, 0), avg = units ? sales.reduce((s, x) => s + x.pricePerUnit * x.quantity, 0) / units : null;
  const rows = w.ids.map((id) => { const n = w.names[id], l = ls.filter((x) => x.worldName === n); return { id, n, min: l[0], q: l.reduce((s, x) => s + x.quantity, 0), at: d.worldUploadTimes?.[id] }; })
    .sort((a, b) => (a.min?.pricePerUnit ?? Infinity) - (b.min?.pricePerUnit ?? Infinity));
  const home = rows.find((r) => r.n === w.home), best = rows[0], followed = perso("mktWatch")[it.id];
  return `<div class="panel"><div class="gear-head"><div class="mkt-title">${it.i ? `<img src="${ICON6(it.i)}" alt="">` : ""}<h3>${esc(it.n)}</h3></div>
      <div class="lynn-btns"><button class="ghost small" id="mktFollow">${followed ? "★ Following" : "☆ Follow"}</button>
      <a class="ghost small" href="https://ffxivteamcraft.com/db/fr/item/${it.id}" target="_blank" rel="noopener">🔨 Teamcraft ↗</a></div></div>
    <div class="seg">${[["all", "All"], ["nq", "Normal"], ["hq", "HQ"]].map(([k, l]) => `<button class="${mkt.hq === k ? "active" : ""}" data-mkt-hq="${k}">${l}</button>`).join("")}</div>
    <div class="kpis"><div class="kpi"><b>${gil(home?.min?.pricePerUnit)}</b><span>on ${esc(w.home)}</span></div>
      <div class="kpi"><b>${gil(best?.min?.pricePerUnit)}</b><span>${best?.min ? `cheapest · ${esc(best.n)}` : "no listing"}</span></div>
      <div class="kpi"><b>${gil(avg)}</b><span>average of the latest sales</span></div></div>
    <div class="tbl-wrap"><table class="hs-table"><thead><tr><th>World (${esc(w.dc)})</th><th>Unit price</th><th>For sale</th><th>Updated</th></tr></thead><tbody>
      ${rows.map((r) => `<tr class="${r.n === w.home ? "mkt-home" : ""}"><td><b>${esc(r.n)}</b>${r.n === w.home ? " 🏠" : ""}</td><td>${r.min ? `${gil(r.min.pricePerUnit)}${r.min.hq ? " HQ" : ""}` : "—"}</td><td>${num(r.q)}</td><td class="muted small">${r.at ? `${inTxt(Date.now() - r.at)} ago` : "never"}</td></tr>`).join("")}</tbody></table></div>
    <details class="mkt-more"><summary>The 15 cheapest listings</summary><div class="tbl-wrap"><table class="hs-table"><thead><tr><th>World</th><th>Price</th><th>Qty</th><th>Total</th></tr></thead><tbody>
      ${ls.slice(0, 15).map((l) => `<tr><td>${esc(l.worldName)}</td><td>${gil(l.pricePerUnit)}${l.hq ? " HQ" : ""}</td><td>${num(l.quantity)}</td><td>${gil(l.pricePerUnit * l.quantity)}</td></tr>`).join("")}</tbody></table></div></details>
    <details class="mkt-more"><summary>Latest sales</summary><div class="tbl-wrap"><table class="hs-table"><thead><tr><th>When</th><th>World</th><th>Price</th><th>Qty</th></tr></thead><tbody>
      ${sales.slice(0, 15).map((l) => `<tr><td>${whenTxt(l.timestamp * 1000)}</td><td>${esc(l.worldName)}</td><td>${gil(l.pricePerUnit)}${l.hq ? " HQ" : ""}</td><td>${num(l.quantity)}</td></tr>`).join("")}</tbody></table></div></details></div>`;
}
function bindMarket($tab) {
  const on = (id, f) => document.getElementById(id)?.addEventListener("click", f);
  document.getElementById("mktForm")?.addEventListener("submit", (e) => { e.preventDefault(); mktSearch(document.getElementById("mktQ").value.trim()); });
  $tab.querySelectorAll("[data-mkt]").forEach((b) => b.addEventListener("click", () => mktOpen(mkt.results.find((r) => String(r.id) === b.dataset.mkt))));
  $tab.querySelectorAll("[data-mkt-watch]").forEach((b) => b.addEventListener("click", () => mktOpen({ id: +b.dataset.mktWatch, ...perso("mktWatch")[b.dataset.mktWatch] })));
  $tab.querySelectorAll("[data-mkt-del]").forEach((b) => b.addEventListener("click", () => { const w = perso("mktWatch"); delete w[b.dataset.mktDel]; persoSave("mktWatch", w); renderTab(); }));
  $tab.querySelectorAll("[data-mkt-hq]").forEach((b) => b.addEventListener("click", () => { mkt.hq = b.dataset.mktHq; renderTab(); }));
  on("mktBack", () => { mkt.item = null; mkt.data = null; mkt.err = null; renderTab(); });
  on("mktRefresh", () => mktLoadWatch(true));
  on("mktFollow", () => { const w = perso("mktWatch"), it = mkt.item; w[it.id] ? delete w[it.id] : (w[it.id] = { n: it.n, i: it.i }); persoSave("mktWatch", w); renderTab(); });
}

/* ---------- Récolte : points à horaires (données Teamcraft) ---------- */
const HOUR_MS = 175e3, DAY_MS = 24 * HOUR_MS;
const GATHER_JOB = { 0: "⛏️ Miner", 1: "⛏️ Miner", 2: "🪓 Botanist", 3: "🪓 Botanist" };
const GATHER_KIND = { L: "legendary", E: "ephemeral", I: "timed" };
function nodeWindow(n, now) {
  let best = null;
  const day = Math.floor(now / DAY_MS) * DAY_MS;
  for (const s of n.s) for (const o of [-1, 0, 1]) {
    const start = day + o * DAY_MS + s * HOUR_MS, end = start + n.d / 60 * HOUR_MS;
    if (end > now && (!best || start < best.start)) best = { start, end, open: start <= now };
  }
  return best;
}
const gather = { q: "", job: "all", kind: "all" };
function gatherHtml() {
  const seg = siteLink("https://fr.ffxivclock.com/", "FFXIV Clock");
  const g = loadToolData("gather");
  if (!g.d) return seg + dataWait(g);
  const now = Date.now(), fav = perso("gatherFav"), q = gather.q.trim().toLowerCase(), D = g.d;
  const list = D.nodes.filter((n) => (gather.job === "all" || (gather.job === "min") === (n.t < 2)) && (gather.kind === "all" || (gather.kind === "fav" ? n.i.some((i) => fav[i]) : n.k === gather.kind))
      && (!q || n.z.toLowerCase().includes(q) || n.i.some((i) => D.items[i][0].toLowerCase().includes(q))))
    .map((n) => ({ n, w: nodeWindow(n, now) })).sort((a, b) => (b.w.open - a.w.open) || (a.w.open ? a.w.end - b.w.end : a.w.start - b.w.start) || b.n.l - a.n.l);
  const card = ({ n, w }) => `<div class="hs-plot ${w.open ? "tool-open" : ""}">
      <div class="tool-top"><span class="tag ${w.open ? "ok" : ""}">${w.open ? `open · ${inTxt(w.end - now)} left` : `in ${inTxt(w.start - now)}`}</span><span class="muted small">${w.open ? "closes" : "opens"} at ${hhmm(w.open ? w.end : w.start)}</span></div>
      ${n.i.map((i) => `<div class="gather-item"><img src="${ICON6(D.items[i][1])}" alt="" loading="lazy"><span>${esc(D.items[i][0])}</span>
        ${D.items[i][2] ? `<button class="linkish" data-open-mkt="${i}" title="Market price" aria-label="Price of ${esc(D.items[i][0])}">💰</button>` : ""}
        <button class="linkish" data-fav-node="${i}" title="${fav[i] ? "Stop alerting me" : "Alert me when it opens"}" aria-label="Alert for ${esc(D.items[i][0])}" aria-pressed="${!!fav[i]}">${fav[i] ? "🔔" : "🔕"}</button></div>`).join("")}
      <div class="muted small">${GATHER_JOB[n.t]} lv. ${n.l} · ${GATHER_KIND[n.k]}${n.f ? " · 📕 folklore" : ""}<br>${esc(n.z)}${n.p ? ` · ${esc(n.p)}` : ""} (${n.x}; ${n.y})<br>Eorzea time: ${n.s.map((s) => `${s} h`).join(", ")} for ${n.d / 60} h</div></div>`;
  return `${seg}<div class="toolbar"><input id="gaQ" placeholder="Item or zone…" value="${esc(gather.q)}">
      <select id="gaJob" aria-label="Class"><option value="all">Miner and botanist</option><option value="min" ${gather.job === "min" ? "selected" : ""}>⛏️ Miner</option><option value="bot" ${gather.job === "bot" ? "selected" : ""}>🪓 Botanist</option></select>
      <select id="gaKind" aria-label="Type of point"><option value="all">All points</option>${[["fav", "🔔 My alerts"], ["L", "Legendary"], ["E", "Ephemeral"]].map(([k, l]) => `<option value="${k}" ${gather.kind === k ? "selected" : ""}>${l}</option>`).join("")}</select>
      ${lostSel("gaLead", "Alert time", [[0, "Alert when it opens"], [1, "Alert 1 min before"], [3, "Alert 3 min before"], [5, "Alert 5 min before"]], localStorage.getItem("gaLead") || 0)}${muteBtn()}</div>
    <p class="muted small">🕐 ${etClock(now)} in Eorzea · ${list.filter((x) => x.w.open).length} point(s) open out of ${list.length}. The bell alerts you as long as the app is open.</p>
    <div class="hs-list">${list.slice(0, 60).map(card).join("") || `<p class="muted">No point for these filters.</p>`}</div>
    ${list.length > 60 ? `<p class="muted small">Next 60 shown: use the search for the others.</p>` : ""}
    <p class="muted small">FFXIV Teamcraft data (MIT licence), frozen when the page was made: a point added by a future patch won't be there.</p>`;
}
function liveInput(id, set) {
  const el = document.getElementById(id); let t;
  el?.addEventListener("input", () => { clearTimeout(t); t = setTimeout(() => { if (!el.isConnected) return; set(el.value); renderTab(); const n = document.getElementById(id); n?.focus(); n?.setSelectionRange(n.value.length, n.value.length); }, 250); });
}
function bindMute($tab) { $tab.querySelector("[data-tool-mute]")?.addEventListener("click", () => { localStorage.setItem("toolMute", localStorage.getItem("toolMute") === "1" ? "0" : "1"); renderTab(); }); }
function bindGather($tab) {
  bindMute($tab); liveInput("gaQ", (v) => { gather.q = v; });
  document.getElementById("gaJob")?.addEventListener("change", (e) => { gather.job = e.target.value; renderTab(); });
  document.getElementById("gaLead")?.addEventListener("change", (e) => { localStorage.setItem("gaLead", e.target.value); });
  document.getElementById("gaKind")?.addEventListener("change", (e) => { gather.kind = e.target.value; renderTab(); });
  $tab.querySelectorAll("[data-fav-node]").forEach((b) => b.addEventListener("click", () => { const f = perso("gatherFav"), i = b.dataset.favNode; f[i] ? delete f[i] : (f[i] = 1); persoSave("gatherFav", f); renderTab(); }));
  $tab.querySelectorAll("[data-open-mkt]").forEach((b) => b.addEventListener("click", () => { const x = toolData.gather.d.items[b.dataset.openMkt]; openMarket(b.dataset.openMkt, x[0], x[1]); }));
}

/* ---------- Gros poissons : prochaines fenêtres (heure et météo d'Eorzéa) ---------- */
const rollCache = new Map();
function slotWeather(rates, k) {
  if (!rollCache.has(k)) { if (rollCache.size > 8000) rollCache.clear(); rollCache.set(k, weatherRoll(k * 8 * HOUR_MS)); }
  const r = rollCache.get(k); return rates.find(([, to]) => r < to)?.[0];
}
const fishAlways = (f) => f.s === 0 && f.e === 24 && !f.w.length && !f.pw.length;
// Fenêtre en cours ou prochaine ; null si rien dans les 60 jours
function fishNext(f, rates, now) {
  const hours = f.s === f.e || (f.s === 0 && f.e === 24) ? [[0, 24]] : f.s < f.e ? [[f.s, f.e]] : [[0, f.e], [f.s, 24]];
  let win = null;
  const k0 = Math.floor(now / (8 * HOUR_MS));
  for (let k = k0 - 3; k < k0 + 3700; k++) {
    const slot = k * 8 * HOUR_MS, h0 = 8 * (((k % 3) + 3) % 3);
    if (win && slot > win.end + 1) { if (win.end > now) break; win = null; }
    const ok = (!f.w.length || f.w.includes(slotWeather(rates, k))) && (!f.pw.length || f.pw.includes(slotWeather(rates, k - 1)));
    if (!ok) { if (win && win.end > now) break; win = null; continue; }
    for (const [a, b] of hours) {
      const s = Math.max(a, h0), e = Math.min(b, h0 + 8);
      if (s >= e) continue;
      const S = slot + (s - h0) * HOUR_MS, E = slot + (e - h0) * HOUR_MS;
      if (win && Math.abs(S - win.end) < 1) win.end = E;
      else if (win && win.end > now) return win;
      else win = { start: S, end: E };
    }
  }
  return win && win.end > now ? win : null;
}
const fishUi = { q: "", patch: "all", show: "todo" }, fishWin = new Map();
const TUG = { light: "! light", medium: "!! medium", heavy: "!!! strong" }, HOOK = { Precision: "precision hookset", Powerful: "powerful hookset" };
function bigFishHtml() {
  const seg = siteLink(FISH_TRACKER, "Carbuncle Plushy");
  const g = loadToolData("fish");
  if (!g.d) return seg + dataWait(g);
  const now = Date.now(), D = g.d, got = perso("fishCaught"), q = fishUi.q.trim().toLowerCase(), W = (l) => l.map((x) => D.weather[x] || x).join(" / ");
  const win = (f) => { let w = fishWin.get(f.id); if (!w || w.until <= now) { const r = fishNext(f, D.rates[f.t], now); w = { r, until: r ? r.end : now + 3600e3 }; fishWin.set(f.id, w); } return w.r; };
  const byId = new Map(D.fish.map((f) => [f.id, f])), all = D.fish.filter((f) => f.big), done = all.filter((f) => got[f.id]).length;
  const list = all.filter((f) => (fishUi.show === "all" || !!got[f.id] === (fishUi.show === "done")) && (fishUi.patch === "all" || Math.floor(f.p) === +fishUi.patch) && (!q || [f.n, f.z, f.sp].join(" ").toLowerCase().includes(q)))
    .map((f) => {
      if (!fishAlways(f)) return { f, a: false, w: win(f) };
      // Toujours là, mais un poisson d'intuition a des horaires : c'est lui qui décide
      const pre = f.pr.map(([, , id]) => byId.get(id)).filter((x) => x && !fishAlways(x)).map((x) => [x, win(x)]).filter((x) => x[1]).sort((a, b) => b[1].start - a[1].start)[0];
      return pre ? { f, a: false, w: pre[1], via: pre[0].n } : { f, a: true, w: null };
    })
    .sort((x, y) => { const r = (o) => o.a ? 2 : !o.w ? 3 : o.w.start <= now ? 0 : 1; return r(x) - r(y) || (r(x) === 0 ? x.w.end - y.w.end : r(x) === 1 ? x.w.start - y.w.start : y.f.p - x.f.p); });
  const h = (x) => `${Math.floor(x) % 24} h${x % 1 ? " " + Math.round(x % 1 * 60) : ""}`;
  const card = ({ f, a, w, via }) => { const open = w && w.start <= now; return `<div class="hs-plot ${open ? "tool-open" : ""}">
      <div class="tool-top"><span class="tag ${open || a ? "ok" : ""}">${a ? "always there" : !w ? "nothing for 60 days" : open ? `open · ${inTxt(w.end - now)} left` : `in ${inTxt(w.start - now)}`}</span>${w ? `<span class="muted small">${open ? `closes at ${whenTxt(w.end)}` : `${whenTxt(w.start)}, ${inTxt(w.end - w.start)}`}</span>` : ""}</div>
      <div class="gather-item"><img src="${ICON6(f.i)}" alt="" loading="lazy"><b>${esc(f.n)}</b><label class="fish-got"><input type="checkbox" data-fish-got="${f.id}" ${got[f.id] ? "checked" : ""}> caught</label></div>
      <div class="muted small">📍 ${esc(f.z)} · ${esc(f.sp)}${f.c ? ` (${f.c.join(" ; ")})` : ""}<br>
        ${via ? `⏳ time window of ${esc(via)}, to catch first<br>` : a ? "" : `🕐 ${f.s === 0 && f.e === 24 ? "all day long" : `from ${h(f.s)} to ${h(f.e)} (Eorzea)`}${f.w.length ? ` · ${f.pw.length ? `${esc(W(f.pw))} then ` : ""}${esc(W(f.w))}` : f.pw.length ? ` · after ${esc(W(f.pw))}` : ""}<br>`}
        ${f.g ? "🔱 spearfishing" : `🪱 ${esc(f.b.join(" → ") || "unknown bait")}`}${TUG[f.tug] ? `<br>🎣 bite ${TUG[f.tug]}${HOOK[f.hs] ? `, ${HOOK[f.hs]}` : ""}` : ""}
        ${f.pr.length ? `<br>💡 Intuition: ${f.pr.map(([n, c]) => `${c}× ${esc(n)}`).join(", ")}${f.il ? ` (${Math.floor(f.il / 60)} min${f.il % 60 ? " " + f.il % 60 + " s" : ""})` : ""}` : ""}${f.fl ? "<br>📕 folklore book needed" : ""} · patch ${f.p}</div></div>`; };
  return `${seg}<div class="toolbar"><input id="fiQ" placeholder="Fish or place…" value="${esc(fishUi.q)}">
      <select id="fiShow" aria-label="Caught or not">${[["todo", "To fish"], ["done", "Caught"], ["all", "All"]].map(([k, l]) => `<option value="${k}" ${fishUi.show === k ? "selected" : ""}>${l}</option>`).join("")}</select>
      <select id="fiPatch" aria-label="Expansion"><option value="all">All expansions</option>${[7, 6, 5, 4, 3, 2].map((p) => `<option value="${p}" ${fishUi.patch === String(p) ? "selected" : ""}>${EXP_NAMES[p]}</option>`).join("")}</select></div>
    <p class="muted small">${done} / ${all.length} big fish ticked · ${list.filter((x) => x.w && x.w.start <= now).length} open now out of ${list.length}. It is ${etClock(now)} in Eorzea.</p>
    <div class="hs-list">${list.slice(0, 60).map(card).join("") || `<p class="muted">No fish for these filters.</p>`}</div>
    ${list.length > 60 ? `<p class="muted small">Next 60 shown.</p>` : ""}
    <p class="muted small">The window is the big fish's, unless the page says ⏳: remember to check intuition fish, which can have their own times. Data from Carbuncle Plushy's Fish Tracker (MIT licence), up to patch ${Math.max(...D.fish.map((f) => f.p))}.</p>`;
}
function bindBigFish($tab) {
  if (localStorage.getItem("fishView") !== "big") return;
  liveInput("fiQ", (v) => { fishUi.q = v; });
  document.getElementById("fiShow")?.addEventListener("change", (e) => { fishUi.show = e.target.value; renderTab(); });
  document.getElementById("fiPatch")?.addEventListener("change", (e) => { fishUi.patch = e.target.value; renderTab(); });
  $tab.querySelectorAll("[data-fish-got]").forEach((b) => b.addEventListener("change", () => { const g = perso("fishCaught"); b.checked ? (g[b.dataset.fishGot] = 1) : delete g[b.dataset.fishGot]; persoSave("fishCaught", g); b.blur(); renderTab(); }));
}

/* ---------- Couleur du chocobo ---------- */
const CHOCO_FRUIT = [["Xelphatol Apple", 1, -1, -1], ["Mamook Pear", -1, 1, -1], ["O'Ghomoro Berries", -1, -1, 1], ["Doman Plum", -1, 1, 1], ["Valfruit", 1, -1, 1], ["Cieldalaes Pineapple", 1, 1, -1]];
const rgbOf = (c) => [c >> 16 & 255, c >> 8 & 255, c & 255], cssRgb = (c) => `rgb(${c.join()})`;
const dist2 = (a, b) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0);
// Chaque fruit fait varier rouge, vert et bleu de 5. On cherche le mélange le plus court qui tombe sur la couleur voulue.
function chocoPlan(from, to) {
  const A = rgbOf(from[1]), B = rgbOf(to[1]), c = B.map((v, i) => Math.round((v - A[i]) / 5));
  let best = null;
  for (let r = c[0] - 2; r <= c[0] + 2; r++) for (let g = c[1] - 2; g <= c[1] + 2; g++) for (let b = c[2] - 2; b <= c[2] + 2; b++) {
    if ((r + g) % 2 || (g + b) % 2) continue; // les trois variations ont toujours la même parité
    const end = [A[0] + 5 * r, A[1] + 5 * g, A[2] + 5 * b];
    if (end.some((v) => v < 0 || v > 255)) continue;
    const near = CHOCO_COLORS.reduce((m, x) => dist2(rgbOf(x[1]), end) < dist2(rgbOf(m[1]), end) ? x : m);
    if (near !== to) continue;
    const net = [-(g + b) / 2, -(r + b) / 2, -(r + g) / 2], n = net.reduce((s, v) => s + Math.abs(v), 0), d = dist2(end, B);
    if (!best || d < best.d || (d === best.d && n < best.n)) best = { net, n, d, end };
  }
  if (!best) return null;
  // Ordre : on évite de dépasser 0 ou 255, sinon une partie de l'effet serait perdue
  const left = [0, 1, 2, 3, 4, 5].map((i) => i < 3 ? Math.max(0, best.net[i]) : Math.max(0, -best.net[i - 3])), cur = [...A], steps = [];
  let clipped = false;
  for (let k = 0; k < best.n; k++) {
    const room = (i) => Math.min(...cur.map((v, x) => { const t = v + 5 * CHOCO_FRUIT[i][x + 1]; return Math.min(t, 255 - t); }));
    const last = steps.at(-1)?.[0], cand = [0, 1, 2, 3, 4, 5].filter((i) => left[i]);
    const i = last !== undefined && left[last] && room(last) >= 0 ? last : cand.sort((x, y) => room(y) - room(x))[0];
    if (room(i) < 0) clipped = true;
    left[i]--; cur.forEach((v, x) => { cur[x] = v + 5 * CHOCO_FRUIT[i][x + 1]; });
    last === i ? steps.at(-1)[1]++ : steps.push([i, 1]);
  }
  return { ...best, steps, clipped };
}
function chocoboHtml() {
  const p = perso("choco"), from = CHOCO_COLORS.find((c) => c[0] === (p.from || "Desert Yellow")), to = CHOCO_COLORS.find((c) => c[0] === (p.to || "Soot Black"));
  const opt = (s) => CHOCO_COLORS.map((c) => `<option ${c === s ? "selected" : ""}>${esc(c[0])}</option>`).join(""), sw = (c) => `<span class="choco-sw" style="background:${cssRgb(rgbOf(c[1]))}"></span>`;
  const plan = from === to ? null : chocoPlan(from, to), tot = {};
  plan?.steps.forEach(([i, n]) => { tot[i] = (tot[i] || 0) + n; });
  return `<div class="panel"><div class="toolbar"><label>${sw(from)} Current color <select id="chFrom">${opt(from)}</select></label><label>${sw(to)} Wanted color <select id="chTo">${opt(to)}</select></label></div>
    ${from === to ? `<p class="muted">It is already its color.</p>` : !plan ? `<p class="error">No mix found for this color.</p>` : `<div class="kpis"><div class="kpi"><b>${plan.n}</b><span>fruits in all</span></div></div>
      <h3>To buy</h3><ul>${Object.entries(tot).map(([i, n]) => `<li><b>${n}×</b> ${esc(CHOCO_FRUIT[i][0])}</li>`).join("")}</ul>
      <h3>To give in this order</h3><ol>${plan.steps.map(([i, n]) => `<li>${n}× ${esc(CHOCO_FRUIT[i][0])}</li>`).join("")}</ol>
      ${plan.clipped ? `<p class="muted small">⚠️ This color is very light or very dark: the result is less certain.</p>` : ""}`}</div>
    <div class="panel"><h3>Choose the color you want</h3><div class="choco-grid">${CHOCO_COLORS.map((c) => `<button data-choco="${esc(c[0])}" class="${c === to ? "active" : ""}" style="background:${cssRgb(rgbOf(c[1]))}" title="${esc(c[0])}" aria-label="${esc(c[0])}"></button>`).join("")}</div></div>
    <p><a class="ghost small" href="https://ffxivchocobo.com/fr" target="_blank" rel="noopener">ffxivchocobo.com site ↗</a></p>
    <p class="muted small">The chocobo must be in the stable. Give all the fruit without waiting, then allow about 6 h for the plumage to change. Start from a safe color: a Han Lemon puts it back to Desert Yellow. The game doesn't show its calculations; this method is the community's and can land on a neighbouring shade.</p>`;
}
function bindChocobo($tab) {
  const set = (k, v) => { persoSave("choco", { ...perso("choco"), [k]: v }); renderTab(); };
  document.getElementById("chFrom")?.addEventListener("change", (e) => set("from", e.target.value));
  document.getElementById("chTo")?.addEventListener("change", (e) => set("to", e.target.value));
  $tab.querySelectorAll("[data-choco]").forEach((b) => b.addEventListener("click", () => set("to", b.dataset.choco)));
}

/* ---------- Carnet de Khloé : chances de lignes (9 autocollants sur 16 cases) ---------- */
const KH_LINES = [0, 1, 2, 3].flatMap((i) => [[0, 1, 2, 3].map((j) => 4 * i + j), [0, 1, 2, 3].map((j) => 4 * j + i)]).concat([[0, 5, 10, 15], [3, 6, 9, 12]]).map((l) => l.reduce((m, c) => m | 1 << c, 0));
const khLines = (m) => KH_LINES.reduce((n, l) => n + ((m & l) === l ? 1 : 0), 0), bits = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };
const khCache = new Map();
// Toutes les grilles finales possibles sont équiprobables : on les compte
function khOdds(mask) {
  if (khCache.has(mask)) return khCache.get(mask);
  const c = [0, 0, 0, 0]; let tot = 0;
  for (let m = 0; m < 65536; m++) if ((m & mask) === mask && bits(m) === 9) { tot++; c[Math.min(3, khLines(m))]++; }
  const r = [1, 2, 3].map((k) => c.slice(k).reduce((a, b) => a + b, 0) / tot); khCache.set(mask, r); return r;
}
const modalWide = (html) => { $modalBody.dataset.ana = ""; $modalBody.innerHTML = html; const c = document.querySelector(".modal__card"); c.classList.remove("wide", "guide"); $modal.classList.remove("hidden"); };
const pc = (x) => (x * 100).toLocaleString("en-GB", { maximumFractionDigits: x && x < .01 ? 2 : 1 }) + " %";
// Même outil à deux endroits : la fenêtre d'Aperçu (showKhloe) et l'onglet d'Activités (khloeHtml + bindKhloe)
function khloeHtml() {
  const s = perso("khloe"), mask = s.mask || 0, n = bits(mask), old = s.at && s.at < lastReset("weekly");
  const o = n <= 9 ? khOdds(mask) : null, base = khOdds(0), done = khLines(mask);
  const shuf = n >= 3 && n <= 7;
  return `<p class="muted small">Tick the squares where you have a sticker.</p>
    ${old ? `<div class="notice">This board dates from before Tuesday's reset. If you picked up a new journal, <button class="linkish" id="khNew">start a new board</button>.</div>` : ""}
    <div class="kh-wrap"><div class="kh-grid">${[...Array(16).keys()].map((i) => `<button data-kh="${i}" class="${mask >> i & 1 ? "on" : ""}" aria-pressed="${!!(mask >> i & 1)}" aria-label="Case ${i + 1}">${mask >> i & 1 ? "⭐" : ""}</button>`).join("")}</div>
    <div><p><b>${n} / 9</b> stickers${done ? ` · ${done} line${done > 1 ? "s" : ""}` : ""}</p>
      ${o ? `<table class="hs-table"><thead><tr><th>At least</th><th>Your board</th>${shuf ? "<th>If you shuffle</th>" : ""}</tr></thead><tbody>${[1, 2, 3].map((k) => `<tr><td>${k} line${k > 1 ? "s" : ""}</td><td><b>${pc(o[k - 1])}</b></td>${shuf ? `<td class="${base[k - 1] > o[k - 1] ? "ok-text" : "muted"}">${pc(base[k - 1])}</td>` : ""}</tr>`).join("")}</tbody></table>` : ""}
      <p><button class="ghost small" id="khClear">Clear everything</button></p></div></div>
    <p class="muted small">${shuf ? "In green: shuffling improves your odds. " : ""}Shuffling is done with Khloe using second chance points, with 3 to 7 stickers.</p>`;
}
function showKhloe() { modalWide(`<h3>🎲 Khloe's journal</h3>${khloeHtml()}`); bindKhloe($modalBody, showKhloe); }
function bindKhloe($root, redraw) {
  const mask = perso("khloe").mask || 0;
  const save = (m) => { persoSave("khloe", { mask: m, at: Date.now() }); redraw(); };
  $root.querySelectorAll("[data-kh]").forEach((b) => b.addEventListener("click", () => { const m = mask ^ 1 << +b.dataset.kh; if (bits(m) <= 9) { save(m); $root.querySelector(`[data-kh="${b.dataset.kh}"]`).focus({ preventScroll: true }); } }));
  $root.querySelector("#khClear").addEventListener("click", () => save(0));
  $root.querySelector("#khNew")?.addEventListener("click", () => save(0));
}

/* ---------- Touché-tourné (Faux Hollows) ---------- */
const FH_KIND = { 1: ["🪨", "Blocked"], 3: ["⚔️", "Swords"], 2: ["🎁", "Coffer"], 4: ["🦊", "Fox"], 0: ["·", "Empty"] };
let fhBrush = "1";
function fhSolve(cells) {
  const ok = FH_BOARDS.filter((b) => cells.every((c, i) => c === "" || b[i] === c || (c === "0" && b[i] === "4")));
  const p = (i, v) => ok.filter((b) => b[i] === v).length / (ok.length || 1);
  return { n: ok.length, cells: cells.map((c, i) => c !== "" ? null : { 3: p(i, "3"), 2: p(i, "2"), 4: p(i, "4"), 1: p(i, "1") }) };
}
// Même outil à deux endroits : la fenêtre d'Aperçu (showFaux) et l'onglet d'Activités (fauxHtml + bindFaux)
function fauxHtml() {
  const s = perso("faux"), cells = s.cells || Array(36).fill(""), r = fhSolve(cells), blocked = cells.filter((c) => c === "1").length, used = cells.filter((c) => c !== "" && c !== "1").length;
  const all = (v, n) => cells.filter((c) => c === v).length >= n;
  const val = (c) => c ? (all("3", 6) ? 0 : c[3]) + (all("2", 4) ? 0 : c[2]) + (all("3", 6) && all("2", 4) && !all("4", 1) ? c[4] : 0) : -1;
  const top = Math.max(...r.cells.map(val)), advise = blocked > 0 && r.n && top > 0;
  return `<p class="muted small">Start by placing the 5 blocked tiles, then what you uncover: choose a symbol and click the tile.</p>
    <div class="seg fh-brush">${["1", "3", "2", "4", "0"].map((k) => `<button class="${fhBrush === k ? "active" : ""}" data-fh-brush="${k}">${FH_KIND[k][0]} ${FH_KIND[k][1]}</button>`).join("")}</div>
    <div class="fh-grid">${cells.map((c, i) => { const x = r.cells[i], best = advise && x && val(x) >= top - 1e-9;
      return `<button data-fh="${i}" class="k${c} ${best ? "best" : ""}" aria-label="Row ${Math.floor(i / 6) + 1}, column ${i % 6 + 1}${c !== "" ? ": " + FH_KIND[c][1] : ""}">${c !== "" ? FH_KIND[c][0] : advise ? `<span>⚔️${Math.round(x[3] * 100)}</span><span>🎁${Math.round(x[2] * 100)}</span>` : ""}</button>`; }).join("")}</div>
    <p>${!r.n ? `<span class="error">No known layout matches: check your tiles.</span>` : `<b>${r.n}</b> possible layout${r.n > 1 ? "s" : ""} out of ${FH_BOARDS.length} · ${used} / 11 tiles flipped`}</p>
    ${advise ? `<p class="muted small">Golden frame: the tile most likely to hide something${all("3", 6) && all("2", 4) ? " (🦊 possible fox)" : ". The numbers are percentages"}.</p>` : ""}
    <p><button class="ghost small" id="fhClear">New board</button></p>
    <p><a class="ghost small" href="https://faux.joshuaen.com/" target="_blank" rel="noopener">faux.joshuaen.com site ↗</a></p>
    <p class="muted small">Layouts recorded by the community (u/Ylandah's spreadsheet, via FauxHollowsProbabilisticSolver, MIT licence). The fox isn't always there. Click a tile again with the same symbol to clear it.</p>`;
}
function showFaux() { modalWide(`<h3>🦊 Faux Hollows</h3>${fauxHtml()}`); bindFaux($modalBody, showFaux); }
function bindFaux($root, redraw) {
  const cells = perso("faux").cells || Array(36).fill("");
  const save = (c) => { persoSave("faux", { cells: c }); redraw(); };
  $root.querySelectorAll("[data-fh-brush]").forEach((b) => b.addEventListener("click", () => { fhBrush = b.dataset.fhBrush; redraw(); }));
  $root.querySelectorAll("[data-fh]").forEach((b) => b.addEventListener("click", () => { const c = [...cells], i = +b.dataset.fh; c[i] = c[i] === fhBrush ? "" : fhBrush; save(c); }));
  $root.querySelector("#fhClear").addEventListener("click", () => { fhBrush = "1"; save(Array(36).fill("")); });
}

/* ---------- Bozja : ce qui déclenche chaque CE (enchaînements relevés par le tracker xivcat, noms français du jeu) ---------- */
// [secteur, monstres de la 4e légion à tuer, rang, étapes : texte = escarmouche, nombre = CE]
const BOZJA_CHAINS = [
  [1, "magna rouleurs", 3, 5], [1, "deathclaws", 3, 2], [1, "nimrods", 2, "All Pets Are Off", 1], [1, "Slashers", 1, "More Machine Now than Man", 3, 4],
  [2, "vengeurs", 2, "Unicorn Flakes", 6], [2, "vaisseaux", 3, 9, 10], [2, "vanguards", 1, "Red (Chocobo) Alert", 7, 8],
  [3, "hexadrones", 1, "Plan B", 14], [3, "Armored Weapons", 3, 11, 15], [3, "scorpions magitek", 2, "For Absent Friends” and “Of Steel and Flame", 13, 12],
  [1, "nimrods", 1, 21], [1, "fantassins", 2, 20], [1, "vaisseaux", 3, "An Immoral Dilemma", 17], [1, "hexadrones", 3, "Another Pilot Episode", 29, 19],
  [2, "satellites", 3, 24], [2, "colosses", 3, 26], [2, "Armored Weapons", 2, "Tanking Up", 22], [2, "Death Machines", 1, "An End to Atrocities", 25, 23],
  [3, "plongeurs infernaux", 3, 27], [3, "cavaliers", 3, 30], [3, "magna rouleurs", 1, "The Beasts Are Back", 28], [3, "Rearguards", 2, "Hypertuned Havoc” and “Attack of the Supersoldiers", 18, 31],
];
const ceChain = (id) => { const c = BOZJA_CHAINS.find((x) => x.slice(3).includes(id)); if (!c) return null; return { sector: c[0], order: BOZJA_CHAINS.indexOf(c) * 10 + c.indexOf(id, 3), mob: c[1], rank: c[2], before: c.slice(3, c.indexOf(id, 3)) }; };
function ceChainHtml(id) {
  const c = ceChain(id); if (!c) return "";
  const steps = [`kill ${c.mob} (rank ${"I".repeat(c.rank)})`, ...c.before.map((s) => typeof s === "number" ? `CE “${BOZJA_CES.find((x) => x[0] === s)[3]}”` : `skirmish “${s}”`)];
  return `<div class="small ce-chain">🧭 Sector ${c.sector} · ${esc(steps.join(" → "))}</div>`;
}

// Teintes du plumage (nom, couleur)
const CHOCO_COLORS = [["Snow White",14999504],["Ash Grey",11315362],["Goobbue Grey",9013124],["Slate Grey",6645093],["Charcoal Grey",4736834],["Soot Black",2828579],["Rose Pink",15114134],["Lilac Purple",8612201],["Rolanberry Red",5969705],["Dalamud Red",7871002],["Rust Red",6431239],["Wine Red",4527377],["Coral Pink",13397086],["Blood Red",9517863],["Salmon Pink",14985866],["Sunset Orange",12016685],["Mesa Red",8206598],["Bark Brown",6966071],["Chocolate Brown",7224612],["Russet Brown",5188895],["Kobold Brown",3154203],["Cork Brown",13209942],["Qiqirn Brown",10055231],["Opo-opo Brown",8084525],["Aldgoat Brown",10651484],["Pumpkin Orange",12940324],["Acorn Brown",9328667],["Orchard Brown",6570518],["Chestnut Brown",4008205],["Gobbiebag Brown",12166281],["Shale Brown",9601388],["Mole Brown",6378053],["Loam Brown",4141865],["Bone White",15455136],["Ul Brown",12034928],["Desert Yellow",14398551],["Honey Yellow",16434731],["Millioncorn Yellow",14982708],["Coeurl Yellow",12355588],["Cream Yellow",15914864],["Halatali Yellow",10847280],["Raisin Brown",4207377],["Persimmon",5788208],["Sylph Green",12303242],["Lime Green",11251796],["Moss Green",7369510],["Meadow Green",9149539],["Olive Green",4936242],["Marsh Green",3290657],["Apple Green",10204003],["Cactuar Green",6652481],["Hunter Green",2640684],["Ochu Green",4219705],["Adamantoise Green",6255960],["Nophica Green",3886396],["Deepwood Green",1976865],["Celeste Green",9878969],["Turquoise Green",4420210],["Morbol Green",2049606],["Ice Blue",11715790],["Sky Blue",8630482],["Seafog Blue",6586784],["Peacock Blue",3893382],["Rhotano Blue",1850708],["Corpse Blue",9345964],["Ceruleum Blue",5199718],["Woad Blue",3094609],["Ink Blue",1711911],["Raptor Blue",5996480],["Othard Blue",3102857],["Storm Blue",2310514],["Void Blue",1124676],["Royal Blue",2568295],["Midnight Blue",1579319],["Shadow Blue",3618631],["Abyssal Blue",3222871],["Lavender",8880046],["Gloom Purple",5326176],["Currant Purple",3288123],["Iris Purple",12033724],["Grape Purple",3877437],["Lotus Pink",16699125],["Colibri Pink",14457802],["Plum",7950956],["Regal Purple",6697038]];
// Les 252 dispositions connues de Touché-tourné : 6×6 cases, 1 bloquée, 2 coffre, 3 épées, 4 renard possible
const FH_BOARDS = ["220440221010410033000033001033400001","000440001010412233002233001033400001","220000221410010334000330001330000441","000000001410010334220330221330000441","220004221010010440004330001330000331","000004001010010440224330221330000331","000440001010410333220333221000400001","000440001010410333000333001220400221","220004221010010440004333001333000001","000004001010010440004333221333220001","224000221014013330003330001004004001","004000001014013330003330221004224001","004000001014010000330000331224334221","004000001014010022330022331004334001","000000001410010004330022331022330441","000000001410012204332200331000330441","400422000122010010000004033314133300","400400000100012210002204033314133300","000022000122010010433340433310100400","022000022100010010433340433310100400","000022000122014010333400333410100004","022000022100014010333400333410100004","422400022100010010003304003314103300","400400000100010010223304223314103300","000022000122014010033400033410133004","220000220100014010033400033410133004","000022000122413314003300003310140040","220000220100413314003300003310140040","333000333100410014220000220010140040","333000333100410014000000002210142240","333000333100010010400040422010122400","333000333100012210402240400010100400","100004330100330000330014010122044022","100004330100332200332214010100044000","144000033100033000433010014122000022","144000033122033022433010014100000000","133000033100033400044010010122400022","133000033122033422044010010100400000","100004000122333022333014010100044000","122004022100333000333014010100044000","100000333100333400044010010122400022","100022333122333400044010010100400000","100400400100033300033310410122000422","100422400122033300033310410100000400","122433422133000033000010410100000400","100433400133220033220010410100000400","144033220133220033400010014100000000","144033000133002233402210014100000000","003331413330400000010010221000224004","003331413330402200012210001000004004","004001013334043334010010221000220000","004001013334043334010010001220000220","400001014333004333010410221000220000","400001014333004333010410001220000220","003301413300403300010010001220004224","003301413322403322010010001000004004","400331014330004330010410221000220000","400331014330004330010410001022000022","040041013300003300413314221000220000","040041013300003300413314001022000022","040041010022000022410014001333000333","042241012200000000410014001333000333","004221010224040004010010001333000333","004001010004042204012210001333000333","333122333022010410400100004000001400","333100333000010410400100004022001422","333100333040014010004140220000221000","333100333040014010004140000220001220","000100000000010410400133224033221433","022100022000010410400133004033001433","040100404000010014022133022033001033","040122404022010014000133000033001033","040122404022010014000100000333001333","040100404000010014000100220333221333","220100220040014010334140330000331000","000100000040014010334140330022331022","004104002200412210330100330000331004","004104000000410010330122330022331004","224104220000410010333100333000001004","004104000000410010333100333220001224","004033000133140033401401000122000022","004033000133140033401401220100220000","220033220133104433001001004140000000","000033000133104433221001224140000000","224000220100140000401401333100333000","004000000122140022401401333100333000","000040022104122040001001333100333400","000040000104100040001001333122333422","000040000104100040331001330122330422","220040220104100040331001330100330400","333022333122104400001001004140000000","333000333100104400001001224140220000","333400333100100224001221000100400004","333400333100100004001001022100422004","033422033122133004001001000100400004","033400033100133004221001220100400004","004100000400001004014010220333221333","224100220400001004014010000333001333","000122000022041400010410040333001333","022100022000041400010410040333001333","334122330422331004014010000000001000","334100330400331004014010000220001220","330100330220331220410010000404001040","330100330000331000410010220404221040","333100333000001000410010220404221040","333122333022001000410010000404001040","000133000033041433010410040022001022","220133220033041433010410040000001000","400133000033001033012214002200401400","400133220033221033010014000000401400","400100000333001333010014000022401422","422100022333001333010014000000401400","220000221000104104330041331000330400","000022001022104104330041331000330400","000000041400100100334401331022330022","000000041422100122334401331000330000","000333001333104104000041001022000422","000333001333104104220041221000000400","004333001333100100040221401220040000","224333221333100100040001401000040000","224033221033100133040001401000040000","004033001033100133040001401022040022","000000041400100100004401221333220333","000022041422100100004401001333000333","400004001000122100422001001333004333","400224001220100100400001001333004333","400004001000100100400331221330224330","400004001022100122400331001330004330","400010010033220133220433010400040100","400010010033000133000433010422040122","000010014000220133220033410033000144","000010014000000133002233412233000144","002210412240000104000033014033000133","000010410040022104022033014033000133","040014010000004100002233012233400133","040014010000224100220033010033400133","002210412240000104000333014333000100","000010410040220104220333014333000100","000010014000022100022333410333000144","000010014022000122000333410333000144","042214012200004100003330013330400100","040014010022004122003330013330400100","402210012200333100333400010400040100","002204412210000000144100003331003330","000004410010000000144100223331223330","042200012210000040100100433301433300","040000010010022040122100433301433300","000040010010040022100122333041333400","000040012210042200100100333041333400","400000010014022400122100333001333004","402200012214000400100100333001333004","000040010010040022133122033041033400","002240012210040000133100033041033400","040000012210002240133100433001433000","040000010010000040133100433221433220","400000010014033422133122033001000004","400000010014033400133100033221000224","003304413310003322144122000001000000","001040004010334022331022330010010004","221040224010334000331000330010010004","441000330014330022331022000410010000","441000332214332200331000000410010000","331000330410330000401000042214012200","331000330410330220401220040014010000","331004332210332200001400000010410040","331004330010330022001422000010410040","001000333410333000401000042214012200","001000333410333022401022040014010000","441000333014333220001220000410010000","441000333014333000221000220410010000","001004033310033300001400002210412240","001004033310033300221400220010410040","001040004010004333001333002210012204","033300133300001441000000012214402200","033322133322001441000000010014400000","003334103334001001040000012210002240","003334103334001221040220010010000040","004333140333221001220040010010040000","004333140333001001002240012210040000","400333100333001221004220410010000004","400333100333001001004000412210002204","004330140330221331220040010010040000","004330140330001331000040012210042200","000334100334001331042200012210000040","022334122334001331040000010010000040","400000100330221331224330410010000004","422000122330001331004330410010000004","000000100000221441223300013314403300","003330013334002210102200400100041040","003330013334000010122000422100041040","400333010333000410100422000122001004","400333010333000410100400220100221004","043322013322043314100000004100001000","043300013300043314100000224100221000","004400013300003310103304000122001422","004400013300003310103304220100221400","042200012200040014100033004133001033","040022010022040014100033004133001033","402200012200033410133400033100001004","400000010000033410133422033122001004","002200012204033310133300400100041040","000000010004033310133322400122041040","004422010022033310133304000100001400","004400010000033310133304000122001422","041000400010102233012233400133000040","041000422010122033010033400133000040","001004000010100000014433022133422033","221004220010100000014433000133400033","001000000414140333010333000122000422","221000220414140333010333000100000400","001000000010103334413334220100224000","221000220010103334413334000100004000","001000000414140022010022333100333400","001000000414140000010000333122333422","001004033310133322014422000100400000","001004033310133300014400022100422000","041000403310103322013322400100000040","041000403310103300013300422100022040","001000003310103304413304000122004022","001000003310103304413304220100224000","040140001004002201012200433310033300","040140001224000221010000433310033300","400100221000224001014000333010333004","400122001022004001014000333010333004","000100001400000001413340223310223340","000122001422000001413340003310003340","224100221000403301013300003310004400","004122001022403301013300003310004400","330100331400330001410040002210002240","330100331400330001410040220010220040","400100001330004331014330002210002204","400100221330224331014330000010000004","040140001004003331013330402210002200","040140221004223331013330400010000000","004100001000403331013330220010224400","224100221000403331013330000010004400","040000331004332210332201010004000140","040000331004330010330221010224000140","330224331220334410000001010000400100","330004331000334410000001010022400122","224000221000333010333041414000000100","004000001000333010333041414022000122","000422001022433314433301010000000100","000400001000433314433301010022000122","004333001333220010220041414000000100","224333221333000010000041414000000100","000004001000224410223331013330400100","000224001220004410003331013330400100","040000001004223310223301013304000140","040220001224003310003301013304000140","220400221000403314403301013300000100","000422001022403314403301013300000100"];

/* ---------- Mini Cactpot : quelle case gratter, puis quelle ligne choisir ---------- */
// Gains en points du Gold Saucer selon la somme de la ligne (6 à 24) — ffxiv.consolegameswiki.com
const CP_PAY = { 6: 10000, 7: 36, 8: 720, 9: 360, 10: 80, 11: 252, 12: 108, 13: 72, 14: 54, 15: 180, 16: 72, 17: 180, 18: 119, 19: 36, 20: 306, 21: 1080, 22: 144, 23: 1800, 24: 3600 };
const CP_LINES = [["Top row", 0, 1, 2], ["Middle row", 3, 4, 5], ["Bottom row", 6, 7, 8], ["Left column", 0, 3, 6], ["Middle column", 1, 4, 7], ["Right column", 2, 5, 8], ["Diagonal ↘", 0, 4, 8], ["Diagonal ↙", 2, 4, 6]];
const cpEvCache = new Map(), cpBestCache = new Map();
// Gains possibles d'une ligne : somme déjà visible + « hidden » chiffres tirés parmi ceux qui restent
function cpLine(left, sum, hidden) {
  const key = left.join("") + "/" + sum + "/" + hidden;
  if (cpEvCache.has(key)) return cpEvCache.get(key);
  const pays = [];
  (function pick(from, n, s) { if (!n) return pays.push(CP_PAY[s]); for (let i = from; i <= left.length - n; i++) pick(i + 1, n - 1, s + left[i]); })(0, hidden, sum);
  const r = { avg: pays.reduce((a, b) => a + b, 0) / pays.length, min: Math.min(...pays), max: Math.max(...pays) };
  cpEvCache.set(key, r); return r;
}
const cpLeft = (cells) => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((n) => !cells.includes(n));
const cpLines = (cells) => { const left = cpLeft(cells); return CP_LINES.map(([name, ...at]) => { const seen = at.map((i) => cells[i]).filter(Boolean); return { name, at, ...cpLine(left, seen.reduce((a, b) => a + b, 0), 3 - seen.length) }; }); };
// Gain moyen en jouant au mieux jusqu'au bout, et gain moyen de chaque case à gratter
function cpSolve(cells) {
  const key = cells.join("");
  if (cpBestCache.has(key)) return cpBestCache.get(key);
  let r;
  if (cells.filter(Boolean).length >= 4) r = { ev: Math.max(...cpLines(cells).map((l) => l.avg)) };
  else {
    const left = cpLeft(cells), next = [...cells];
    const by = cells.map((c, i) => { if (c) return -1; let t = 0; for (const n of left) { next[i] = n; t += cpSolve(next).ev; } next[i] = 0; return t / left.length; });
    r = { ev: Math.max(...by), by };
  }
  cpBestCache.set(key, r); return r;
}
let cpSel = -1;
function cactpotHtml() {
  const cells = perso("cactpot").cells || Array(9).fill(0), n = cells.filter(Boolean).length, done = n === 4;
  const solved = n && !done ? cpSolve(cells) : null, lines = done ? cpLines(cells).sort((a, b) => b.avg - a.avg) : null;
  const tied = done ? lines.filter((l) => l.avg > lines[0].avg - 1e-9) : [];
  const best = (i) => solved ? solved.by[i] >= solved.ev - 1e-9 : done && lines[0].at.includes(i);
  const gil = (x) => Math.round(x).toLocaleString("en-GB");
  const sel = done || cells[cpSel] ? -1 : cpSel;
  return `<p class="muted small">${!n ? "Click the spot already revealed on your ticket, then its number." : done ? "All 4 spots are revealed: choose the golden line." : `Scratch a golden spot, click it here, then give its number. ${4 - n} spot${n < 3 ? "s" : ""} left.`}</p>
    <div class="kh-wrap"><div><div class="kh-grid cp-grid">${cells.map((c, i) => `<button data-cp="${i}" class="${best(i) ? "best" : ""} ${i === sel ? "sel" : ""}" ${done && !c ? "disabled" : ""} aria-label="Row ${Math.floor(i / 3) + 1}, column ${i % 3 + 1}${c ? ": " + c : ""}${best(i) ? ", recommended" : ""}">${c || ""}</button>`).join("")}</div>
      ${done ? "" : `<div class="cp-pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => `<button class="ghost" data-cp-n="${k}" ${sel < 0 || cells.includes(k) ? "disabled" : ""}>${k}</button>`).join("")}</div>`}</div>
    <div>${done ? `<p><b>${esc(tied.map((l) => l.name).join(" or "))}</b>: ${gil(lines[0].avg)} points on average</p>
        <table class="hs-table"><thead><tr><th>Line</th><th>Medium</th><th>From … to …</th></tr></thead><tbody>${lines.map((l) => `<tr><td>${l.name}</td><td><b class="${tied.includes(l) ? "ok-text" : ""}">${gil(l.avg)}</b></td><td class="muted">${l.min === l.max ? gil(l.min) : `${gil(l.min)} to ${gil(l.max)}`}</td></tr>`).join("")}</tbody></table>`
      : solved ? `<p>Playing at best: <b>${gil(solved.ev)}</b> points on average.</p>` : ""}
      <p><button class="ghost small" id="cpClear">New ticket</button></p></div></div>
    <p class="muted small">To correct a number, click its spot: it is cleared. You can play 3 tickets a day.</p>
    <details><summary class="muted small">Payout table</summary><div class="cp-pay small">${Object.entries(CP_PAY).map(([s, p]) => `<span>${s}: <b>${gil(p)}</b></span>`).join("")}</div></details>
    ${siteLink("https://ffxivteamcraft.com/cactpot-solver", "Teamcraft")}`;
}
function bindCactpot($root, redraw) {
  const cells = perso("cactpot").cells || Array(9).fill(0);
  const save = (c) => { persoSave("cactpot", { cells: c }); redraw(); };
  $root.querySelectorAll("[data-cp]").forEach((b) => b.addEventListener("click", () => {
    const i = +b.dataset.cp, c = [...cells]; cpSel = i;
    if (c[i]) { c[i] = 0; save(c); } else redraw();
  }));
  $root.querySelectorAll("[data-cp-n]").forEach((b) => b.addEventListener("click", () => { const c = [...cells]; c[cpSel] = +b.dataset.cpN; cpSel = -1; save(c); }));
  $root.querySelector("#cpClear").addEventListener("click", () => { cpSel = -1; save(Array(9).fill(0)); });
}
