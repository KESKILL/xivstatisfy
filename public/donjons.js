/* ---------- Donjons sans fond et à embranchements : poteries, archives et récompenses dans les guides ---------- */
let ddData = null;
// Nom d'un donjon dans une source -> son guide
const DD_GUIDES = [[/Palais des morts/i, "ddpalais"], [/Pilier des cieux/i, "ddpilier"], [/Eurêka Orthos/i, "ddorthos"], [/Sanctuaire des pèlerins|Verset final/i, "ddpelerins"],
  [/canalisations sildiennes/i, "vsildih"], [/mont Rokkon/i, "vrokkon"], [/île d'Aloalo/i, "valoalo"], [/Contes du Camelot/i, "vcamelot"]];
const ddGuideOf = (t) => DD_GUIDES.find(([r]) => r.test(t))?.[1] || (/embranchements|alternatif/.test(t) ? "variant" : "sansfond");
const DD_KIND = { mounts: "Monture", minions: "Mascotte", orchestrions: "Partition", emotes: "Emote", hairstyles: "Coiffure", facewear: "Lunettes", fashions: "Accessoire", bardings: "Barde", frames: "Cadre de portrait", cards: "Carte Triple Triade", outfits: "Tenue" };

// Petites fiches avec image : [icône, nom, effet]
const ddPicsHtml = (l) => `<ul class="dd-pics">${l.map(([ic, n, t]) => `<li${ic >= 100000 ? ` class="wide"` : ""}>${picImg(ic)}<span><b>${esc(n)}</b><small>${esc(t)}</small></span></li>`).join("")}</ul>`;

// Archives : [numéro, nom, chemin, quoi faire]
const ddNum = (n) => n < 37 ? (n - 1) % 12 + 1 : n - 36;
function ddArchHtml(l) {
  const done = perso("archives");
  return `<p class="dd-count" data-dd-count aria-live="polite"></p><div class="dd-arch">${l.map(([n, name, way, t]) => `<div class="dd-card" data-dd-arch="${n}">
    <figure class="strat-img" role="button" tabindex="0" aria-label="Agrandir : ${esc(name)}">${picImg(70400 + n, "", true)}</figure>
    <div><b>${ddNum(n)}. ${esc(name)}</b><small>Chemin : ${esc(way.toLowerCase())}</small><p>${esc(t)}</p>
    <label><input type="checkbox" value="${n}"${done[n] ? " checked" : ""}> Je l'ai</label></div></div>`).join("")}</div>`;
}

// Un objet : [nom, icône, prix ou « @provenance », collection, id]. Ceux des collections s'ouvrent en grand
const ddItem = ([n, ic, how, coll, id]) => {
  const small = [DD_KIND[coll], how && (how[0] === "@" ? how.slice(1) : `prix : ${how}`)].filter(Boolean).join(", "), x = `${picImg(ic)}<span><b>${esc(n)}</b>${small ? `<small>${esc(small[0].toUpperCase() + small.slice(1))}</small>` : ""}</span>`;
  return coll && coll !== "outfits" ? `<button class="dd-item" data-mini="${coll}:${id}">${x}</button>` : `<div class="dd-item">${x}</div>`;
};
const ddGrid = (l) => `<div class="dd-grid">${l.map(ddItem).join("")}</div>`;
const ddFold = (ic, title, sub, body) => `<details class="gd-fold dd-fold"><summary>${picImg(ic)}<span><b>${esc(title)}</b><small>${esc(sub)} <em data-dd-own></em></small></span></summary>${body}</details>`;

const ddHf = (l) => `<div class="dd-grid dd-hf">${l.map(([n, d, w, id, ic]) => `<button class="dd-item" data-mini="achievements:${id}">${picImg(ic)}<span><b>${esc(n)}</b><small>${esc(d)}</small>${w ? `<small class="dd-win">${esc(w)}</small>` : ""}</span></button>`).join("")}</div>`;
function ddRecHtml(o) {
  const big = [...o.mont.map(([n, ic, how, id]) => [n, ic, how, "mounts", id]), ...o.plus];
  return `<h4>Les plus belles récompenses</h4><div class="dd-big">${big.map(([n, ic, how, coll, id]) => `<button data-mini="${coll}:${id}">${picImg(ic, "", true)}<b>${esc(n)}</b><small>${esc(how)}</small></button>`).join("")}</div>
    <h4>Les échanges</h4>${o.vente.map(([n, ic, l]) => ddFold(ic, n, `${l.length} échanges`, ddGrid(l))).join("")}
    ${o.armes.length ? `<h4>${o.txt?.armes || "Les armes"}</h4>${o.armes.map(([n, l, sub]) => ddFold(l[0][1], n, sub || "Une par job", ddGrid(l))).join("")}` : ""}
    ${o.sacs.length ? `<h4>${o.txt?.sacs || "Ce que contiennent les sacs"}</h4>${o.sacs.map(([n, where, ic, g]) => ddFold(ic, n, where[0].toUpperCase() + where.slice(1), `${g.map(([k, l]) => (k ? `<h5>${esc(k)}</h5>` : "") + ddGrid(l)).join("")}${o.txt || /lumineux/.test(n) ? "" : `<p class="muted small">Et aussi, selon le sac : des matérias, des teintures, des feux d'artifice et des objets à vendre.</p>`}`)).join("")}` : ""}
    ${o.butin.length ? `<h4>Dans les coffres de la version normale</h4>${ddGrid(o.butin)}<p class="muted small">Le butin est personnel : ouvre chaque coffre, même si un équipier l'a déjà fait.</p>` : ""}
    <h4>Les hauts faits</h4>${ddHf(o.hf)}${(o.hfs || []).map(([n, l, sub]) => ddFold(l[0][4], n, sub, ddHf(l))).join("")}`;
}

async function bindDonjon($tab) {
  $tab.querySelectorAll(".dd-arch figure").forEach((f) => f.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(f); } }));
  const $arch = $tab.querySelector(".dd-arch"), $rec = $tab.querySelector("[data-dd-rec]");
  if ($arch) {
    const boxes = [...$arch.querySelectorAll("input")], $n = $tab.querySelector("[data-dd-count]"), show = () => {
      const k = boxes.filter((b) => b.checked).length;
      boxes.forEach((b) => b.closest(".dd-card").classList.toggle("done", b.checked));
      $n.textContent = k === boxes.length ? "Toutes trouvées, bravo !" : `${k} sur ${boxes.length} trouvées`;
    };
    $arch.addEventListener("click", (e) => { const f = e.target.closest(".strat-img"); if (f) openLightbox(f); });
    $arch.addEventListener("change", (e) => { const d = perso("archives"); if (e.target.checked) d[e.target.value] = 1; else delete d[e.target.value]; persoSave("archives", d); show(); });
    show();
    // Archives déjà connues de FFXIV Collect : cochées d'office
    if (state.charId) fetchOwned(state.charId, "survey_records").then((s) => { boxes.forEach((b) => { if (s.has(+b.value)) { b.checked = b.disabled = true; } }); show(); }, () => {});
  }
  if (!$rec) return;
  try { ddData ||= await getJson("/data/donjons.json"); } catch (e) { $rec.innerHTML = `<p class="error">Récompenses illisibles : ${esc(e.message)}</p>`; return; }
  $rec.innerHTML = ddRecHtml(ddData[$rec.dataset.ddRec]); bindMiniItems($rec);
  if (!state.charId) return;
  const all = [...$rec.querySelectorAll("[data-mini]")], known = new Set;
  await Promise.all([...new Set(all.map((b) => b.dataset.mini.split(":")[0]))].map(async (c) => {
    const own = await getOwned(state.charId, c).catch(() => null); if (!own) return;
    known.add(c);
    all.forEach((b) => { const [k, id] = b.dataset.mini.split(":"); if (k === c && own.has(+id)) { b.classList.add("own"); b.title = "Tu l'as déjà"; } });
  }));
  $rec.querySelectorAll(".dd-fold").forEach((f) => {
    const l = [...f.querySelectorAll("[data-mini]")].filter((b) => known.has(b.dataset.mini.split(":")[0]));
    if (l.length) f.querySelector("[data-dd-own]").textContent = `· collections : ${l.filter((b) => b.classList.contains("own")).length} sur ${l.length}`;
  });
}
