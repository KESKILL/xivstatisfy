/* ---------- Devises : quoi acheter avec ses monnaies pour le revendre au marché ----------
   Échanges dans public/data/devises.json (relevés par FFXIV Teamcraft, licence MIT). Prix en direct : Universalis. */
const DV_GROUPS = { common: "Courantes", explo: "Exploration et donjons", tribe: "Tribus", other: "Autres" };
const DV_SORT = [["rate", "Rapporte le plus"], ["sold", "Se vend le plus vite"]];
const dvUi = { sort: "rate", slow: false, q: "", all: false, px: {} };
const dvCur = () => { const D = toolData.devises.d, id = +localStorage.getItem("devise"); return D.cur.find((c) => c[0] === id) || D.cur[0]; };
const dvDraw = () => { if (state.tab === "activities" && state.activity === "devises") renderTab(); };
async function dvLoad(c, force) {
  const home = charHome().world, key = home + ":" + c[0], old = dvUi.px[key];
  if (!home || old?.busy || (!force && old && Date.now() - old.at < 600e3)) return;
  const p = (dvUi.px[key] = { busy: true, at: Date.now(), done: 0, r: {} }), ids = c[5].map((r) => r[0]);
  try {
    for (let k = 0; k < ids.length; k += 100) {
      const j = await getJson(`${UNI}/aggregated/${encodeURIComponent(home)}/${ids.slice(k, k + 100).join(",")}`);
      for (const x of j.results || []) p.r[x.itemId] = x;
      p.done = Math.min(ids.length, k + 100); if (p.done < ids.length) dvDraw();
    }
  } catch (e) { p.err = e.message; }
  p.busy = false; dvDraw();
}
// Prix prudent : le plus bas entre l'offre la moins chère et le prix moyen vendu, sur ton monde
function dvRow([id, cost, qty, place, hq, rank], px) {
  const q = px.r[id]?.[hq ? "hq" : "nq"], ask = q?.minListing?.world?.price || 0, avg = q?.averageSalePrice?.world?.price || 0;
  const price = ask && avg ? Math.min(ask, avg) : avg || ask;
  return { id, cost, qty, place, hq, rank, ask, avg, price, sold: q?.dailySaleVelocity?.world?.quantity || 0, rate: price * qty / cost };
}
const dvSold = (n) => n >= 10 ? num(Math.round(n)) : n >= 0.1 ? n.toFixed(1).replace(".", ",") : "presque 0";
function devisesHtml() {
  const g = loadToolData("devises"); if (!g.d) return dataWait(g);
  const D = g.d, c = dvCur(), home = charHome().world, have = +perso("devHave")[c[0]] || 0;
  const sel = `<select id="dvCur" aria-label="Devise">${Object.entries(DV_GROUPS).map(([k, l]) => `<optgroup label="${l}">${D.cur.filter((x) => x[3] === k).map((x) => `<option value="${x[0]}" ${x[0] === c[0] ? "selected" : ""}>${esc(x[1])}</option>`).join("")}</optgroup>`).join("")}</select>`;
  const head = `<div class="toolbar dv-bar"><img src="${ICON6(c[2])}" alt="">${sel}<label class="small lv-num">J'en ai <input type="number" id="dvHave" min="0" value="${have || ""}" placeholder="0"></label>${lostSel("dvSort", "Trier", DV_SORT, dvUi.sort)}</div>`;
  const foot = `<p class="muted small">Prix <a href="https://universalis.app/" target="_blank" rel="noopener">Universalis ↗</a>, remontés par les joueurs. Échanges relevés par <a href="https://ffxivteamcraft.com/currency-spending" target="_blank" rel="noopener">FFXIV Teamcraft ↗</a> (licence MIT).</p>`;
  if (!home) return `${head}<p class="error">Le monde de ton personnage n'est pas connu, impossible de lire les prix.</p>`;
  dvLoad(c); const px = dvUi.px[home + ":" + c[0]];
  if (px.busy) return `${head}<p class="loading">Lecture des prix sur ${esc(home)}… ${px.done} / ${c[5].length}</p>${foot}`;
  if (px.err) return `${head}<p class="error">Prix indisponibles : ${esc(px.err)}</p><button class="ghost small" id="dvRefresh">Réessayer</button>${foot}`;
  const rows = c[5].map((r) => dvRow(r, px)), priced = rows.filter((r) => r.price), quick = priced.filter((r) => r.sold >= 1), q = crNorm(dvUi.q);
  const list = (dvUi.slow ? priced : quick).filter((r) => !q || crNorm(D.it[r.id][0]).includes(q)).sort((a, b) => dvUi.sort === "sold" ? b.sold - a.sold : b.rate - a.rate);
  const per = priced.length && Math.max(...priced.map((r) => r.rate)) < 20 ? 1000 : 1, val = (n) => n >= 100 ? num(Math.round(n)) : n.toFixed(1).replace(".", ",");
  const shown = dvUi.all ? list : list.slice(0, 30);
  return `${head}<div class="toolbar"><input id="dvQ" placeholder="Objet…" aria-label="Objet" value="${esc(dvUi.q)}"><button class="ghost small" id="dvRefresh">↻ Actualiser</button></div>
    <div class="cr-chk dv-chk"><label class="small"><input type="checkbox" id="dvSlow" ${dvUi.slow ? "checked" : ""}> Montrer aussi ce qui se vend moins d'une fois par jour (${priced.length - quick.length})</label></div>
    ${list.length ? `<div class="tbl-wrap"><table class="hs-table dv-table"><thead><tr><th>Objet</th><th>${per > 1 ? "Pour 1 000 devises" : "Pour 1 devise"}</th><th>Prix sur ${esc(home)}</th><th>Vendus par jour</th></tr></thead><tbody>${shown.map((r) => {
      const [n, ic] = D.it[r.id], buy = Math.floor(have / r.cost) * r.qty;
      return `<tr><td><div class="gather-item"><img src="${ICON6(ic)}" alt="" loading="lazy"><span><button class="linkish dv-name" data-dv-mkt="${r.id}" title="Voir le marché">${esc(n)}${r.hq ? " HQ" : ""}</button><span class="muted small dv-sub">${r.qty > 1 ? `${num(r.qty)} pour ` : ""}${num(r.cost)} devise${r.cost > 1 ? "s" : ""}${r.place ? ` · ${esc(D.pl[r.place[0]])} (${r.place[1]} ; ${r.place[2]})` : ""}${r.rank ? ` · rang de compagnie ${r.rank}` : ""}</span></span></div></td>
        <td><b>${val(r.rate * per)} g</b>${have ? `<div class="muted small">${buy ? `${num(buy)} → ${gil(buy * r.price)}` : "pas assez"}</div>` : ""}</td><td>${gil(r.price)}</td><td>${dvSold(r.sold)}</td></tr>`; }).join("")}</tbody></table></div>
      ${list.length > shown.length ? `<p><button class="ghost small" id="dvAll">Voir les ${list.length - shown.length} autres</button></p>` : ""}`
      : `<p class="muted">${q ? "Aucun objet ne correspond." : priced.length ? "Rien ne se vend au moins une fois par jour sur ton monde." : "Universalis n'a aucun prix pour ces objets sur ton monde."}</p>`}
    <p class="muted small">Prix prudent : le plus bas entre l'offre la moins chère et le prix moyen vendu, avant la taxe de vente. Si tu en mets beaucoup plus que ce qui se vend par jour, le prix va baisser. Certains échanges demandent un rang ou une quête.${priced.length < rows.length ? ` ${rows.length - priced.length} objet${rows.length - priced.length > 1 ? "s" : ""} sans prix connu.` : ""}</p>${foot}`;
}
function bindDevises($tab) {
  const on = (id, ev, f) => document.getElementById(id)?.addEventListener(ev, f);
  on("dvCur", "change", (e) => { localStorage.setItem("devise", e.target.value); Object.assign(dvUi, { q: "", all: false }); renderTab(); });
  on("dvHave", "change", (e) => { const o = perso("devHave"), n = Math.max(0, Math.floor(+e.target.value) || 0), id = dvCur()[0]; n ? (o[id] = n) : delete o[id]; persoSave("devHave", o); renderTab(); });
  on("dvSort", "change", (e) => { dvUi.sort = e.target.value; renderTab(); });
  on("dvSlow", "change", (e) => { dvUi.slow = e.target.checked; renderTab(); });
  on("dvAll", "click", () => { dvUi.all = true; renderTab(); });
  on("dvRefresh", "click", () => { dvLoad(dvCur(), true); renderTab(); });
  liveInput("dvQ", (v) => { dvUi.q = v; });
  $tab.querySelectorAll("[data-dv-mkt]").forEach((b) => b.addEventListener("click", () => openMarket(b.dataset.dvMkt, ...toolData.devises.d.it[b.dataset.dvMkt])));
}
