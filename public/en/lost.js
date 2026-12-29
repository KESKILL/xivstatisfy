/* ---------- Bozja : actions perdues et éclats oubliés ----------
   Données : public/data/lost.json. Noms, effets et contenu des éclats : données du jeu. Lieux de butin : ffxiv.kmiwl.de et Console Games Wiki. */
const LOST_CATS = [[1, "Offensive"], [2, "Defensive"], [3, "Healer"], [4, "Beneficial"], [5, "Tactical"], [6, "Detrimental"], [7, "Items"]];
const LOST_ROLES = [["tank", "Tanks"], ["heal", "Healers"], ["melee", "Melee"], ["dist", "Physical ranged"], ["mage", "Casters"]];
const LOST_FROM = [["sud", "Bozjan Southern Front"], ["zad", "Zadnor"], ["cas", "Castrum Lacus Litore"], ["dr", "Delubrum Reginae"], ["dal", "The Dalriada"], ["sh", "Bozjan cluster exchange"]];
const LOST_BOSS = { "Slimes & Golems": "slimes and golems", "Trinity Seeker": "Trinity Seeker", "Dahu": "Dahu", "Stygimoloch Warrior": "Stygimoloch Warrior", "Bozjan Phantom": "Bozjan Phantom",
  "Trinity Avowed": "Trinity Avowed", "Queen's Guard": "the Queen's Guard", "The Queen": "The Queen" };
