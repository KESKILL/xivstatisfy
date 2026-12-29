/* ---------- Tous les objets du jeu : les chercher, savoir où les acheter et comment les obtenir ----------
   /data/objets/ : index.json (nom, image, catégorie, niveau, moyens), lieux.json (PNJ et cartes) et un fichier par tranche de 500 objets.
   Données relevées par FFXIV Teamcraft (licence MIT), complétées par les quêtes du jeu et FFXIV Collect. Prix en direct : Universalis. */
const OB_HOW = [[1, "Market"], [2, "NPC, for gil"], [4, "Exchange"], [8, "Crafting"], [16, "Gathering"], [32, "Fishing"], [64, "Dungeons, raids and FATEs"], [128, "Monsters"], [256, "Quests and achievements"], [512, "Retainers and voyages"], [2048, "Coffers and treasure maps"], [32768, "Relics"], [1024, "Online Store"], [4096, "Garden, desynthesis, aetherial reduction, island"]];
const OB_JOBS = { 8: "Carpenter", 9: "Blacksmith", 10: "Armorer", 11: "Goldsmith", 12: "Leatherworker", 13: "Weaver", 14: "Alchemist", 15: "Culinarian" };
const OB_NODE = ["Mineral deposit (miner)", "Rocky outcrop (miner)", "Mature tree (botanist)", "Vegetation (botanist)"];
// Monnaies : le jeu ne les range nulle part, on dit en une phrase comment les gagner
const OB_GC = "Gear and supply deliveries to your Grand Company, FATEs and company leves.", OB_HUNT = "Mark bills and hunt marks.";
const OB_MONEY = {
  1: "Quests, dungeons, roulettes, sales on the market or to a merchant.", 20: OB_GC, 21: OB_GC, 22: OB_GC, 25: "PvP matches.", 36656: "PvP series levels.", 27: OB_HUNT, 10307: OB_HUNT, 26533: OB_HUNT,
  26807: "FATEs in Shadowbringers zones and later expansions.", 28: "Dungeons, raids and roulettes from level 50.", 48: "High-level dungeons, raids and roulettes.", 49: "High-level dungeons, raids and roulettes.",
  29: "Gold Saucer mini-games, challenges and lotteries.", 33913: "Turning in crafted collectables.", 41784: "Turning in high-level crafted collectables.", 33914: "Turning in gathered or fished collectables.", 41785: "Turning in high-level gathered or fished collectables.",
  28063: "Ishgard's restoration, in the Firmament.", 45690: "Cosmic Exploration missions.", 37549: "Island Sanctuary activities.", 37550: "Island Sanctuary activities." };
