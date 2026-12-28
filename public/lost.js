/* ---------- Bozja : actions perdues et éclats oubliés ----------
   Données : public/data/lost.json. Noms, effets et contenu des éclats : données du jeu. Lieux de butin : ffxiv.kmiwl.de et Console Games Wiki. */
const LOST_CATS = [[1, "Attaquant"], [2, "Défenseur"], [3, "Soigneur"], [4, "Auxiliaire"], [5, "Éclaireur"], [6, "Sapeur"], [7, "Objets"]];
const LOST_ROLES = [["tank", "Tanks"], ["heal", "Soigneurs"], ["melee", "Mêlée"], ["dist", "Distance physique"], ["mage", "Mages"]];
const LOST_FROM = [["sud", "Front sud de Bozja"], ["zad", "Zadnor"], ["cas", "Castrum Lacus Litore"], ["dr", "Delubrum Reginae"], ["dal", "Le Dalriada"], ["sh", "Échange de cristaux bozjiens"]];
const LOST_BOSS = { "Slimes & Golems": "gluants et golems", "Trinity Seeker": "Trinité soudée", "Dahu": "Dahu", "Stygimoloch Warrior": "Guerrier stygimoloch", "Bozjan Phantom": "Fantôme bozjien",
  "Trinity Avowed": "Trinité féale", "Queen's Guard": "la garde de Garde-la-Reine", "The Queen": "Garde-la-Reine" };
const lostUi = { view: "acts", q: "", cat: "all", role: "all", show: "all", from: "all", fq: "", need: false };
const lostBosses = (s) => s.split(", ").map((b) => LOST_BOSS[b] || b).join(", ");
// « Éclat oublié non identifié d'impétuosité » -> « d'impétuosité »
const lostShort = (f) => f.n.replace("Éclat oublié non identifié ", "");
const lostSecs = (t) => t >= 600 && t % 600 === 0 ? `${t / 600} min` : `${String(t / 10).replace(".", ",")} s`;
const lostNorm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const lostIn = (f, k) => k === "sh" ? !!f.sh : k === "dr" ? !!(f.dr || f.drs) : k === "cas" || k === "dal" ? f.x === k
  : [...(f.mo || []), ...(f.fa || [])].some((x) => x[2].startsWith("Plateau") === (k === "zad") && x[2]);
