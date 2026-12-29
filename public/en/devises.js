/* ---------- Devises : quoi acheter avec ses monnaies pour le revendre au marché ----------
   Échanges dans public/data/devises.json (relevés par FFXIV Teamcraft, licence MIT). Prix en direct : Universalis. */
const DV_GROUPS = { common: "Common", explo: "Exploration and dungeons", tribe: "Allied societies", other: "Other" };
const DV_SORT = [["rate", "Earns the most"], ["sold", "Sells the fastest"]];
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
const dvSold = (n) => n >= 10 ? num(Math.round(n)) : n >= 0.1 ? n.toFixed(1) : "almost 0";
function devisesHtml() {
  const g = loadToolData("devises"); if (!g.d) return dataWait(g);
  const D = g.d, c = dvCur(), home = charHome().world, have = +perso("devHave")[c[0]] || 0;
  const sel = `<select id="dvCur" aria-label="Currency">${Object.entries(DV_GROUPS).map(([k, l]) => `<optgroup label="${l}">${D.cur.filter((x) => x[3] === k).map((x) => `<option value="${x[0]}" ${x[0] === c[0] ? "selected" : ""}>${esc(x[1])}</option>`).join("")}</optgroup>`).join("")}</select>`;
  const head = `<div class="toolbar dv-bar"><img src="${ICON6(c[2])}" alt="">${sel}<label class="small lv-num">I have <input type="number" id="dvHave" min="0" value="${have || ""}" placeholder="0"></label>${lostSel("dvSort", "Sort", DV_SORT, dvUi.sort)}</div>`;
  const foot = `<p class="muted small"><a href="https://universalis.app/" target="_blank" rel="noopener">Universalis ↗</a> prices, sent in by players. Exchanges recorded by <a href="https://ffxivteamcraft.com/currency-spending" target="_blank" rel="noopener">FFXIV Teamcraft ↗</a> (MIT licence).</p>`;
  if (!home) return `${head}<p class="error">Your character's world is not known, so prices can't be read.</p>`;
  dvLoad(c); const px = dvUi.px[home + ":" + c[0]];
  if (px.busy) return `${head}<p class="loading">Reading prices on ${esc(home)}… ${px.done} / ${c[5].length}</p>${foot}`;
  if (px.err) return `${head}<p class="error">Prices unavailable: ${esc(px.err)}</p><button class="ghost small" id="dvRefresh">Try again</button>${foot}`;
  const rows = c[5].map((r) => dvRow(r, px)), priced = rows.filter((r) => r.price), quick = priced.filter((r) => r.sold >= 1), q = crNorm(dvUi.q);
  const list = (dvUi.slow ? priced : quick).filter((r) => !q || crNorm(D.it[r.id][0]).includes(q)).sort((a, b) => dvUi.sort === "sold" ? b.sold - a.sold : b.rate - a.rate);
  const per = priced.length && Math.max(...priced.map((r) => r.rate)) < 20 ? 1000 : 1, val = (n) => n >= 100 ? num(Math.round(n)) : n.toFixed(1);
  const shown = dvUi.all ? list : list.slice(0, 30);
  return `${head}<div class="toolbar"><input id="dvQ" placeholder="Item…" aria-label="Item" value="${esc(dvUi.q)}"><button class="ghost small" id="dvRefresh">↻ Refresh</button></div>
    <div class="cr-chk dv-chk"><label class="small"><input type="checkbox" id="dvSlow" ${dvUi.slow ? "checked" : ""}> Also show what sells less than once a day (${priced.length - quick.length})</label></div>
    ${list.length ? `<div class="tbl-wrap"><table class="hs-table dv-table"><thead><tr><th>Item</th><th>${per > 1 ? "Per 1,000 currency" : "Per 1 currency"}</th><th>Price on ${esc(home)}</th><th>Sold per day</th></tr></thead><tbody>${shown.map((r) => {
      const [n, ic] = D.it[r.id], buy = Math.floor(have / r.cost) * r.qty;
      return `<tr><td><div class="gather-item"><img src="${ICON6(ic)}" alt="" loading="lazy"><span><button class="linkish dv-name" data-dv-mkt="${r.id}" title="See the market">${esc(n)}${r.hq ? " HQ" : ""}</button><span class="muted small dv-sub">${r.qty > 1 ? `${num(r.qty)} for ` : ""}${num(r.cost)} devise${r.cost > 1 ? "s" : ""}${r.place ? ` · ${esc(D.pl[r.place[0]])} (${r.place[1]} ; ${r.place[2]})` : ""}${r.rank ? ` · company rank ${r.rank}` : ""}</span></span></div></td>
        <td><b>${val(r.rate * per)} g</b>${have ? `<div class="muted small">${buy ? `${num(buy)} → ${gil(buy * r.price)}` : "not enough"}</div>` : ""}</td><td>${gil(r.price)}</td><td>${dvSold(r.sold)}</td></tr>`; }).join("")}</tbody></table></div>
      ${list.length > shown.length ? `<p><button class="ghost small" id="dvAll">See the ${list.length - shown.length} others</button></p>` : ""}`
      : `<p class="muted">${q ? "No item matches." : priced.length ? "Nothing sells at least once a day on your world." : "Universalis has no price for these items on your world."}</p>`}
    <p class="muted small">Careful price: the lower of the cheapest listing and the average sale price, before market tax. If you list much more than what sells in a day, the price will drop. Some exchanges need a rank or a quest.${priced.length < rows.length ? ` ${rows.length - priced.length} item${rows.length - priced.length > 1 ? "s" : ""} with no known price.` : ""}</p>${foot}`;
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
