/* ---------- Tous les objets du jeu : les chercher, savoir où les acheter et comment les obtenir ----------
   /data/objets/ : index.json (nom, image, catégorie, niveau, moyens), lieux.json (PNJ et cartes) et un fichier par tranche de 500 objets.
   Données relevées par FFXIV Teamcraft (licence MIT), complétées par les quêtes du jeu et FFXIV Collect. Prix en direct : Universalis. */
const OB_HOW = [[1, "Marché"], [2, "PNJ, contre des gils"], [4, "Échange"], [8, "Artisanat"], [16, "Récolte"], [32, "Pêche"], [64, "Donjons, raids et ALEA"], [128, "Monstres"], [256, "Quêtes et hauts faits"], [512, "Servants et expéditions"], [2048, "Coffres et cartes au trésor"], [32768, "Reliques"], [1024, "Boutique en ligne"], [4096, "Potager, désynthèse, affinage, île"]];
const OB_JOBS = { 8: "Menuisier", 9: "Forgeron", 10: "Armurier", 11: "Orfèvre", 12: "Tanneur", 13: "Couturier", 14: "Alchimiste", 15: "Cuisinier" };
const OB_NODE = ["Filon (mineur)", "Rocher (mineur)", "Arbre (botaniste)", "Végétation (botaniste)"];
// Monnaies : le jeu ne les range nulle part, on dit en une phrase comment les gagner
const OB_GC = "Remises d'équipement et de fournitures à ta grande compagnie, ALEA et mandats de compagnie.", OB_HUNT = "Contrats de chasse et monstres recherchés.";
const OB_MONEY = {
  1: "Quêtes, donjons, roulettes, ventes au marché ou à un marchand.", 20: OB_GC, 21: OB_GC, 22: OB_GC, 25: "Matchs de JcJ.", 36656: "Niveaux de série en JcJ.", 27: OB_HUNT, 10307: OB_HUNT, 26533: OB_HUNT,
  26807: "ALEA des zones de Shadowbringers et des extensions suivantes.", 28: "Donjons, raids et roulettes à partir du niveau 50.", 48: "Donjons, raids et roulettes de haut niveau.", 49: "Donjons, raids et roulettes de haut niveau.",
  29: "Mini-jeux, défis et loteries du Gold Saucer.", 33913: "Remise d'objets de collection fabriqués.", 41784: "Remise d'objets de collection fabriqués de haut niveau.", 33914: "Remise d'objets de collection récoltés ou pêchés.", 41785: "Remise d'objets de collection récoltés ou pêchés de haut niveau.",
  28063: "Restauration d'Ishgard, à Azurée.", 45690: "Missions de l'exploration cosmique.", 37549: "Activités de ta félicité insulaire.", 37550: "Activités de ta félicité insulaire." };