// Lien « Share your Lost Cache » du site : un nombre en base 62 dont les 99 premiers bits sont les actions cochées
function lostDecode(url, order) {
  try {
    const u = new URL(url), a = u.searchParams.get("a") || "";
    if (u.origin !== "https://ffxiv.kmiwl.de" || !/^[0-9a-zA-Z]{1,30}$/.test(a)) return null;
    let v = 0n; for (const ch of a) v = v * 62n + BigInt("0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ".indexOf(ch));
    const bits = v.toString(2).padStart(108, "0");
    return bits.length === 108 ? order.filter((_, i) => bits[i] === "1") : null;
  } catch { return null; }
}
function lostImport(url) {
  const order = toolData.lost.d.site, ids = lostDecode(url, order); if (!ids) return null;
  if (ids.length === order.length) return -1; // état de départ du site : tout y est allumé
  const h = perso("lostHave"); ids.forEach((id) => { h[id] = 1; }); persoSave("lostHave", h);
  return ids.length;
}
function lostHtml() {
  const g = loadToolData("lost"); if (!g.d) return dataWait(g);
  const D = g.d, have = perso("lostHave"), n = D.acts.filter((a) => have[a.id]).length;
  return `${siteLink(KMIWL_FR, "de Lia Alir")}
    <div class="picker-row"><div class="seg">
      <button class="${lostUi.view === "acts" ? "active" : ""}" data-lo-view="acts">🎴 Les actions</button>
      <button class="${lostUi.view === "frags" ? "active" : ""}" data-lo-view="frags">💎 Où trouver les éclats</button></div></div>
    ${lostUi.view === "frags" ? lostFragsHtml(D, have) : lostActsHtml(D, have, n)}
    <p class="muted small">Noms, effets et contenu des éclats : données du jeu. Lieux de butin : <a href="${KMIWL_FR}" target="_blank" rel="noopener">site de Lia Alir ↗</a>
      et <a href="https://ffxiv.consolegameswiki.com/wiki/Forgotten_Fragments" target="_blank" rel="noopener">Console Games Wiki ↗</a>.</p>`;
}
const lostSel = (id, label, list, cur) => `<select id="${id}" aria-label="${label}">${list.map(([k, l]) => `<option value="${k}" ${String(cur) === String(k) ? "selected" : ""}>${l}</option>`).join("")}</select>`;
function lostActsHtml(D, have, n) {
  const q = lostNorm(lostUi.q.trim());
  const list = D.acts.filter((a) => (lostUi.cat === "all" || a.c === +lostUi.cat) && (lostUi.role === "all" || a.r.includes(lostUi.role) || a.p?.some(([r]) => r === lostUi.role))
    && (lostUi.show === "all" || !!have[a.id] === (lostUi.show === "have")) && (!q || lostNorm(`${a.n} ${a.d}`).includes(q)));
  const card = (a) => {
    const who = a.r.length === 5 ? "tous les jobs" : [...LOST_ROLES.filter(([k]) => a.r.includes(k)).map(([, l]) => l.toLowerCase()), ...(a.p || []).map(([r, no]) => `${LOST_ROLES.find(([k]) => k === r)[1].toLowerCase()} sauf ${no.join(", ")}`)].join(", ");
    const eff = esc(a.d).replace(/\n+/g, "<br>");
    return `<div class="hs-plot">
      <div class="gather-item"><img src="${ICON6(a.i)}" alt="" loading="lazy"><b>${esc(a.n)}</b><label class="fish-got"><input type="checkbox" data-lo-have="${a.id}" ${have[a.id] ? "checked" : ""}> je l'ai</label></div>
      <div class="muted small">Poids ${a.w}${a.c !== 7 && a.m ? ` · ${a.m} utilisation${a.m > 1 ? "s" : ""}` : ""} · ${a.ca ? `incantation ${lostSecs(a.ca)}` : "instantané"}${a.re ? ` · recharge ${lostSecs(a.re)}` : ""}<br>Pour : ${esc(who)}</div>
      ${a.d.length > 170 ? `<details class="small lo-eff"><summary>Voir l'effet</summary><div>${eff}</div></details>` : `<div class="small lo-eff">${eff}</div>`}
      <div class="small">💎 Éclat ${D.frags.filter((f) => f.a.includes(a.id)).map((f) => `<button class="linkish" data-lo-frag="${f.id}">${esc(lostShort(f))}</button>`).join(" ou ")}</div></div>`;
  };
  return `<div class="toolbar"><input id="loQ" placeholder="Nom ou effet…" value="${esc(lostUi.q)}">
      ${lostSel("loCat", "Type", [["all", "Tous les types"], ...LOST_CATS], lostUi.cat)}${lostSel("loRole", "Rôle", [["all", "Tous les rôles"], ...LOST_ROLES], lostUi.role)}
      ${lostSel("loShow", "Possédées ou non", [["all", "Toutes"], ["miss", "Il me manque"], ["have", "Je les ai"]], lostUi.show)}</div>
    <p class="muted small">${n} / ${D.acts.length} cochées. Clique sur un éclat pour savoir où le trouver.</p>
    <details class="small lo-import"><summary>Reprendre ce que j'avais coché sur le site</summary>
      <div class="eu-sync-form bz-cache"><input id="loLink" aria-label="Lien de partage du site" placeholder="Colle ici ton lien « Share your Lost Cache »" value="${esc(localStorage.getItem("bozjaCache") || "")}">
      <button class="ghost small" id="loLinkGo">Ajouter à l'appli</button></div><div class="muted small" id="loMsg" role="status"></div></details>
    ${LOST_CATS.map(([c, l]) => { const x = list.filter((a) => a.c === c); return x.length ? `<h3 class="lo-h">${l} <span class="muted small">${x.length}</span></h3><div class="hs-list">${x.map(card).join("")}</div>` : ""; }).join("") || `<p class="muted">Aucune action pour ces filtres.</p>`}`;
}
function lostFragsHtml(D, have) {
  const q = lostNorm(lostUi.fq.trim()), A = new Map(D.acts.map((a) => [a.id, a]));
  const list = D.frags.filter((f) => (lostUi.from === "all" || lostIn(f, lostUi.from)) && (!lostUi.need || f.a.some((i) => !have[i]))
    && (!q || lostNorm([f.n, ...f.a.map((i) => A.get(i).n)].join(" ")).includes(q)));
  const pos = (x, y) => x || y ? ` <span class="muted">(${String(x).replace(".", ",")} ; ${String(y).replace(".", ",")})</span>` : "";
  const rank = (r) => r === "★" ? " ★" : r === "?" ? "" : ` (rang ${r})`;
  // Un groupe par lieu ; replié quand la liste est longue
  const places = (icon, title, rows, line) => { if (!rows?.length) return ""; const by = {}; rows.forEach((r) => (by[r[2]] ||= []).push(r));
    return Object.entries(by).map(([p, l]) => { const head = `${icon} ${title(l.length)}${p ? ` · ${esc(p)}` : ""}`, body = `<ul>${l.map((r) => `<li>${line(r)}</li>`).join("")}</ul>`;
      return l.length > 3 ? `<details class="lo-src"><summary>${head} (${l.length})</summary>${body}</details>` : `<div class="lo-src">${head}${body}</div>`; }).join(""); };
  const fates = (f, ce) => places(ce ? "🔥" : "⚔️", (k) => ce ? "CE" : `Escarmouche${k > 1 ? "s" : ""}`, f.fa?.filter((x) => !!x[1] === ce), (r) => `« ${esc(r[0])} »${pos(r[3], r[4])}`);
  const card = (f) => `<div class="hs-plot" id="lof${f.id}">
      <div class="gather-item"><img src="${ICON6(f.i)}" alt="" loading="lazy"><b>${esc(f.n)}</b></div>
      <div class="muted small">Rang de résistant ${f.lv} · <button class="linkish" data-lo-mkt="${f.id}">prix au marché</button></div>
      <div class="small lo-give"><b>Donne ${f.a.length > 1 ? "au hasard" : ""}</b><ul>${f.a.map((i) => `<li class="${have[i] ? "lo-ok" : ""}">${have[i] ? "✓ " : ""}${esc(A.get(i).n)}</li>`).join("")}</ul></div>
      <div class="small">
        ${f.sh ? `<div class="lo-src">🔷 ${f.sh[0]} éclat${f.sh[0] > 1 ? "s" : ""} contre ${f.sh[1]} crista${f.sh[1] > 1 ? "ux bozjiens" : "l bozjien"}, chez la tacticienne</div>` : ""}
        ${f.x === "cas" ? `<div class="lo-src">🏰 Castrum Lacus Litore, en libérant les prisonniers</div>` : f.x === "dal" ? `<div class="lo-src">🛸 Le Dalriada</div>` : ""}
        ${f.dr ? `<div class="lo-src">👑 Delubrum Reginae : ${esc(lostBosses(f.dr))}</div>` : ""}
        ${f.drs ? `<div class="lo-src">👑 Delubrum Reginae sadique : ${esc(lostBosses(f.drs))}</div>` : ""}
        ${fates(f, false)}${fates(f, true)}${places("🐾", () => "Monstres", f.mo, (r) => `${esc(r[0])}${rank(r[1])}${pos(r[3], r[4])}`)}</div></div>`;
  return `<div class="toolbar"><input id="loFq" placeholder="Éclat ou action…" value="${esc(lostUi.fq)}">
      ${lostSel("loFrom", "Où", [["all", "Partout"], ...LOST_FROM], lostUi.from)}
      <label class="small lo-need"><input type="checkbox" id="loNeed" ${lostUi.need ? "checked" : ""}> Seulement ce qui peut me donner une action qui manque</label></div>
    <p class="muted small">${list.length} éclat${list.length > 1 ? "s" : ""}. ★ : monstre à étoile. Entre parenthèses : la position sur la carte. Un élémentaire n'apparaît qu'avec la bonne météo.</p>
    <div class="hs-list lo-frags">${list.map(card).join("") || `<p class="muted">Aucun éclat pour ces filtres.</p>`}</div>`;
}
function bindLost($tab) {
  const D = toolData.lost?.d; if (!D) return;
  const all = (s, f) => $tab.querySelectorAll(s).forEach((b) => b.addEventListener("click", () => f(b)));
  const pick = (id, k) => document.getElementById(id)?.addEventListener("change", (e) => { lostUi[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value; renderTab(); });
  all("[data-lo-view]", (b) => { lostUi.view = b.dataset.loView; renderTab(); });
  liveInput("loQ", (v) => { lostUi.q = v; }); liveInput("loFq", (v) => { lostUi.fq = v; });
  [["loCat", "cat"], ["loRole", "role"], ["loShow", "show"], ["loFrom", "from"], ["loNeed", "need"]].forEach(([i, k]) => pick(i, k));
  $tab.querySelectorAll("[data-lo-have]").forEach((b) => b.addEventListener("change", () => { const h = perso("lostHave"); b.checked ? (h[b.dataset.loHave] = 1) : delete h[b.dataset.loHave]; persoSave("lostHave", h); renderTab(); }));
  all("[data-lo-frag]", (b) => { Object.assign(lostUi, { view: "frags", from: "all", need: false, fq: D.frags.find((f) => f.id === +b.dataset.loFrag).n }); renderTab(); document.querySelector(".bz-page")?.scrollIntoView({ block: "start" }); });
  all("[data-lo-mkt]", (b) => { const f = D.frags.find((x) => x.id === +b.dataset.loMkt); openMarket(f.id, f.n, f.i); });
  document.getElementById("loLinkGo")?.addEventListener("click", () => {
    const n = lostImport(document.getElementById("loLink").value.trim());
    if (n > 0) renderTab();
    const $m = document.getElementById("loMsg"); if (!$m) return;
    $m.closest("details").open = true;
    $m.textContent = n === null ? "Ce n'est pas un lien de partage de ffxiv.kmiwl.de/bozja (il doit contenir ?a=…)." : n < 0 ? "Dans ce lien tout est allumé : c'est l'état de départ du site, donc rien n'a été ajouté." : n ? `${n} action(s) du site ajoutée(s).` : "Rien n'est coché dans ce lien.";
  });
}