const obS = { D: null, P: null, wait: null, err: "", q: "", cat: "", how: "", min: "", max: "", sort: "", n: 60, cur: 0, det: null, xiv: null, px: null, list: false, hist: [], lp: null };
const obNorm = (s) => norm(s).replace(/œ/g, "oe").replace(/[’']/g, " ").replace(/\s+/g, " ").trim();
function obLoad() {
  return obS.wait ||= Promise.all([getJson("/en/data/objets/index.json"), getJson("/en/data/objets/lieux.json")]).then(([D, P]) => {
    obS.by = new Map(); for (const x of D.i) { x.k = obNorm(x[1]); obS.by.set(x[0], x); } obS.D = D; obS.P = P;
  }).catch((e) => { obS.wait = null; throw e; });
}
const obIc = (x) => picUrl(x?.[2] || 0, true);
const obRow = (id) => obS.by.get(+id);
// Armes, outils, armures et accessoires : niveau pour s'équiper et niveau d'objet
const obGear = (c) => c <= 32 || c >= 34 && c <= 38 || c >= 40 && c <= 43 || [84, 87, 88, 89, 96, 97, 98, 99, 105, 106, 107, 108, 109, 110, 111, 113].includes(c);
const lvTxt = (x) => `Lv. ${x[5] || 1} · ilvl ${x[4]}`;
const lvHtml = (x) => x && obGear(x[3]) ? `<div class="lv-b"><span title="Level needed to equip it">Level <b>${x[5] || 1}</b></span><span title="Item level">ilvl <b>${x[4]}</b></span></div>` : "";
async function lvFill($el, id) { if (!$el) return; $el.dataset.lv = id; await obLoad().catch(() => {}); if (obS.D && $el.isConnected && $el.dataset.lv === String(id)) $el.innerHTML = lvHtml(obRow(id)); }
// Tous les mots doivent être dans le nom ; le nom exact, puis ceux qui commencent pareil, d'abord
function obFind(q, f = {}) {
  const k = obNorm(q), w = k.split(" ").filter(Boolean), out = [];
  for (const x of obS.D.i) {
    if (f.cat && x[3] !== +f.cat) continue; if (f.how ? !(x[6] & f.how) : !k && x[6] & 8192) continue;
    if (f.min && x[4] < +f.min || f.max && x[4] > +f.max) continue; if (!w.every((t) => x.k.includes(t))) continue; out.push(x);
  }
  const rk = (x) => x.k === k ? 0 : x.k.startsWith(k) ? 1 : (" " + x.k).includes(" " + k) ? 2 : 3;
  return f.sort === "ilvl" ? out.sort((a, b) => b[4] - a[4] || a[1].localeCompare(b[1], "fr")) : f.sort === "name" ? out.sort((a, b) => a[1].localeCompare(b[1], "fr")) : f.sort === "new" || !k ? out.sort((a, b) => b[0] - a[0])
    : out.map((x) => [rk(x) + (x[6] & 8192 ? 5 : 0), x]).sort((a, b) => a[0] - b[0] || a[1].k.length - b[1].k.length || b[1][4] - a[1][4]).map(([, x]) => x);
}
const obMine = () => perso("objList");
const obBadge = (f) => f & 8192 ? "No longer available" : OB_HOW.filter(([b]) => f & b).map(([, l]) => l).slice(0, 3).join(" · ") || "Unknown source";

function objetsHtml() {
  const cats = !obS.D ? [] : Object.entries(obS.D.c).filter(([, [n]]) => n).sort((a, b) => a[1][0].localeCompare(b[1][0], "fr"));
  if (!obS.D) { obLoad().then(() => obOn() && renderTab(), (e) => { obS.err = e.message; if (obOn()) renderTab(); }); return obS.err ? `<p class="error">List unavailable: ${esc(obS.err)}</p>` : `<p class="loading">Reading the game's items…</p>`; }
  const n = Object.keys(obMine()).length, sel = (id, l, o, v) => `<select id="${id}" aria-label="${l}"><option value="">${l}</option>${o.map(([k, t]) => `<option value="${k}"${String(k) === String(v) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
  return `<div class="ob"><section class="panel ob-side">
      <input type="search" id="obQ" placeholder="Name of an item" aria-label="Name of an item" value="${esc(obS.q)}" autocomplete="off">
      <div class="ob-fil">${sel("obHow", "All ways", OB_HOW, obS.how)}${sel("obCat", "All categories", cats.map(([k, [t]]) => [k, t]), obS.cat)}
        <input type="number" id="obMin" min="0" placeholder="Min. item lv." aria-label="Minimum item level" value="${esc(obS.min)}"><input type="number" id="obMax" min="0" placeholder="Max. item lv." aria-label="Maximum item level" value="${esc(obS.max)}">
        ${sel("obSort", "Automatic sorting", [["new", "Newest first"], ["ilvl", "Item level"], ["name", "Alphabetical order"]], obS.sort)}<button class="ghost small" data-ob="mine" aria-pressed="${obS.list}">My list${n ? ` (${n})` : ""}</button></div>
      <div id="obRes"></div></section>
    <section class="panel ob-main" id="obDet"></section></div>
    <p class="muted small">Sources recorded by <a href="https://ffxivteamcraft.com/" target="_blank" rel="noopener">FFXIV Teamcraft ↗</a> and <a href="https://ffxivcollect.com/" target="_blank" rel="noopener">FFXIV Collect ↗</a>, names and descriptions from the game. Market prices: <a href="https://universalis.app/" target="_blank" rel="noopener">Universalis ↗</a>, sent in by players. Some exchanges come from past events.</p>`;
}
const obOn = () => state.tab === "activities" && state.activity === "objets" && !navHub;
function obRes() {
  const $r = document.getElementById("obRes"); if (!$r) return;
  if (obS.list) { $r.innerHTML = obListHtml(); return; }
  const l = obFind(obS.q, obS), row = (x) => `<button class="m3-it${x[0] === obS.cur ? " active" : ""}" data-ob-id="${x[0]}"><img src="${obIc(x)}" alt="" loading="lazy"><span>${esc(x[1])}<small>${obGear(x[3]) ? `${lvTxt(x)} · ` : x[4] > 1 ? `ilvl ${x[4]} · ` : ""}${esc(obBadge(x[6]))}</small></span></button>`;
  $r.innerHTML = `<p class="muted small ob-n">${num(l.length)} item${l.length > 1 ? "s" : ""}</p><div class="ob-list">${l.slice(0, obS.n).map(row).join("")}${l.length > obS.n ? `<button class="ghost small" data-ob="more">See more</button>` : ""}${l.length ? "" : `<p class="muted">No item matches. Try with fewer words or remove a filter.</p>`}</div>`;
}

/* ----- Ma liste : ce qu'il me faut, et où c'est le moins cher ----- */
function obListHtml() {
  const L = Object.entries(obMine()).filter(([id]) => obRow(id)); if (!L.length) return `<p class="muted">Your list is empty. Open an item and click “Add to my list”.</p>`;
  obListPx(L.map(([id]) => +id));
  let sum = 0, miss = 0; const rows = L.map(([id, q]) => { const x = obRow(id), p = obS.lp?.r?.[id], b = p && [p.npc && [p.npc, "from an NPC"], p.w && [p.w, "on your world"], p.dc && [p.dc[0], `on ${p.dc[1]}`]].filter(Boolean).sort((a, c) => a[0] - c[0])[0]; if (b) sum += b[0] * q; else miss++;
    return `<div class="ob-mine"><button class="m3-it" data-ob-id="${id}"><img src="${obIc(x)}" alt="" loading="lazy"><span>${esc(x[1])}<small>${b ? `${gil(b[0])} ${esc(b[1])}` : obS.lp?.busy ? "Reading the price…" : esc(obBadge(x[6]))}</small></span></button><input type="number" min="1" value="${q}" data-ob-qty="${id}" aria-label="Quantity of ${esc(x[1])}"><button class="remove" data-ob-del="${id}" title="Remove" aria-label="Remove ${esc(x[1])}">×</button></div>`; }).join("");
  return `<div class="ob-list">${rows}</div>${sum ? `<p class="ob-sum">Cheapest total: <b>${gil(sum)}</b>${miss ? `<br><span class="muted small">${miss} item${miss > 1 ? "s" : ""} with no price, to get another way</span>` : ""}</p>` : ""}`;
}
async function obListPx(ids) {
  const key = state.charId + ":" + ids.join(); if (obS.lp?.key === key) return; const p = obS.lp = { key, busy: true, r: {} };
  await Promise.all(ids.map(async (id) => { const g = (await obGet(id).catch(() => null))?.g; p.r[id] = { npc: g ? Math.min(...g.map(([c, q]) => c / q)) : 0 }; }));
  try { const m = ids.filter((id) => obRow(id)[6] & 1); if (m.length) { const w = await mktWorlds(); for (let k = 0; k < m.length; k += 100) for (const r of (await getJson(`${UNI}/aggregated/${encodeURIComponent(w.home)}/${m.slice(k, k + 100).join(",")}`)).results || []) Object.assign(p.r[r.itemId], obPx(r, w)); } } catch { /* sans prix du marché, il reste les PNJ */ }
  p.busy = false; if (obS.lp === p && obOn() && obS.list) obRes();
}
function obPx(r, w) {
  const low = (s) => ["nq", "hq"].map((q) => r?.[q]?.minListing?.[s]).filter((x) => x?.price).sort((a, b) => a.price - b.price)[0], a = low("world"), b = low("dc");
  return { w: a?.price || 0, dc: b ? [b.price, w.names[b.worldId] || w.dc] : null, sold: (r?.nq?.dailySaleVelocity?.world?.quantity || 0) + (r?.hq?.dailySaleVelocity?.world?.quantity || 0) };
}

/* ----- Fiche d'un objet ----- */
const obGet = async (id) => (await getJson(`/en/data/objets/${Math.floor(id / 500)}.json`))[id];
async function obOpen(id, back) {
  id = +id; if (!obRow(id)) return; if (obS.cur && obS.cur !== id && !back) obS.hist.push(obS.cur);
  Object.assign(obS, { cur: id, det: null, xiv: null, px: null, all: {} }); document.querySelectorAll("#obRes [data-ob-id]").forEach((b) => b.classList.toggle("active", +b.dataset.obId === id));
  obDraw(); const $d = document.getElementById("obDet"); if ($d && $d.getBoundingClientRect().top < 0 || innerWidth <= 900) $d?.scrollIntoView({ behavior: "smooth", block: "start" });
  const ok = () => obS.cur === id;
  obGet(id).then((d) => { if (ok()) { obS.det = d; obDraw(); } }, (e) => { if (ok()) { obS.det = { err: e.message }; obDraw(); } });
  getJson(`${XIV}/sheet/Item/${id}?language=en&fields=Description,ModelMain,ModelSub,EquipSlotCategory@as(raw),BaseParam[].Name,BaseParamValue,DefensePhys,DefenseMag,DamagePhys,DamageMag,ClassJobCategory.Name,PriceLow,IsUntradable,CanBeHq,ItemAction.Action@as(raw),ItemAction.Data`).then((r) => { if (ok()) { obS.xiv = r.fields; obDraw(); } }, () => {});
  if (obRow(id)[6] & 1) { obS.px = { busy: true }; try { const w = await mktWorlds(), r = (await getJson(`${UNI}/aggregated/${encodeURIComponent(w.home)}/${id}`)).results?.[0]; if (ok()) obS.px = { ...obPx(r, w), home: w.home }; } catch (e) { if (ok()) obS.px = { err: e.message }; } if (ok()) obDraw(); }
}
const obLink = (id, q) => { const x = obRow(id); return x ? `<button class="ob-lk" data-ob-id="${id}"><img src="${obIc(x)}" alt="" loading="lazy">${q ? `<b>${num(q)}</b> ` : ""}${esc(x[1])}</button>` : "?"; };
const obPlace = (m, x, y, l = "") => { const z = obS.P.m[m]; return !z ? esc(l) : x ? `<button class="linkish" data-ob-map="${m}:${x}:${y}" title="See on the map">${esc(z[0])} (X: ${num(x)}, Y: ${num(y)})</button>` : esc(z[0]); };
const obNpc = (id) => { const [n, m, x, y] = obS.P.n[id] || ["NPC"]; return `<span class="ob-npc"><b>${esc(n)}</b>${m ? ` ${obPlace(m, x, y)}` : ""}</span>`; };
const obNpcs = (l) => l.length ? l.map(obNpc).join("") : `<span class="muted small">Vendor not specified</span>`;
const obSec = (k, title, rows, max = 8) => { if (!rows?.length) return ""; const all = obS.all[k]; return `<section class="ob-sec"><h3>${title}</h3><ul>${(all ? rows : rows.slice(0, max)).map((r) => `<li>${r}</li>`).join("")}</ul>${!all && rows.length > max ? `<button class="ghost small" data-ob-all="${k}">See the ${rows.length - max} others</button>` : ""}</section>`; };
const obHours = (s, d) => !s ? "" : s.length ? ` <span class="muted small">at ${s.map((h) => `${h} h`).join(" and ")} (Eorzea time)${d ? `, pendant ${Math.round(d / 60 * 10) / 10} h` : ""}</span>` : ` <span class="muted small">temporary point</span>`;
function obDraw() {
  const $d = document.getElementById("obDet"); if (!$d) return; const x = obRow(obS.cur), d = obS.det, v = obS.xiv, p = obS.px;
  if (!x) { $d.innerHTML = `<div class="ob-empty"><h2>Search for an item</h2><p>Type a name on the left, or choose a way to get it or a category. Its page says where to buy it, what to exchange for it, how to craft it or where to find it.</p></div>`; return; }
  const [id, name, , cat, il, lv, fl] = x, mine = obMine()[id], cheap = d?.g ? Math.min(...d.g.map(([c, q]) => c / q)) : 0, stats = v ? [["Physical Damage", v.DamagePhys], ["Magic Damage", v.DamageMag], ["Defense", v.DefensePhys], ["Magic Defense", v.DefenseMag], ...(v.BaseParam || []).map((b, i) => [b.fields?.Name, v.BaseParamValue?.[i]])].filter(([n, q]) => n && q > 0) : [];
  const best = [cheap && [cheap, "from an NPC"], p?.w && [p.w, `on ${p.home}'s market`], p?.dc && [p.dc[0], `on ${p.dc[1]}'s market`]].filter(Boolean).sort((a, b) => a[0] - b[0]);
  const head = `${obS.hist.length ? `<button class="gp-crumb ob-back" data-ob="back">← ${esc(obRow(obS.hist.at(-1))?.[1] || "Back")}</button>` : ""}<div class="ob-head"><div class="strat-img ob-ic" role="button" tabindex="0" title="Click to enlarge"><img src="${obIc(x)}" alt="${esc(name)}"></div><div><h2>${esc(name)}</h2>${lvHtml(x)}
      <p class="muted">${[obS.D.c[cat]?.[0], !obGear(cat) && il > 1 && `item level ${il}`, !obGear(cat) && lv > 1 && `from level ${lv}`, v?.ClassJobCategory?.fields?.Name, d?.pt && `patch ${d.pt}`].filter(Boolean).map(esc).join(" · ")}</p>
      <div class="ob-act"><button class="ghost small" data-ob="add" aria-pressed="${!!mine}">${mine ? "In my list" : "Add to my list"}</button>${fl & 1 ? `<button class="ghost small" data-ob="market">Detailed prices</button>` : ""}</div></div></div>
    ${v?.Description ? `<p class="ob-desc">${esc(v.Description.replace(/<[^>]+>/g, "").replace(/\u00AD/g, "")).replace(/\n/g, "<br>")}</p>` : ""}<div id="ob3d"></div>`, put = (h) => { $d.innerHTML = h; a3Objet(document.getElementById("ob3d"), id, name, v); };
  if (!d) { put(head + `<p class="loading">Reading…</p>`); return; } if (d.err) { put(head + `<p class="error">${esc(d.err)}</p>`); return; }
  const buy = best.length ? `<p class="ob-best">Cheapest: <b>${gil(best[0][0])}</b> ${esc(best[0][1])}</p>` : "", u = d.u || {};
  const mk = !(fl & 1) ? "" : `<section class="ob-sec"><h3>On the market</h3>${!p || p.busy ? `<p class="loading small">Reading prices…</p>` : p.err ? `<p class="muted">Prices unavailable: ${esc(p.err)}</p>` : `<ul><li>${p.w ? `<b>${gil(p.w)}</b> on ${esc(p.home)}` : `No listing on ${esc(p.home)}`}</li>${p.dc ? `<li><b>${gil(p.dc[0])}</b> on ${esc(p.dc[1])}, the cheapest on your data center</li>` : ""}<li class="muted">${p.sold ? `${dvSold(p.sold)} sold${p.sold >= 2 ? "s" : ""} per day on ${esc(p.home)}` : `No recent sale on ${esc(p.home)}`}</li></ul>`}</section>`;
  const craft = (d.c || []).map(([j, l, st, y, ing, book]) => `<b>${OB_JOBS[j] || "Crafter"}</b> level ${l}${st ? " " + "★".repeat(st) : ""}${y > 1 ? `, ${y} per craft` : ""}<div class="ob-ing">${ing.map(([i, q]) => obLink(i, q)).join("")}</div>${book ? `<span class="muted small">Needs the book ${obLink(book)}</span>` : ""}`);
  const inst = (d.i || []).map(esc), known = Object.keys(d).some((k) => !["u", "en", "pt", "lv"].includes(k)), money = OB_MONEY[id];
  const how = [
    money ? obSec("mo", "How to earn some", [esc(money)]) : "",
    obSec("g", "To buy from an NPC", d.g?.sort((a, b) => a[0] / a[1] - b[0] / b[1]).map(([c, q, n]) => `<b>${gil(c)}</b>${q > 1 ? ` per ${q}` : ""}${obNpcs(n)}`), 4), mk,
    obSec("t", "To exchange", d.t?.map(([c, q, n, hq, rank]) => `<div class="ob-ing">${c.map(([i, a]) => obLink(i, a)).join("")}</div>${q > 1 || hq ? `<span class="muted small">${[q > 1 && `for ${q}`, hq && "in high quality"].filter(Boolean).join(", ")}</span>` : ""}${rank ? `<span class="muted small">Grand Company rank ${rank} required</span>` : ""}${obNpcs(n)}`), 5),
    obSec("c", "To craft", craft, 4),
    obSec("h", "To gather", d.h?.map(([t, l, m, X, Y, s, du, fo, z]) => `<b>${OB_NODE[t]}</b> level ${l}${z ? `, ${esc(z)}` : ""}${m ? `: ${obPlace(m, X, Y)}` : ""}${obHours(s, du)}${fo && obRow(fo) ? `<br><span class="muted small">Requires ${obLink(fo)}</span>` : ""}`), 6),
    obSec("f", "To fish", d.f?.sort((a, b) => !!b[5] - !!a[5]).map(([n, l, m, X, Y, b]) => `<b>${esc(n)}</b> level ${l}${m ? `: ${obPlace(m, X, Y)}` : ""}${b ? ` with ${obLink(b)}` : ""}`), 6),
    obSec("p", "To spearfish", d.p?.map(([n, l, m, X, Y]) => `<b>${esc(n || "Shoal of fish")}</b> level ${l}${m ? `: ${obPlace(m, X, Y)}` : ""}`)),
    obSec("i", "In a dungeon, trial or raid", inst), obSec("a", "In a FATE or critical encounter", d.a?.map(esc)),
    obSec("d", "From a monster", d.d?.map(([n, m, X, Y, l]) => `<b>${esc(n)}</b>${l ? ` level ${l}` : ""}${m ? `: ${obPlace(m, X, Y)}` : ""}`), 6),
    obSec("l", "In a coffer or treasure map", d.l?.map((i) => obLink(i))), obSec("q", "Quest reward", d.q?.map(([n, l, z, o]) => `<b>${esc(n)}</b>${l ? ` level ${l}` : ""}${z ? `, ${esc(z)}` : ""}${o ? ` <span class="muted small">your choice</span>` : ""}`), 6), obSec("w", "Achievement reward", d.w?.map(esc)),
    obSec("k", "Relic weapon or tool", d.k?.map((t) => `${esc(t)}: the steps are in <button class="linkish" data-ob="relic">Collections → Relics</button>`)),
    obSec("x", "According to FFXIV Collect", d.x?.map(([t, s]) => `<b>${esc(t)}</b>: ${esc(s)}`)),
    obSec("r", "With a retainer", d.r?.map((r) => typeof r === "string" ? esc(r) : `Level ${r[0]} venture, ${r[1]} to ${r[2]} per trip`)), obSec("v", "With free company voyages", d.v?.map(([t, n]) => `${t ? "Submarine" : "Airship"}: ${esc(n)}`)),
    obSec("s", "By desynthesis", d.s?.map((i) => obLink(i))), obSec("e", "By aetherial reduction", d.e?.map((i) => obLink(i))), obSec("j", "In a garden", d.j?.map((i) => `By planting ${obLink(i)}`)),
    obSec("n", "On your Island Sanctuary", d.n?.map((n) => typeof n[0] === "string" ? `Animal: ${esc(n[0])}` : `To pick up around X: ${num(n[0])}, Y: ${num(n[1])}`)), obSec("m", "In the online store", d.m?.map(() => `For real money, on the <a href="https://store.finalfantasyxiv.com/" target="_blank" rel="noopener">Square Enix store ↗</a>`))].join("");
  const none = known || money || fl & 1 ? "" : `<p class="notice">${fl & 8192 ? "This item is no longer available in game." : obS.D.c[cat]?.[0] === "Ensembles" ? "It is a complete outfit: it forms in your glamour dresser when you gather its pieces there. Search for them one by one here." : "No known source in the data. It may be an event or quest item, or an upgrade of another item."} <a href="https://ffxiv.consolegameswiki.com/mediawiki/index.php?search=${encodeURIComponent(d.en)}" target="_blank" rel="noopener">Search on the wiki ↗</a></p>`;
  const uses = [obSec("uc", "Used to craft", u.c?.map((i) => obLink(i)), 12), obSec("ut", `Exchanged for${u.tn ? ` (${num(u.tn)} items, the first 300)` : ""}`, u.t?.map((i) => obLink(i)), 12), obSec("ul", "May contain", u.l?.map((i) => obLink(i)), 12), obSec("uq", "Required in a quest", u.q?.map(esc)), obSec("us", "Gives by desynthesis", u.s?.map((i) => obLink(i))), obSec("ue", "Gives by aetherial reduction", u.e?.map((i) => obLink(i))), d.lv ? obSec("lv", "Levequests", [`Required in ${d.lv} crafting leve${d.lv > 1 ? "s" : ""}`]) : ""].join("");
  put(`${head}${fl & 8192 && known ? `<p class="notice">This item is no longer available in game: its sources are old.</p>` : ""}${none}${how || buy ? `<h2 class="gd-h">How to get it</h2>${buy}<div class="ob-secs">${how}</div>` : ""}${uses ? `<h2 class="gd-h">What it is for</h2><div class="ob-secs ob-use">${uses}</div>` : ""}${stats.length || v?.PriceLow ? `<h2 class="gd-h">Attributes</h2><dl class="ob-st">${stats.map(([n, q]) => `<div><dt>${esc(n)}</dt><dd>${num(q)}</dd></div>`).join("")}${v?.PriceLow ? `<div><dt>Resale to an NPC</dt><dd>${gil(v.PriceLow)}</dd></div>` : ""}<div><dt>Tradeable</dt><dd>${v?.IsUntradable ? "no" : "yes"}</dd></div></dl>` : ""}`);
}
// Carte avec un repère, et l'éthérite la plus proche
function obMap(m, x, y) {
  const [n, path, size, ae] = obS.P.m[m], c = size / 100, at = (v) => Math.min(100, Math.max(0, (v - 1) * c / 41 * 100)), near = [...ae].sort((a, b) => Math.hypot(a[1] - x, a[2] - y) - Math.hypot(b[1] - x, b[2] - y))[0];
  const f = document.createElement("div"); f.className = "strat-img ob-map"; f.innerHTML = `<img src="${XIV}/asset/map/${esc(path)}" alt="Map: ${esc(n)}"><i style="left:${at(x)}%;top:${at(y)}%"></i><span>${esc(n)} (X: ${num(x)}, Y: ${num(y)})${near ? `<br>Closest aetheryte: ${esc(near[0])}` : ""}</span>`;
  openLightbox(f);
}
// Ouvrir la fiche d'un objet depuis une autre page
async function openObjet(id) { state.tab = "activities"; state.activity = "objets"; render(); scrollTo(0, 0); await obLoad(); obS.list = false; if (obS.cur !== +id) { obS.q = obRow(id)?.[1] || ""; obS.cat = obS.how = obS.min = obS.max = ""; } renderTab(); obOpen(id); }
// Les objets dans la recherche du haut
async function searchObjets(q) { if (obNorm(q).length < 3) return []; await obLoad().catch(() => {}); return obS.D ? obFind(q).slice(0, 6).map((x) => ({ kind: "objet", label: x[1], sub: `Item · ${obBadge(x[6])}`, icon: obIc(x), id: x[0] })) : []; }

function bindObjets($tab) {
  if (!obS.D) return; obRes(); if (obS.cur && !obS.det) { const c = obS.cur; obS.cur = 0; obOpen(c, true); } else obDraw();
  let t; const on = (id, k, ev = "change") => document.getElementById(id)?.addEventListener(ev, (e) => { clearTimeout(t); t = setTimeout(() => { obS[k] = e.target.value; obS.n = 60; obS.list = false; $tab.querySelector("[data-ob=mine]")?.setAttribute("aria-pressed", "false"); obRes(); }, ev === "input" ? 150 : 0); });
  on("obQ", "q", "input"); on("obHow", "how"); on("obCat", "cat"); on("obMin", "min", "input"); on("obMax", "max", "input"); on("obSort", "sort");
  const count = () => { const n = Object.keys(obMine()).length, b = $tab.querySelector("[data-ob=mine]"); if (b) b.textContent = `My list${n ? ` (${n})` : ""}`; };
  const $o = $tab.querySelector(".ob");
  $o.addEventListener("change", (e) => { const id = e.target.dataset.obQty; if (!id) return; const l = obMine(); l[id] = Math.max(1, Math.floor(+e.target.value) || 1); persoSave("objList", l); obRes(); });
  $o.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches(".ob-ic")) { e.preventDefault(); openLightbox(e.target); } });
  $o.addEventListener("click", (e) => {
    const fig = e.target.closest(".ob-ic"); if (fig) return openLightbox(fig); const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.obId) return obOpen(d.obId); if (d.obMap) return obMap(...d.obMap.split(":").map(Number)); if (d.obAll) { obS.all[d.obAll] = true; return obDraw(); }
    if (d.obDel) { const l = obMine(); delete l[d.obDel]; persoSave("objList", l); count(); obRes(); return obDraw(); }
    if (d.ob === "more") { const s = $o.querySelector(".ob-list").scrollTop; obS.n += 100; obRes(); $o.querySelector(".ob-list").scrollTop = s; }
    if (d.ob === "mine") { obS.list = !obS.list; b.setAttribute("aria-pressed", obS.list); obRes(); }
    if (d.ob === "back") { const id = obS.hist.pop(); obOpen(id, true); }
    if (d.ob === "add") { const l = obMine(); l[obS.cur] ? delete l[obS.cur] : (l[obS.cur] = 1); persoSave("objList", l); count(); if (obS.list) obRes(); obDraw(); }
    if (d.ob === "market") openMarket(obS.cur, obRow(obS.cur)[1], String(obRow(obS.cur)[2]).padStart(6, "0"));
    if (d.ob === "relic") guideGo("coll:relics");
  });
}