const obS = { D: null, P: null, wait: null, err: "", q: "", cat: "", how: "", min: "", max: "", sort: "", n: 60, cur: 0, det: null, xiv: null, px: null, list: false, hist: [], lp: null };
const obNorm = (s) => norm(s).replace(/œ/g, "oe").replace(/[’']/g, " ").replace(/\s+/g, " ").trim();
function obLoad() {
  return obS.wait ||= Promise.all([getJson("/data/objets/index.json"), getJson("/data/objets/lieux.json")]).then(([D, P]) => {
    obS.by = new Map(); for (const x of D.i) { x.k = obNorm(x[1]); obS.by.set(x[0], x); } obS.D = D; obS.P = P;
  }).catch((e) => { obS.wait = null; throw e; });
}
const obIc = (x) => picUrl(x?.[2] || 0, true);
const obRow = (id) => obS.by.get(+id);
// Armes, outils, armures et accessoires : niveau pour s'équiper et niveau d'objet
const obGear = (c) => c <= 32 || c >= 34 && c <= 38 || c >= 40 && c <= 43 || [84, 87, 88, 89, 96, 97, 98, 99, 105, 106, 107, 108, 109, 110, 111, 113].includes(c);
const lvTxt = (x) => `Niv. ${x[5] || 1} · ilvl ${x[4]}`;
const lvHtml = (x) => x && obGear(x[3]) ? `<div class="lv-b"><span title="Niveau demandé pour s'équiper">Niveau <b>${x[5] || 1}</b></span><span title="Niveau d'objet">ilvl <b>${x[4]}</b></span></div>` : "";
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
const obBadge = (f) => f & 8192 ? "Plus disponible" : OB_HOW.filter(([b]) => f & b).map(([, l]) => l).slice(0, 3).join(" · ") || "Source inconnue";

function objetsHtml() {
  const cats = !obS.D ? [] : Object.entries(obS.D.c).filter(([, [n]]) => n).sort((a, b) => a[1][0].localeCompare(b[1][0], "fr"));
  if (!obS.D) { obLoad().then(() => obOn() && renderTab(), (e) => { obS.err = e.message; if (obOn()) renderTab(); }); return obS.err ? `<p class="error">Liste indisponible : ${esc(obS.err)}</p>` : `<p class="loading">Lecture des objets du jeu…</p>`; }
  const n = Object.keys(obMine()).length, sel = (id, l, o, v) => `<select id="${id}" aria-label="${l}"><option value="">${l}</option>${o.map(([k, t]) => `<option value="${k}"${String(k) === String(v) ? " selected" : ""}>${esc(t)}</option>`).join("")}</select>`;
  return `<div class="ob"><section class="panel ob-side">
      <input type="search" id="obQ" placeholder="Nom d'un objet" aria-label="Nom d'un objet" value="${esc(obS.q)}" autocomplete="off">
      <div class="ob-fil">${sel("obHow", "Tous les moyens", OB_HOW, obS.how)}${sel("obCat", "Toutes les catégories", cats.map(([k, [t]]) => [k, t]), obS.cat)}
        <input type="number" id="obMin" min="0" placeholder="Niv. objet min" aria-label="Niveau d'objet minimum" value="${esc(obS.min)}"><input type="number" id="obMax" min="0" placeholder="Niv. objet max" aria-label="Niveau d'objet maximum" value="${esc(obS.max)}">
        ${sel("obSort", "Tri automatique", [["new", "Les plus récents"], ["ilvl", "Niveau d'objet"], ["name", "Ordre alphabétique"]], obS.sort)}<button class="ghost small" data-ob="mine" aria-pressed="${obS.list}">Ma liste${n ? ` (${n})` : ""}</button></div>
      <div id="obRes"></div></section>
    <section class="panel ob-main" id="obDet"></section></div>
    <p class="muted small">Sources relevées par <a href="https://ffxivteamcraft.com/" target="_blank" rel="noopener">FFXIV Teamcraft ↗</a> et <a href="https://ffxivcollect.com/" target="_blank" rel="noopener">FFXIV Collect ↗</a>, noms et descriptions du jeu. Prix du marché : <a href="https://universalis.app/" target="_blank" rel="noopener">Universalis ↗</a>, remontés par les joueurs. Certains échanges viennent d'évènements terminés.</p>`;
}
const obOn = () => state.tab === "activities" && state.activity === "objets" && !navHub;
function obRes() {
  const $r = document.getElementById("obRes"); if (!$r) return;
  if (obS.list) { $r.innerHTML = obListHtml(); return; }
  const l = obFind(obS.q, obS), row = (x) => `<button class="m3-it${x[0] === obS.cur ? " active" : ""}" data-ob-id="${x[0]}"><img src="${obIc(x)}" alt="" loading="lazy"><span>${esc(x[1])}<small>${obGear(x[3]) ? `${lvTxt(x)} · ` : x[4] > 1 ? `ilvl ${x[4]} · ` : ""}${esc(obBadge(x[6]))}</small></span></button>`;
  $r.innerHTML = `<p class="muted small ob-n">${num(l.length)} objet${l.length > 1 ? "s" : ""}</p><div class="ob-list">${l.slice(0, obS.n).map(row).join("")}${l.length > obS.n ? `<button class="ghost small" data-ob="more">Voir la suite</button>` : ""}${l.length ? "" : `<p class="muted">Aucun objet ne correspond. Essaie avec moins de mots ou retire un filtre.</p>`}</div>`;
}

/* ----- Ma liste : ce qu'il me faut, et où c'est le moins cher ----- */
function obListHtml() {
  const L = Object.entries(obMine()).filter(([id]) => obRow(id)); if (!L.length) return `<p class="muted">Ta liste est vide. Ouvre un objet et clique sur « Ajouter à ma liste ».</p>`;
  obListPx(L.map(([id]) => +id));
  let sum = 0, miss = 0; const rows = L.map(([id, q]) => { const x = obRow(id), p = obS.lp?.r?.[id], b = p && [p.npc && [p.npc, "chez un PNJ"], p.w && [p.w, "sur ton monde"], p.dc && [p.dc[0], `sur ${p.dc[1]}`]].filter(Boolean).sort((a, c) => a[0] - c[0])[0]; if (b) sum += b[0] * q; else miss++;
    return `<div class="ob-mine"><button class="m3-it" data-ob-id="${id}"><img src="${obIc(x)}" alt="" loading="lazy"><span>${esc(x[1])}<small>${b ? `${gil(b[0])} ${esc(b[1])}` : obS.lp?.busy ? "Lecture du prix…" : esc(obBadge(x[6]))}</small></span></button><input type="number" min="1" value="${q}" data-ob-qty="${id}" aria-label="Quantité de ${esc(x[1])}"><button class="remove" data-ob-del="${id}" title="Retirer" aria-label="Retirer ${esc(x[1])}">×</button></div>`; }).join("");
  return `<div class="ob-list">${rows}</div>${sum ? `<p class="ob-sum">Total au moins cher : <b>${gil(sum)}</b>${miss ? `<br><span class="muted small">${miss} objet${miss > 1 ? "s" : ""} sans prix, à obtenir autrement</span>` : ""}</p>` : ""}`;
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
const obGet = async (id) => (await getJson(`/data/objets/${Math.floor(id / 500)}.json`))[id];
async function obOpen(id, back) {
  id = +id; if (!obRow(id)) return; if (obS.cur && obS.cur !== id && !back) obS.hist.push(obS.cur);
  Object.assign(obS, { cur: id, det: null, xiv: null, px: null, all: {} }); document.querySelectorAll("#obRes [data-ob-id]").forEach((b) => b.classList.toggle("active", +b.dataset.obId === id));
  obDraw(); const $d = document.getElementById("obDet"); if ($d && $d.getBoundingClientRect().top < 0 || innerWidth <= 900) $d?.scrollIntoView({ behavior: "smooth", block: "start" });
  const ok = () => obS.cur === id;
  obGet(id).then((d) => { if (ok()) { obS.det = d; obDraw(); } }, (e) => { if (ok()) { obS.det = { err: e.message }; obDraw(); } });
  getJson(`${XIV}/sheet/Item/${id}?language=fr&fields=Description,ModelMain,ModelSub,EquipSlotCategory@as(raw),BaseParam[].Name,BaseParamValue,DefensePhys,DefenseMag,DamagePhys,DamageMag,ClassJobCategory.Name,PriceLow,IsUntradable,CanBeHq,ItemAction.Action@as(raw),ItemAction.Data`).then((r) => { if (ok()) { obS.xiv = r.fields; obDraw(); } }, () => {});
  if (obRow(id)[6] & 1) { obS.px = { busy: true }; try { const w = await mktWorlds(), r = (await getJson(`${UNI}/aggregated/${encodeURIComponent(w.home)}/${id}`)).results?.[0]; if (ok()) obS.px = { ...obPx(r, w), home: w.home }; } catch (e) { if (ok()) obS.px = { err: e.message }; } if (ok()) obDraw(); }
}
const obLink = (id, q) => { const x = obRow(id); return x ? `<button class="ob-lk" data-ob-id="${id}"><img src="${obIc(x)}" alt="" loading="lazy">${q ? `<b>${num(q)}</b> ` : ""}${esc(x[1])}</button>` : "?"; };
const obPlace = (m, x, y, l = "") => { const z = obS.P.m[m]; return !z ? esc(l) : x ? `<button class="linkish" data-ob-map="${m}:${x}:${y}" title="Voir sur la carte">${esc(z[0])} (X: ${num(x)}, Y: ${num(y)})</button>` : esc(z[0]); };
const obNpc = (id) => { const [n, m, x, y] = obS.P.n[id] || ["PNJ"]; return `<span class="ob-npc"><b>${esc(n)}</b>${m ? ` ${obPlace(m, x, y)}` : ""}</span>`; };
const obNpcs = (l) => l.length ? l.map(obNpc).join("") : `<span class="muted small">Vendeur non précisé</span>`;
const obSec = (k, title, rows, max = 8) => { if (!rows?.length) return ""; const all = obS.all[k]; return `<section class="ob-sec"><h3>${title}</h3><ul>${(all ? rows : rows.slice(0, max)).map((r) => `<li>${r}</li>`).join("")}</ul>${!all && rows.length > max ? `<button class="ghost small" data-ob-all="${k}">Voir les ${rows.length - max} autres</button>` : ""}</section>`; };
const obHours = (s, d) => !s ? "" : s.length ? ` <span class="muted small">à ${s.map((h) => `${h} h`).join(" et ")} (heure d'Éorzéa)${d ? `, pendant ${Math.round(d / 60 * 10) / 10} h`.replace(".", ",") : ""}</span>` : ` <span class="muted small">point temporaire</span>`;
function obDraw() {
  const $d = document.getElementById("obDet"); if (!$d) return; const x = obRow(obS.cur), d = obS.det, v = obS.xiv, p = obS.px;
  if (!x) { $d.innerHTML = `<div class="ob-empty"><h2>Cherche un objet</h2><p>Tape un nom à gauche, ou choisis un moyen de l'obtenir ou une catégorie. Sa fiche dit où l'acheter, contre quoi l'échanger, comment le fabriquer ou où le trouver.</p></div>`; return; }
  const [id, name, , cat, il, lv, fl] = x, mine = obMine()[id], cheap = d?.g ? Math.min(...d.g.map(([c, q]) => c / q)) : 0, stats = v ? [["Dégâts physiques", v.DamagePhys], ["Dégâts magiques", v.DamageMag], ["Défense", v.DefensePhys], ["Défense magique", v.DefenseMag], ...(v.BaseParam || []).map((b, i) => [b.fields?.Name, v.BaseParamValue?.[i]])].filter(([n, q]) => n && q > 0) : [];
  const best = [cheap && [cheap, "chez un PNJ"], p?.w && [p.w, `au marché de ${p.home}`], p?.dc && [p.dc[0], `au marché de ${p.dc[1]}`]].filter(Boolean).sort((a, b) => a[0] - b[0]);
  const head = `${obS.hist.length ? `<button class="gp-crumb ob-back" data-ob="back">← ${esc(obRow(obS.hist.at(-1))?.[1] || "Retour")}</button>` : ""}<div class="ob-head"><div class="strat-img ob-ic" role="button" tabindex="0" title="Cliquer pour agrandir"><img src="${obIc(x)}" alt="${esc(name)}"></div><div><h2>${esc(name)}</h2>${lvHtml(x)}
      <p class="muted">${[obS.D.c[cat]?.[0], !obGear(cat) && il > 1 && `niveau d'objet ${il}`, !obGear(cat) && lv > 1 && `à partir du niveau ${lv}`, v?.ClassJobCategory?.fields?.Name, d?.pt && `patch ${d.pt}`].filter(Boolean).map(esc).join(" · ")}</p>
      <div class="ob-act"><button class="ghost small" data-ob="add" aria-pressed="${!!mine}">${mine ? "Dans ma liste" : "Ajouter à ma liste"}</button>${fl & 1 ? `<button class="ghost small" data-ob="market">Prix détaillés</button>` : ""}</div></div></div>
    ${v?.Description ? `<p class="ob-desc">${esc(v.Description.replace(/<[^>]+>/g, "").replace(/\u00AD/g, "")).replace(/\n/g, "<br>")}</p>` : ""}<div id="ob3d"></div>`, put = (h) => { $d.innerHTML = h; a3Objet(document.getElementById("ob3d"), id, name, v); };
  if (!d) { put(head + `<p class="loading">Lecture…</p>`); return; } if (d.err) { put(head + `<p class="error">${esc(d.err)}</p>`); return; }
  const buy = best.length ? `<p class="ob-best">Le moins cher : <b>${gil(best[0][0])}</b> ${esc(best[0][1])}</p>` : "", u = d.u || {};
  const mk = !(fl & 1) ? "" : `<section class="ob-sec"><h3>Au marché</h3>${!p || p.busy ? `<p class="loading small">Lecture des prix…</p>` : p.err ? `<p class="muted">Prix indisponibles : ${esc(p.err)}</p>` : `<ul><li>${p.w ? `<b>${gil(p.w)}</b> sur ${esc(p.home)}` : `Aucune offre sur ${esc(p.home)}`}</li>${p.dc ? `<li><b>${gil(p.dc[0])}</b> sur ${esc(p.dc[1])}, le moins cher de ton centre de données</li>` : ""}<li class="muted">${p.sold ? `${dvSold(p.sold)} vendu${p.sold >= 2 ? "s" : ""} par jour sur ${esc(p.home)}` : `Pas de vente récente sur ${esc(p.home)}`}</li></ul>`}</section>`;
  const craft = (d.c || []).map(([j, l, st, y, ing, book]) => `<b>${OB_JOBS[j] || "Artisan"}</b> niveau ${l}${st ? " " + "★".repeat(st) : ""}${y > 1 ? `, ${y} par fabrication` : ""}<div class="ob-ing">${ing.map(([i, q]) => obLink(i, q)).join("")}</div>${book ? `<span class="muted small">Demande le livre ${obLink(book)}</span>` : ""}`);
  const inst = (d.i || []).map(esc), known = Object.keys(d).some((k) => !["u", "en", "pt", "lv"].includes(k)), money = OB_MONEY[id];
  const how = [
    money ? obSec("mo", "Comment en gagner", [esc(money)]) : "",
    obSec("g", "À acheter à un PNJ", d.g?.sort((a, b) => a[0] / a[1] - b[0] / b[1]).map(([c, q, n]) => `<b>${gil(c)}</b>${q > 1 ? ` les ${q}` : ""}${obNpcs(n)}`), 4), mk,
    obSec("t", "À échanger", d.t?.map(([c, q, n, hq, rank]) => `<div class="ob-ing">${c.map(([i, a]) => obLink(i, a)).join("")}</div>${q > 1 || hq ? `<span class="muted small">${[q > 1 && `pour ${q}`, hq && "en haute qualité"].filter(Boolean).join(", ")}</span>` : ""}${rank ? `<span class="muted small">Grade ${rank} de grande compagnie demandé</span>` : ""}${obNpcs(n)}`), 5),
    obSec("c", "À fabriquer", craft, 4),
    obSec("h", "À récolter", d.h?.map(([t, l, m, X, Y, s, du, fo, z]) => `<b>${OB_NODE[t]}</b> niveau ${l}${z ? `, ${esc(z)}` : ""}${m ? ` : ${obPlace(m, X, Y)}` : ""}${obHours(s, du)}${fo && obRow(fo) ? `<br><span class="muted small">Demande ${obLink(fo)}</span>` : ""}`), 6),
    obSec("f", "À pêcher", d.f?.sort((a, b) => !!b[5] - !!a[5]).map(([n, l, m, X, Y, b]) => `<b>${esc(n)}</b> niveau ${l}${m ? ` : ${obPlace(m, X, Y)}` : ""}${b ? ` avec ${obLink(b)}` : ""}`), 6),
    obSec("p", "À pêcher au harpon", d.p?.map(([n, l, m, X, Y]) => `<b>${esc(n || "Banc de poissons")}</b> niveau ${l}${m ? ` : ${obPlace(m, X, Y)}` : ""}`)),
    obSec("i", "Dans un donjon, un défi ou un raid", inst), obSec("a", "Dans un ALEA ou un affrontement critique", d.a?.map(esc)),
    obSec("d", "Sur un monstre", d.d?.map(([n, m, X, Y, l]) => `<b>${esc(n)}</b>${l ? ` niveau ${l}` : ""}${m ? ` : ${obPlace(m, X, Y)}` : ""}`), 6),
    obSec("l", "Dans un coffre ou une carte au trésor", d.l?.map((i) => obLink(i))), obSec("q", "Récompense de quête", d.q?.map(([n, l, z, o]) => `<b>${esc(n)}</b>${l ? ` niveau ${l}` : ""}${z ? `, ${esc(z)}` : ""}${o ? ` <span class="muted small">au choix</span>` : ""}`), 6), obSec("w", "Récompense de haut fait", d.w?.map(esc)),
    obSec("k", "Arme ou outil relique", d.k?.map((t) => `${esc(t)} : les étapes sont dans <button class="linkish" data-ob="relic">Collections → Reliques</button>`)),
    obSec("x", "D'après FFXIV Collect", d.x?.map(([t, s]) => `<b>${esc(t)}</b> : ${esc(s)}`)),
    obSec("r", "Avec un servant", d.r?.map((r) => typeof r === "string" ? esc(r) : `Tâche de niveau ${r[0]}, de ${r[1]} à ${r[2]} par voyage`)), obSec("v", "Avec les expéditions de compagnie libre", d.v?.map(([t, n]) => `${t ? "Sous-marin" : "Aéronef"} : ${esc(n)}`)),
    obSec("s", "En désynthétisant", d.s?.map((i) => obLink(i))), obSec("e", "Par affinage éthéré", d.e?.map((i) => obLink(i))), obSec("j", "Dans un potager", d.j?.map((i) => `En plantant ${obLink(i)}`)),
    obSec("n", "Sur ta félicité insulaire", d.n?.map((n) => typeof n[0] === "string" ? `Animal : ${esc(n[0])}` : `À ramasser vers X: ${num(n[0])}, Y: ${num(n[1])}`)), obSec("m", "Dans la boutique en ligne", d.m?.map(() => `En argent réel, sur la <a href="https://store.finalfantasyxiv.com/" target="_blank" rel="noopener">boutique de Square Enix ↗</a>`))].join("");
  const none = known || money || fl & 1 ? "" : `<p class="notice">${fl & 8192 ? "Cet objet n'est plus disponible en jeu." : obS.D.c[cat]?.[0] === "Ensembles" ? "C'est une tenue complète : elle se forme dans ta commode à mirages quand tu y réunis ses pièces. Cherche-les une par une ici." : "Aucune source connue dans les données. Ce peut être un objet d'évènement, de quête, ou une amélioration d'un autre objet."} <a href="https://ffxiv.consolegameswiki.com/mediawiki/index.php?search=${encodeURIComponent(d.en)}" target="_blank" rel="noopener">Chercher sur le wiki, en anglais ↗</a></p>`;
  const uses = [obSec("uc", "Sert à fabriquer", u.c?.map((i) => obLink(i)), 12), obSec("ut", `S'échange contre${u.tn ? ` (${num(u.tn)} objets, les 300 premiers)` : ""}`, u.t?.map((i) => obLink(i)), 12), obSec("ul", "Peut contenir", u.l?.map((i) => obLink(i)), 12), obSec("uq", "Demandé dans une quête", u.q?.map(esc)), obSec("us", "Donne par désynthèse", u.s?.map((i) => obLink(i))), obSec("ue", "Donne par affinage éthéré", u.e?.map((i) => obLink(i))), d.lv ? obSec("lv", "Mandats", [`Demandé dans ${d.lv} mandat${d.lv > 1 ? "s" : ""} d'artisan`]) : ""].join("");
  put(`${head}${fl & 8192 && known ? `<p class="notice">Cet objet n'est plus disponible en jeu : ses sources sont anciennes.</p>` : ""}${none}${how || buy ? `<h2 class="gd-h">Comment l'obtenir</h2>${buy}<div class="ob-secs">${how}</div>` : ""}${uses ? `<h2 class="gd-h">À quoi il sert</h2><div class="ob-secs ob-use">${uses}</div>` : ""}${stats.length || v?.PriceLow ? `<h2 class="gd-h">Caractéristiques</h2><dl class="ob-st">${stats.map(([n, q]) => `<div><dt>${esc(n)}</dt><dd>${num(q)}</dd></div>`).join("")}${v?.PriceLow ? `<div><dt>Revente à un PNJ</dt><dd>${gil(v.PriceLow)}</dd></div>` : ""}<div><dt>Échangeable</dt><dd>${v?.IsUntradable ? "non" : "oui"}</dd></div></dl>` : ""}`);
}
// Carte avec un repère, et l'éthérite la plus proche
function obMap(m, x, y) {
  const [n, path, size, ae] = obS.P.m[m], c = size / 100, at = (v) => Math.min(100, Math.max(0, (v - 1) * c / 41 * 100)), near = [...ae].sort((a, b) => Math.hypot(a[1] - x, a[2] - y) - Math.hypot(b[1] - x, b[2] - y))[0];
  const f = document.createElement("div"); f.className = "strat-img ob-map"; f.innerHTML = `<img src="${XIV}/asset/map/${esc(path)}" alt="Carte : ${esc(n)}"><i style="left:${at(x)}%;top:${at(y)}%"></i><span>${esc(n)} (X: ${num(x)}, Y: ${num(y)})${near ? `<br>Éthérite la plus proche : ${esc(near[0])}` : ""}</span>`;
  openLightbox(f);
}
// Ouvrir la fiche d'un objet depuis une autre page
async function openObjet(id) { state.tab = "activities"; state.activity = "objets"; render(); scrollTo(0, 0); await obLoad(); obS.list = false; if (obS.cur !== +id) { obS.q = obRow(id)?.[1] || ""; obS.cat = obS.how = obS.min = obS.max = ""; } renderTab(); obOpen(id); }
// Les objets dans la recherche du haut
async function searchObjets(q) { if (obNorm(q).length < 3) return []; await obLoad().catch(() => {}); return obS.D ? obFind(q).slice(0, 6).map((x) => ({ kind: "objet", label: x[1], sub: `Objet · ${obBadge(x[6])}`, icon: obIc(x), id: x[0] })) : []; }

function bindObjets($tab) {
  if (!obS.D) return; obRes(); if (obS.cur && !obS.det) { const c = obS.cur; obS.cur = 0; obOpen(c, true); } else obDraw();
  let t; const on = (id, k, ev = "change") => document.getElementById(id)?.addEventListener(ev, (e) => { clearTimeout(t); t = setTimeout(() => { obS[k] = e.target.value; obS.n = 60; obS.list = false; $tab.querySelector("[data-ob=mine]")?.setAttribute("aria-pressed", "false"); obRes(); }, ev === "input" ? 150 : 0); });
  on("obQ", "q", "input"); on("obHow", "how"); on("obCat", "cat"); on("obMin", "min", "input"); on("obMax", "max", "input"); on("obSort", "sort");
  const count = () => { const n = Object.keys(obMine()).length, b = $tab.querySelector("[data-ob=mine]"); if (b) b.textContent = `Ma liste${n ? ` (${n})` : ""}`; };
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
