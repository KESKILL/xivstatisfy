/* ---------- Liens dans les textes ----------
   Quand un texte de l'appli cite un objet, une mission, une quête (entre « »), une monture ou une page de l'appli, son nom devient un lien.
   Chaque nom n'est lié qu'une fois par bloc de texte, pour rester lisible. */
const LK_PAGES = [ // [ce qui est écrit, où aller]
  ["Eurêka|Eurêka Anemos|Eurêka Pagos|Eurêka Pyros|Eurêka Hydatos", "guide:eureka"], ["Bozja|Zadnor|Front sud de Bozja|Hauts plateaux de Zadnor|front sud de Bozja", "guide:bozja"], ["Île de Lunule|île de Lunule|Lunule|Lunule méridionale|Lunule septentrionale|Île de Lunule méridionale|Île de Lunule septentrionale", "guide:lunule"],
  ["Palais des morts", "guide:ddpalais"], ["Pilier des cieux", "guide:ddpilier"], ["Eurêka Orthos", "guide:ddorthos"], ["Sanctuaire des pèlerins", "guide:ddpelerins"],
  ["canalisations sildiennes|Canalisations sildiennes|canalisations sildiennes annexes", "guide:vsildih"], ["mont Rokkon|Mont Rokkon|mont Rokkon annexe", "guide:vrokkon"], ["île d'Aloalo|Île d'Aloalo|île d'Aloalo annexe|Aloalo", "guide:valoalo"], ["Contes du Camelot|Camelot", "guide:vcamelot"],
  ["Félicité insulaire|félicité insulaire", "guide:ile"], ["Exploration cosmique|exploration cosmique", "guide:cosmique"], ["Arsenal de Baldesion", "raid:ba"], ["Delubrum Reginae", "raid:drs"], ["Tour fourchue de la Force", "raid:ft"], ["Tour fourchue de la Magie|Tour fourchue de la Magie extrême", "raid:ftm"], ["Tour de Ténèbres chaotique|Tour de Ténèbres (chaotique)", "raid:car"],
  ["Gold Saucer", "guide:goldsaucer"], ["Triple Triade", "guide:triade"], ["Grande Mascarade", "guide:magebleu"], ["Dédale bestial", "guide:dresseur"], ["Mini Cactpot", "tool:cactpot"], ["Khloe|Khloé", "tool:khloe"], ["cartes au trésor|carte au trésor", "guide:cartes"], ["Triple Triad", "guide:triade"],
  ["simulateur de craft", "tool:sim"], ["pêche en mer|Pêche en mer", "tool:ocean"], ["livraisons spéciales|Livraisons spéciales|commandes spéciales", "guide:commandes"], ["peuples alliés", "guide:tribus"], ["accessoires de mode", "coll:fashions"], ["armes fatales", "guide:fatales"], ["armes reliques", "guide:reliques"], ["donjons sans fond", "view:sansfond"], ["donjons à embranchements", "view:variant"], ["panoramas|carnet d'observation", "tool:pano"]
];
const LK_ROUTE = [[/Palais des morts/, "guide:ddpalais"], [/Pilier des cieux/i, "guide:ddpilier"], [/Eurêka Orthos/, "guide:ddorthos"], [/Sanctuaire des pèlerins/, "guide:ddpelerins"], [/sildiennes/, "guide:vsildih"], [/Rokkon/, "guide:vrokkon"], [/Aloalo/, "guide:valoalo"], [/Camelot/, "guide:vcamelot"],
  [/^Eurêka /, "guide:eureka"], [/Bozja|Zadnor/, "guide:bozja"], [/^Delubrum/, "raid:drs"], [/Tour fourchue/, "raid:ftm"], [/^Île de Lunule/, "guide:lunule"], [/Ténèbres \(chaotique/, "raid:car"], [/^Dédale bestial/, "guide:dresseur"]];
const LK_SKIP = "a, button, input, select, textarea, option, summary, nav, script, style, code, pre, svg, h1, h2, h3, h4, label, .lk, .seg, .tag, .topbar, .toolbar, .kpi, .loading, .error, .gsearch-res, .strat-img, .ob-head, .qt-card h3, .no-lk, [contenteditable]";
const LK_BLOCK = ".gp-sec, .gp-need, .panel, .ob-sec, article, section, .modal__card, #modalBody";
const lk = { D: null, wait: null, C: null, map: null, quests: null };
const lkTok = (s) => { const out = [], re = /[\p{L}\p{N}]+/gu; let m; while ((m = re.exec(s))) out.push([norm(m[0]).replace(/œ/g, "oe").replace(/(?<=..)[sx]$/, ""), m.index, m.index + m[0].length]); return out; };
function lkLoad() {
  return lk.wait ||= Promise.all([obLoad(), qtLoad(), getJson("/data/contenus.json"), getJson("/data/montures.json")]).then(([, , C, M]) => {
    const map = new Map(), add = (name, go, kind) => {
      const t = lkTok(name).map((x) => x[0]); if (!t.length) return;
      const l = map.get(t[0]) || map.set(t[0], []).get(t[0]), old = l.find((e) => e.t.length === t.length && e.t.every((x, i) => x === t[i]));
      if (!old) l.push({ t, go, kind, name });
    };
    for (const [names, go] of LK_PAGES) names.split("|").forEach((n) => add(n, go, "page"));
    for (const [id, c] of Object.entries(C)) { const n = c[0].replace(/^(L'|Le |La |Les )/, ""); if (lkTok(n).length > 1 || n.length > 6) add(n, LK_ROUTE.find(([r]) => r.test(c[0]))?.[1] || "duty:" + id, "duty"); }
    // Un rouleau ou un tableau qui porte le nom d'une mission : le texte parle de la mission
    const same = new Set(Object.values(C).map((c) => obNorm(c[0])));
    // Objets : au moins deux vrais mots, sauf les devises. Les objets retirés du jeu ne comptent pas
    for (const x of obS.D.i) { if (x[6] & 8192 || x[3] === 94 || x[3] === 95 || same.has(obNorm(x[1]))) continue; const t = lkTok(x[1]), cur = x[3] === 100; if (cur ? x[0] !== 1 : t.filter(([w]) => w.length > 2).length > 1) add(x[1], "item:" + x[0], cur ? "cur" : x[3] === 47 ? "fish" : "item"); }
    for (const [id, n] of M) if (lkTok(n).length > 1) add(n, "mount:" + id, "item");
    for (const l of map.values()) l.sort((a, b) => b.t.length - a.t.length);
    lk.C = C; lk.map = map; lk.D = true;
  }).catch((e) => { lk.wait = null; console.warn("Liens dans les textes :", e); });
}
const lkUp = (c) => c !== c.toLowerCase();
/* Les noms trouvés dans un texte : [début, fin, où aller] */
function lkFind(s, no = "") {
  const T = lkTok(s), out = [], taken = [];
  // Quêtes : seulement entre guillemets, leurs noms sont souvent des phrases ordinaires
  for (const m of s.matchAll(/[«“]\s*([^«»“”]{3,90}?)\s*[»”]/g)) {
    const l = qt.names.get(qtKey(m[1])), a = m.index + m[0].indexOf(m[1]), b = a + m[1].length;
    if (l) { out.push([a, b, "quest:" + l[0][0]]); taken.push([a, b]); }
  }
  for (let i = 0; i < T.length; i++) {
    const L = lk.map.get(T[i][0]); if (!L || taken.some(([a, b]) => T[i][1] < b && T[i][2] > a)) continue;
    for (const e of L) {
      if (no.includes(e.kind)) continue;
      const n = e.t.length; if (i + n > T.length || !e.t.every((w, k) => T[i + k][0] === w)) continue;
      let ok = true; for (let k = 1; k < n && ok; k++) ok = /^[\s\u00ad'’\-–:,.()&/]{0,4}$/.test(s.slice(T[i + k - 1][2], T[i + k][1])) && !/[.,:] |\n/.test(s.slice(T[i + k - 1][2], T[i + k][1]).replace(/^,? ?/, (x) => e.name.includes(",") ? "" : x).replace(/ ?: /, (x) => e.name.includes(":") ? "" : x));
      const a = T[i][1]; let b = T[i + n - 1][2]; const said = s.slice(a, b);
      if (!ok || (e.kind === "item" || e.kind === "fish" || e.kind === "duty") && !lkUp(said[0]) || e.kind === "page" && n === 1 && !lkUp(said[0])) continue;
      if (e.name.endsWith(")") && s[b] === ")") b++;
      out.push([a, b, e.go]); i += n - 1; break;
    }
  }
  return out.sort((x, y) => x[0] - y[0]);
}
// La page où l'on est déjà ne se lie pas à elle-même
function lkHere() {
  const h = new Set(); if (navHub) return h;
  if (state.tab === "guides" && state.guide) h.add("guide:" + state.guide);
  if (state.tab === "logs") { const v = logsView(); h.add("view:" + v).add("guide:" + (state.contentGuide || (v === "isle" ? "ile" : v))); if (v === "guides") h.add("raid:" + raidGuideKey()); }
  if (state.tab === "activities") { h.add("tool:" + state.activity); if (state.activity === "objets") h.add("item:" + obS.cur); }
  return h;
}
// Des attaques de boss portent le nom d'un objet ou d'un poisson : on ne les lie que là où le texte parle vraiment d'objets
function lkNo(root) {
  if (root.closest("#modalBody")) return "";
  const fish = state.tab === "activities" && state.activity === "ocean" || state.tab === "logs" && logsView() === "isle";
  const boss = state.tab === "logs" && !navHub && logsView() === "guides" && ["ft", "ftm", "car"].includes(raidGuideKey()) && document.querySelector("main [data-ba-tab].active")?.dataset.baTab !== "prep";
  return (fish ? "" : "fish ") + (boss ? "item" : "");
}
function lkRun(root) {
  if (!lk.D || !root.isConnected) return;
  const W = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = [], here = lkHere(), no = lkNo(root), inModal = !!root.closest("#modalBody"); if (inModal && $modalBody.querySelector(".qt-card")) here.add($modalBody.querySelector(".duty-card") ? "duty:" + $modalBody.dataset.duty : "quest:" + $modalBody.dataset.qt);
  for (let n; (n = W.nextNode());) if (n.data.length > 4 && !n.lkSeen && n.parentElement && !n.parentElement.closest(LK_SKIP)) list.push(n);
  for (const n of list) {
    n.lkSeen = true; const F = lkFind(n.data, no); if (!F.length || getComputedStyle(n.parentElement).cursor === "pointer") continue; // déjà cliquable
    const box = n.parentElement.closest(LK_BLOCK) || root, used = new Set([...box.querySelectorAll(".lk")].map((x) => x.dataset.lk)), s = n.data, f = document.createDocumentFragment(); let at = 0;
    for (const [a, b, go] of F) {
      if (here.has(go) || used.has(go)) continue;
      used.add(go); if (a > at) f.append(s.slice(at, a));
      // Un nom seul (tableau, liste) reste discret
      const x = document.createElement("button"); x.type = "button"; x.className = b - a >= s.trim().length ? "lk lk-n" : "lk"; x.dataset.lk = go; x.textContent = s.slice(a, b); f.append(x); at = b;
    }
    if (!at) continue;
    if (at < s.length) f.append(s.slice(at)); f.childNodes.forEach((c) => { if (c.nodeType === 3) c.lkSeen = true; });
    n.replaceWith(f);
  }
}
async function lkGo(go) {
  const [k, id] = go.split(":"), away = () => { $modal.classList.add("hidden"); };
  if (k === "quest") { await qtProofs(); return qtOpen(+id); }
  if (k === "duty") return dutyOpen(id);
  if (k === "mount") { const it = (await getCatalog("mounts")).find((i) => i.id === +id); if (!it) return; const own = await getOwned(state.charId, "mounts").catch(() => new Set()); return showItem({ ...it, _owned: own.has(it.id) }, "mounts"); }
  away();
  if (k === "item") return openObjet(id);
  if (k === "guide") return openGuide(id);
  guideGo(go);
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-lk]"); if (b) { e.preventDefault(); e.stopPropagation(); lkGo(b.dataset.lk); } }, true);

/* ----- Fiche d'une mission : comment y aller, ce qu'elle donne, ses strats ----- */
function dutyFight(c) {
  const kind = /\(irréel\)/.test(c[0]) ? /Unreal/ : /\(extrême\)/.test(c[0]) ? /Extreme/ : /\(sadique\)/.test(c[0]) ? /^(?!.*Story)/ : null; let hit = null;
  for (const x of state.logs.zones || []) for (const z of x.zones) for (const e of z.encounters) if (PIC_ENC[e.id] === c[3] && (kind ? kind.test(z.name) : !/Extreme|Unreal|Savage/.test(z.name))) hit ||= [x, z, e];
  return hit;
}
function dutyOpen(id) {
  const c = lk.C?.[id]; if (!c) return;
  const f = dutyFight(c), steps = !howData ? [] : howData.inst[id] ? [...hwOpen(id), hwEnter(id)].filter(Boolean) : [`Lance-la depuis l'outil de mission, une fois débloquée (niveau ${c[2]}).`], items = c[4].map(obRow).filter(Boolean);
  delete $modalBody.dataset.qt; $modalBody.dataset.ana = ""; $modalBody.dataset.duty = id;
  $modalBody.innerHTML = `<div class="qt-card duty-card">${c[3] ? `<div class="strat-img qt-pic" role="button" tabindex="0" title="Cliquer pour agrandir">${picImg(c[3], "", true)}<span class="zoom-hint">⤢</span></div>` : ""}
    <h3>${esc(c[0])}</h3><p class="muted small">${esc(c[1])} ${c[2] > 1 ? ` · niveau ${c[2]}` : ""}</p>
    ${f ? `<div class="ob-act"><button class="primary" id="dutyStrat">Strats et logs</button></div>` : ""}
    ${steps.length ? `<h4>Comment y aller</h4><ol>${steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : howData ? "" : `<p class="muted">Chargement…</p>`}
    ${items.length ? `<h4>Ce qu'on peut y gagner <small class="muted">${num(items.length)} objet${items.length > 1 ? "s" : ""}</small></h4><div class="duty-loot">${items.slice(0, dutyAll ? 999 : 24).map((x) => `<button class="ob-lk" data-lk="item:${x[0]}"><img src="${obIc(x)}" alt="" loading="lazy">${esc(x[1])}</button>`).join("")}</div>${items.length > 24 && !dutyAll ? `<p><button class="ghost small" id="dutyMore">Tout afficher</button></p>` : ""}` : ""}
    ${howData && !steps.length && !items.length && !f ? `<p class="muted">L'appli n'a pas d'autre information sur cette mission.</p>` : ""}</div>`;
  $modal.classList.remove("hidden");
  document.getElementById("dutyMore")?.addEventListener("click", () => { dutyAll = true; dutyOpen(id); dutyAll = false; });
  document.getElementById("dutyStrat")?.addEventListener("click", () => { $modal.classList.add("hidden"); state.tab = "logs"; localStorage.setItem("logsView", "fights"); state.logs.expId = f[0].id; setZone(f[1]); render(); scrollTo(0, 0); });
  const again = () => $modalBody.dataset.duty === String(id) && !$modal.classList.contains("hidden") && $modalBody.querySelector(".duty-card") && dutyOpen(id);
  if (!howData) loadHow().then(again).catch(() => {}); else if (!state.logs.zones && !state.logs.busy && !dutyAsked) { dutyAsked = true; Promise.resolve(loadLogs()).then(again).catch(() => {}); }
}
let dutyAll = false, dutyAsked = false;

// Après chaque affichage. Les données se chargent une fois la page montrée, pour ne pas la ralentir
addEventListener("DOMContentLoaded", () => {
  const run = (ms) => { for (const m of ms) for (const n of m.addedNodes) { const el = n.nodeType === 1 ? n : n.nodeType === 3 && !n.lkSeen ? n.parentElement : null; if (el && !el.closest?.(".lk")) lkRun(el); } };
  const watch = (el) => new MutationObserver((ms) => { if (lk.D) run(ms); }).observe(el, { childList: true, subtree: true });
  watch(document.querySelector("main")); watch($modalBody);
  setTimeout(() => lkLoad().then(() => { lkRun(document.querySelector("main")); lkRun($modalBody); }), 2500);
});
