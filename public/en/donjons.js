/* ---------- Donjons sans fond et à embranchements : poteries, archives et récompenses dans les guides ---------- */
let ddData = null;
// Nom d'un donjon dans une source -> son guide
const DD_GUIDES = [[/Palace of the Dead/i, "ddpalais"], [/Heaven-on-High/i, "ddpilier"], [/Eureka Orthos/i, "ddorthos"], [/Pilgrim's Traverse|The Final Verse/i, "ddpelerins"],
  [/Sil'dihn Subterrane/i, "vsildih"], [/Mount Rokkon/i, "vrokkon"], [/Aloalo Island/i, "valoalo"], [/Merchant's Tale/i, "vcamelot"]];
const ddGuideOf = (t) => DD_GUIDES.find(([r]) => r.test(t))?.[1] || (/V&C|[Vv]ariant|[Cc]riterion|^Another /.test(t) ? "variant" : "sansfond");
const DD_KIND = { mounts: "Mount", minions: "Minion", orchestrions: "Orchestrion roll", emotes: "Emote", hairstyles: "Hairstyle", facewear: "Facewear", fashions: "Accessory", bardings: "Bard", frames: "Portrait frame", cards: "Triple Triad card", outfits: "Outfit" };

// Petites fiches avec image : [icône, nom, effet]
const ddPicsHtml = (l) => `<ul class="dd-pics">${l.map(([ic, n, t]) => `<li${ic >= 100000 ? ` class="wide"` : ""}>${picImg(ic)}<span><b>${esc(n)}</b><small>${esc(t)}</small></span></li>`).join("")}</ul>`;

// Archives : [numéro, nom, chemin, quoi faire]
const ddNum = (n) => n < 37 ? (n - 1) % 12 + 1 : n - 36;
function ddArchHtml(l) {
  const done = perso("archives");
  return `<p class="dd-count" data-dd-count aria-live="polite"></p><div class="dd-arch">${l.map(([n, name, way, t]) => `<div class="dd-card" data-dd-arch="${n}">
    <figure class="strat-img" role="button" tabindex="0" aria-label="Enlarge: ${esc(name)}">${picImg(70400 + n, "", true)}</figure>
    <div><b>${ddNum(n)}. ${esc(name)}</b><small>Path: ${esc(way.toLowerCase())}</small><p>${esc(t)}</p>
    <label><input type="checkbox" value="${n}"${done[n] ? " checked" : ""}> I have it</label></div></div>`).join("")}</div>`;
}

// Un objet : [nom, icône, prix ou « @provenance », collection, id]. Ceux des collections s'ouvrent en grand
const ddItem = ([n, ic, how, coll, id]) => {
  const small = [DD_KIND[coll], how && (how[0] === "@" ? how.slice(1) : `price: ${how}`)].filter(Boolean).join(", "), x = `${picImg(ic)}<span><b>${esc(n)}</b>${small ? `<small>${esc(small[0].toUpperCase() + small.slice(1))}</small>` : ""}</span>`;
  return coll && coll !== "outfits" ? `<button class="dd-item" data-mini="${coll}:${id}">${x}</button>` : `<div class="dd-item">${x}</div>`;
};
const ddGrid = (l) => `<div class="dd-grid">${l.map(ddItem).join("")}</div>`;
const ddFold = (ic, title, sub, body) => `<details class="gd-fold dd-fold"><summary>${picImg(ic)}<span><b>${esc(title)}</b><small>${esc(sub)} <em data-dd-own></em></small></span></summary>${body}</details>`;

const ddHf = (l) => `<div class="dd-grid dd-hf">${l.map(([n, d, w, id, ic]) => `<button class="dd-item" data-mini="achievements:${id}">${picImg(ic)}<span><b>${esc(n)}</b><small>${esc(d)}</small>${w ? `<small class="dd-win">${esc(w)}</small>` : ""}</span></button>`).join("")}</div>`;
function ddRecHtml(o) {
  const big = [...o.mont.map(([n, ic, how, id]) => [n, ic, how, "mounts", id]), ...o.plus];
  return `<h4>The finest rewards</h4><div class="dd-big">${big.map(([n, ic, how, coll, id]) => `<button data-mini="${coll}:${id}">${picImg(ic, "", true)}<b>${esc(n)}</b><small>${esc(how)}</small></button>`).join("")}</div>
    <h4>Exchanges</h4>${o.vente.map(([n, ic, l]) => ddFold(ic, n, `${l.length} exchanges`, ddGrid(l))).join("")}
    ${o.armes.length ? `<h4>${o.txt?.armes || "Weapons"}</h4>${o.armes.map(([n, l, sub]) => ddFold(l[0][1], n, sub || "One per job", ddGrid(l))).join("")}` : ""}
    ${o.sacs.length ? `<h4>${o.txt?.sacs || "What the sacks contain"}</h4>${o.sacs.map(([n, where, ic, g]) => ddFold(ic, n, where[0].toUpperCase() + where.slice(1), `${g.map(([k, l]) => (k ? `<h5>${esc(k)}</h5>` : "") + ddGrid(l)).join("")}${o.txt || /[Ll]uminous/.test(n) ? "" : `<p class="muted small">And also, depending on the sack: materia, dyes, fireworks and items to sell.</p>`}`)).join("")}` : ""}
    ${o.butin.length ? `<h4>In the Normal version's chests</h4>${ddGrid(o.butin)}<p class="muted small">Loot is personal: open every chest, even if a teammate already did.</p>` : ""}
    <h4>Achievements</h4>${ddHf(o.hf)}${(o.hfs || []).map(([n, l, sub]) => ddFold(l[0][4], n, sub, ddHf(l))).join("")}`;
}

async function bindDonjon($tab) {
  $tab.querySelectorAll(".dd-arch figure").forEach((f) => f.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(f); } }));
  const $arch = $tab.querySelector(".dd-arch"), $rec = $tab.querySelector("[data-dd-rec]");
  if ($arch) {
    const boxes = [...$arch.querySelectorAll("input")], $n = $tab.querySelector("[data-dd-count]"), show = () => {
      const k = boxes.filter((b) => b.checked).length;
      boxes.forEach((b) => b.closest(".dd-card").classList.toggle("done", b.checked));
      $n.textContent = k === boxes.length ? "All found, well played!" : `${k} of ${boxes.length} found`;
    };
    $arch.addEventListener("click", (e) => { const f = e.target.closest(".strat-img"); if (f) openLightbox(f); });
    $arch.addEventListener("change", (e) => { const d = perso("archives"); if (e.target.checked) d[e.target.value] = 1; else delete d[e.target.value]; persoSave("archives", d); show(); });
    show();
    // Archives déjà connues de FFXIV Collect : cochées d'office
    if (state.charId) fetchOwned(state.charId, "survey_records").then((s) => { boxes.forEach((b) => { if (s.has(+b.value)) { b.checked = b.disabled = true; } }); show(); }, () => {});
  }
  if (!$rec) return;
  try { ddData ||= await getJson("/en/data/donjons.json"); } catch (e) { $rec.innerHTML = `<p class="error">Could not read the rewards: ${esc(e.message)}</p>`; return; }
  $rec.innerHTML = ddRecHtml(ddData[$rec.dataset.ddRec]); bindMiniItems($rec);
  if (!state.charId) return;
  const all = [...$rec.querySelectorAll("[data-mini]")], known = new Set;
  await Promise.all([...new Set(all.map((b) => b.dataset.mini.split(":")[0]))].map(async (c) => {
    const own = await getOwned(state.charId, c).catch(() => null); if (!own) return;
    known.add(c);
    all.forEach((b) => { const [k, id] = b.dataset.mini.split(":"); if (k === c && own.has(+id)) { b.classList.add("own"); b.title = "You already have it"; } });
  }));
  $rec.querySelectorAll(".dd-fold").forEach((f) => {
    const l = [...f.querySelectorAll("[data-mini]")].filter((b) => known.has(b.dataset.mini.split(":")[0]));
    if (l.length) f.querySelector("[data-dd-own]").textContent = `· collections: ${l.filter((b) => b.classList.contains("own")).length} of ${l.length}`;
  });
}