const lostUi = { view: "acts", q: "", cat: "all", role: "all", show: "all", from: "all", fq: "", need: false };
const lostBosses = (s) => s.split(", ").map((b) => LOST_BOSS[b] || b).join(", ");
// « Éclat oublié non identifié d'impétuosité » -> « d'impétuosité »
const lostShort = (f) => f.n.replace("Forgotten Fragment of ", "");
const lostSecs = (t) => t >= 600 && t % 600 === 0 ? `${t / 600} min` : `${String(t / 10)} s`;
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
  return `${siteLink(KMIWL_FR, "by Lia Alir")}
    <div class="picker-row"><div class="seg">
      <button class="${lostUi.view === "acts" ? "active" : ""}" data-lo-view="acts">🎴 The actions</button>
      <button class="${lostUi.view === "frags" ? "active" : ""}" data-lo-view="frags">💎 Where to find logograms</button></div></div>
    ${lostUi.view === "frags" ? lostFragsHtml(D, have) : lostActsHtml(D, have, n)}
    <p class="muted small">Names, effects and fragment contents: game data. Where they drop: <a href="${KMIWL_FR}" target="_blank" rel="noopener">Lia Alir's site ↗</a> and <a href="https://ffxiv.consolegameswiki.com/wiki/Forgotten_Fragments" target="_blank" rel="noopener">Console Games Wiki ↗</a>.</p>`;
}
const lostSel = (id, label, list, cur) => `<select id="${id}" aria-label="${label}">${list.map(([k, l]) => `<option value="${k}" ${String(cur) === String(k) ? "selected" : ""}>${l}</option>`).join("")}</select>`;
function lostActsHtml(D, have, n) {
  const q = lostNorm(lostUi.q.trim());
  const list = D.acts.filter((a) => (lostUi.cat === "all" || a.c === +lostUi.cat) && (lostUi.role === "all" || a.r.includes(lostUi.role) || a.p?.some(([r]) => r === lostUi.role))
    && (lostUi.show === "all" || !!have[a.id] === (lostUi.show === "have")) && (!q || lostNorm(`${a.n} ${a.d}`).includes(q)));
  const card = (a) => {
    const who = a.r.length === 5 ? "all jobs" : [...LOST_ROLES.filter(([k]) => a.r.includes(k)).map(([, l]) => l.toLowerCase()), ...(a.p || []).map(([r, no]) => `${LOST_ROLES.find(([k]) => k === r)[1].toLowerCase()} except ${no.join(", ")}`)].join(", ");
    const eff = esc(a.d).replace(/\n+/g, "<br>");
    return `<div class="hs-plot">
      <div class="gather-item"><img src="${ICON6(a.i)}" alt="" loading="lazy"><b>${esc(a.n)}</b><label class="fish-got"><input type="checkbox" data-lo-have="${a.id}" ${have[a.id] ? "checked" : ""}> I have it</label></div>
      <div class="muted small">Weight ${a.w}${a.c !== 7 && a.m ? ` · ${a.m} use${a.m > 1 ? "s" : ""}` : ""} · ${a.ca ? `incantation ${lostSecs(a.ca)}` : "instant"}${a.re ? ` · recharge ${lostSecs(a.re)}` : ""}<br>For: ${esc(who)}</div>
      ${a.d.length > 170 ? `<details class="small lo-eff"><summary>See the effect</summary><div>${eff}</div></details>` : `<div class="small lo-eff">${eff}</div>`}
      <div class="small">💎 Fragment ${D.frags.filter((f) => f.a.includes(a.id)).map((f) => `<button class="linkish" data-lo-frag="${f.id}">${esc(lostShort(f))}</button>`).join(" or ")}</div></div>`;
  };
  return `<div class="toolbar"><input id="loQ" placeholder="Name or effect…" value="${esc(lostUi.q)}">
      ${lostSel("loCat", "Type", [["all", "All types"], ...LOST_CATS], lostUi.cat)}${lostSel("loRole", "Role", [["all", "All roles"], ...LOST_ROLES], lostUi.role)}
      ${lostSel("loShow", "Owned or not", [["all", "All"], ["miss", "Missing"], ["have", "I have them"]], lostUi.show)}</div>
    <p class="muted small">${n} / ${D.acts.length} ticked. Click a fragment to see where to find it.</p>
    <details class="small lo-import"><summary>Bring back what I had ticked on the site</summary>
      <div class="eu-sync-form bz-cache"><input id="loLink" aria-label="The site's share link" placeholder="Paste your “Share your Lost Cache” link here" value="${esc(localStorage.getItem("bozjaCache") || "")}">
      <button class="ghost small" id="loLinkGo">Add to the app</button></div><div class="muted small" id="loMsg" role="status"></div></details>
    ${LOST_CATS.map(([c, l]) => { const x = list.filter((a) => a.c === c); return x.length ? `<h3 class="lo-h">${l} <span class="muted small">${x.length}</span></h3><div class="hs-list">${x.map(card).join("")}</div>` : ""; }).join("") || `<p class="muted">No action for these filters.</p>`}`;
}
function lostFragsHtml(D, have) {
  const q = lostNorm(lostUi.fq.trim()), A = new Map(D.acts.map((a) => [a.id, a]));
  const list = D.frags.filter((f) => (lostUi.from === "all" || lostIn(f, lostUi.from)) && (!lostUi.need || f.a.some((i) => !have[i]))
    && (!q || lostNorm([f.n, ...f.a.map((i) => A.get(i).n)].join(" ")).includes(q)));
  const pos = (x, y) => x || y ? ` <span class="muted">(${String(x)} ; ${String(y)})</span>` : "";
  const rank = (r) => r === "★" ? " ★" : r === "?" ? "" : ` (rang ${r})`;
  // Un groupe par lieu ; replié quand la liste est longue
  const places = (icon, title, rows, line) => { if (!rows?.length) return ""; const by = {}; rows.forEach((r) => (by[r[2]] ||= []).push(r));
    return Object.entries(by).map(([p, l]) => { const head = `${icon} ${title(l.length)}${p ? ` · ${esc(p)}` : ""}`, body = `<ul>${l.map((r) => `<li>${line(r)}</li>`).join("")}</ul>`;
      return l.length > 3 ? `<details class="lo-src"><summary>${head} (${l.length})</summary>${body}</details>` : `<div class="lo-src">${head}${body}</div>`; }).join(""); };
  const fates = (f, ce) => places(ce ? "🔥" : "⚔️", (k) => ce ? "CE" : `Skirmish${k > 1 ? "s" : ""}`, f.fa?.filter((x) => !!x[1] === ce), (r) => `“${esc(r[0])}”${pos(r[3], r[4])}`);
  const card = (f) => `<div class="hs-plot" id="lof${f.id}">
      <div class="gather-item"><img src="${ICON6(f.i)}" alt="" loading="lazy"><b>${esc(f.n)}</b></div>
      <div class="muted small">Resistance Rank ${f.lv} · <button class="linkish" data-lo-mkt="${f.id}">market price</button></div>
      <div class="small lo-give"><b>Gives ${f.a.length > 1 ? "at random" : ""}</b><ul>${f.a.map((i) => `<li class="${have[i] ? "lo-ok" : ""}">${have[i] ? "✓ " : ""}${esc(A.get(i).n)}</li>`).join("")}</ul></div>
      <div class="small">
        ${f.sh ? `<div class="lo-src">🔷 ${f.sh[0]} fragment${f.sh[0] > 1 ? "s" : ""} for ${f.sh[1]} cluster${f.sh[1] > 1 ? "s" : ""}, from the Resistance Quartermaster</div>` : ""}
        ${f.x === "cas" ? `<div class="lo-src">🏰 Castrum Lacus Litore, by freeing the prisoners</div>` : f.x === "dal" ? `<div class="lo-src">🛸 The Dalriada</div>` : ""}
        ${f.dr ? `<div class="lo-src">👑 Delubrum Reginae: ${esc(lostBosses(f.dr))}</div>` : ""}
        ${f.drs ? `<div class="lo-src">👑 Delubrum Reginae Savage: ${esc(lostBosses(f.drs))}</div>` : ""}
        ${fates(f, false)}${fates(f, true)}${places("🐾", () => "Monsters", f.mo, (r) => `${esc(r[0])}${rank(r[1])}${pos(r[3], r[4])}`)}</div></div>`;
  return `<div class="toolbar"><input id="loFq" placeholder="Fragment or action…" value="${esc(lostUi.fq)}">
      ${lostSel("loFrom", "Where", [["all", "Everywhere"], ...LOST_FROM], lostUi.from)}
      <label class="small lo-need"><input type="checkbox" id="loNeed" ${lostUi.need ? "checked" : ""}> Only what can give me an action I'm missing</label></div>
    <p class="muted small">${list.length} fragment${list.length > 1 ? "s" : ""}. ★: star monster. In brackets: the position on the map. A sprite only appears in the right weather.</p>
    <div class="hs-list lo-frags">${list.map(card).join("") || `<p class="muted">No fragment for these filters.</p>`}</div>`;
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
    $m.textContent = n === null ? "This isn't a share link from ffxiv.kmiwl.de/bozja (it must contain ?a=…)." : n < 0 ? "In this link everything is on: that is the site's starting state, so nothing was added." : n ? `${n} action(s) from the site added.` : "Nothing is ticked in this link.";
  });
}
