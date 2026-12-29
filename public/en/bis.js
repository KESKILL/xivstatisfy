/* ---------- Meilleur équipement (BiS) : combat, artisans, récolteurs ----------
   public/data/bis.json : pièces et matérias des ensembles publiés par The Balance (xivgear) et Teamcraft,
   noms, icônes, coûts et valeurs tirés des données du jeu. Une pièce : [emplacement, objet, matérias, HQ, sertissages sûrs]. */
const BIS_SLOT = { 0: "Weapon", 1: "Shield", 2: "Head", 3: "Body", 4: "Hands", 6: "Legs", 7: "Feet", 8: "Earrings", 9: "Necklace", 10: "Bracelet", 11: "Ring", 12: "Ring" };
const BIS_W = { r: "Relic weapon", u: "Lethal Weapon", s: "Savage weapon", a: "Crafting", haut: "The best", moyen: "Good compromise", eco: "Low budget" };
const BIS_WHY = {
  r: "With the final-stage phantom weapon (795), whose stats you choose yourself.",
  u: "With the weapon from Kefka's Ultimate raid.",
  s: "With the weapon from the last Heavyweight Savage fight.",
  a: "No Savage raiding: crafted pieces, which you can also buy on the market board.",
  haut: "The most stats possible. Expect a lot of grade XI and XII materia, and melds that often fail.",
  moyen: "Almost as good for a much lower price: fewer overmelds, with cheaper materia.",
  eco: "Everything is bought with orange scrips, with no overmelding. Enough to start at level 100.",
};
let bisData = null, bisErr = "", bisLoading = false;
const bisPick = {}; // job -> { w, v }

const bisKey = (name) => BALANCE[name]?.[0] || name;
async function loadBis() {
  if (bisData || bisLoading) return;
  bisLoading = true; bisErr = "";
  try { bisData = await getJson("/en/data/bis.json"); } catch (e) { bisErr = e.message; }
  bisLoading = false;
  document.querySelectorAll("[data-bis-body]").forEach(bisFill);
}

// Pièces déjà portées : on compare les noms lus sur le Lodestone (sans le signe HQ)
const bisNorm = (s) => (s || "").replace(/[\uE000-\uF8FF]/g, "").replace(/’/g, "'").trim().toLowerCase();
function bisWorn() { return new Set((gearState.data?.items || []).filter((i) => i.slot !== 13).map((i) => bisNorm(i.name))); }

function bisSource([slot, id], cls) {
  const [, , , src] = bisData.items[id], [t, a, b] = src, n = (x) => `<b>${num(x)}</b>`;
  if (slot === 1 && !cls) return t === "reli" ? "Obtained with the phantom sword" : "Received with the sword, in the same exchange";
  if (t === "tome") return `${n(a)} Allagan tomestones of mnemonics${b ? `, then 1 Thundersteeped ${b === 1 ? "twine" : "coating agent"}` : ""}`;
  if (t === "raid") return `Heavyweight Savage, fight ${a}, or ${n(b)} books (volume ${a})`;
  if (t === "norm") return "Heavyweight raid, Normal difficulty";
  if (t === "reli") return `Phantom weapon, final stage · <button class="linkish" data-open-guide="relique">see the steps</button>`;
  if (t === "ulti") return "1 totem from Kefka's Ultimate raid";
  if (t === "xtrm") return "Doomtrain extreme trial";
  if (t === "craft") return "Crafted, or bought on the market board";
  if (t === "metier") return "Crafted in HQ (3-star recipe), or bought on the market board";
  if (t === "cosm") return `Cosmic Exploration relic tool · <button class="linkish" data-open-guide="routils">see the steps</button>`;
  if (t === "assi") return `${n(slot < 2 ? 500 : slot === 3 ? 900 : slot > 10 ? 220 : 300)} orange scrips ${cls === "dol" ? "gatherer" : "crafter"}`;
  return "";
}
function bisMats(piece) {
  const [, , mats, , sure] = piece;
  if (!mats.length) return "";
  // Matérias identiques à la suite : une seule ligne ; les sertissages forcés sont à part
  const rows = [];
  mats.forEach((id, i) => {
    const hard = sure !== undefined && i >= sure, last = rows.at(-1);
    if (last && last.id === id && last.hard === hard) last.n++; else rows.push({ id, hard, n: 1 });
  });
  const line = (r) => { const [name, stat, val, ic] = bisData.mats[r.id]; return `<li title="${esc(name)}"><img src="${ICON6(String(ic).padStart(6, "0"))}" alt="" loading="lazy">${r.n > 1 ? `${r.n} × ` : ""}${esc(stat)} +${val} <small>${esc(name.split(" ").at(-1))}</small></li>`; };
  const ok = rows.filter((r) => !r.hard), hard = rows.filter((r) => r.hard);
  return `<ul class="bis-mats">${ok.map(line).join("")}</ul>${hard.length ? `<ul class="bis-mats hard"><li class="bis-hard">By overmelding:</li>${hard.map(line).join("")}</ul>` : ""}`;
}
// Ce qu'il reste à réunir, sans compter les pièces déjà portées
function bisShopping(set, have, cls) {
  const T = { tome: 0, fib: 0, ag: 0, assi: 0 }, reg = {}, mat = {};
  for (const p of set.g) {
    if (have(p)) continue;
    p[2].forEach((m) => { mat[m] = (mat[m] || 0) + 1; });
    const [t, a, b] = bisData.items[p[1]][3];
    if (t === "tome") { T.tome += a; if (b === 1) T.fib++; if (b === 2) T.ag++; }
    if (t === "raid" && !(p[0] === 1)) reg[a] = (reg[a] || 0) + b;
    if (t === "assi") T.assi += p[0] < 2 ? 500 : p[0] === 3 ? 900 : p[0] > 10 ? 220 : 300;
  }
  const L = [];
  if (T.tome) L.push(`<b>${num(T.tome)}</b> Allagan tomestones of mnemonics`);
  if (T.fib) L.push(`<b>${T.fib}</b> Thundersteeped twine${T.fib > 1 ? "s" : ""}${T.fib > 1 ? "s" : ""} and <b>${T.ag}</b> Thundersteeped glaze${T.ag > 1 ? "s" : ""}${T.ag > 1 ? "s" : ""}`);
  if (Object.keys(reg).length) L.push(`Heavyweight books, if nothing drops: ${Object.entries(reg).map(([k, v]) => `tome ${k} × <b>${v}</b>`).join(", ")}`);
  if (T.assi) L.push(`<b>${num(T.assi)}</b> orange scrips ${cls === "dol" ? "gatherer" : "crafter"}`);
  const M = Object.entries(mat).sort((a, b) => b[1] - a[1]);
  if (!L.length && !M.length) return "";
  return `<details class="bis-shop"><summary>What you still need to gather</summary>${L.length ? `<ul>${L.map((x) => `<li>${x}</li>`).join("")}</ul>` : ""}
    ${M.length ? `<p class="small"><b>Materia</b>${cls ? " (count some extra: a failed overmeld destroys the materia)" : ""}</p><ul class="bis-mats wide">${M.map(([id, n]) => {
      const [name, stat, val, ic] = bisData.mats[id];
      return `<li><img src="${ICON6(String(ic).padStart(6, "0"))}" alt="" loading="lazy">${n} × ${esc(name)} <small>${esc(stat)} +${val}</small></li>`;
    }).join("")}</ul>` : ""}</details>`;
}

function bisBody(name) {
  if (bisErr) return `<p class="error">Sets can't be read: ${esc(bisErr)}</p>`;
  if (!bisData) { loadBis(); return `<p class="loading">Loading gear sets…</p>`; }
  const J = bisData.jobs[bisKey(name)];
  if (!J) return `<p class="muted">No published set for this job.</p>`;
  const P = bisPick[name] ||= {}, ws = [...new Set(J.sets.map((s) => s.w))];
  if (!ws.includes(P.w)) P.w = ws[0];
  const vs = J.sets.filter((s) => s.w === P.w), set = vs.find((s) => s.v === P.v) || vs[0];
  P.v = set.v;
  const worn = bisWorn(), have = (p) => worn.has(bisNorm(bisData.items[p[1]][0])), got = set.g.filter(have).length;
  const slot = (p) => p[0] === 0 && J.c ? "Main tool" : p[0] === 1 && J.c ? "Secondary tool" : BIS_SLOT[p[0]];
  const food = bisData.items[set.p];
  const T = set.t && (J.c === "doh" ? ["Craftsmanship", "Control", "PS"] : ["Gathering", "Perception", "PR"]);
  return `<div class="bis-pick">
      ${ws.length > 1 ? `<div class="seg" role="group" aria-label="Set type">${ws.map((w) => `<button class="${w === P.w ? "active" : ""}" data-bis-w="${w}">${BIS_W[w]}</button>`).join("")}</div>` : ""}
      ${vs.length > 1 ? `<label>${J.c ? "Version" : "Speed"} <select data-bis-v>${vs.map((s) => `<option ${s === set ? "selected" : ""}>${esc(s.v)}</option>`).join("")}</select></label>` : ""}</div>
    <p>${BIS_WHY[P.w]}${set.w === "s" && ws.length === 1 && !J.c ? " The site has not published a version with the relic or Ultimate weapon for this job yet." : ""}
      ${vs.length === 1 && /^\d/.test(set.v) ? `Target recast time: ${esc(set.v)}.` : ""}</p>
    ${T ? `<div class="kpis bis-kpis">${T.map((l, i) => `<div class="kpi"><b>${num(set.t[i])}</b><span>${l}</span></div>`).join("")}</div>` : ""}
    ${got ? `<p class="bis-got"><b>${got} of ${set.g.length} piece${got > 1 ? "s" : ""}</b> already worn${got > 1 ? "s" : ""}.</p>` : ""}
    <div class="bis-grid">${set.g.map((p) => {
      const [nm, il, ic, , lv] = bisData.items[p[1]], ico = ICON6(String(ic).padStart(6, "0"));
      return `<div class="bis-it ${have(p) ? "have" : ""}">
        <div class="strat-img bis-ic" role="button" tabindex="0" title="Enlarge"><img src="${ico.replace(".tex", "_hr1.tex")}" alt="" loading="lazy"></div>
        <div class="bis-tx"><small class="muted">${slot(p)}${have(p) ? ` · <span class="bis-ok">✓ worn</span>` : ""}</small>
          <b>${esc(nm)}${p[3] ? " <small>HQ</small>" : ""}</b>
          ${p[0] === 0 && set.r ? `<div class="bis-rel">To choose on the weapon: ${set.r.map(([k, v]) => `${esc(k)} <b>${v}</b>`).join(", ")}</div>` : ""}
          ${bisMats(p)}<div class="bis-src">${bisSource(p, J.c)}</div></div>
        <span class="bis-il"><small>ilvl</small> ${il}${lv ? `<small class="gear-lv">Level ${lv}</small>` : ""}</span></div>`;
    }).join("")}</div>
    <div class="bis-food"><img src="${ICON6(String(food[2]).padStart(6, "0"))}" alt="" loading="lazy"><span>Recommended food: <b>${esc(food[0])}</b> (HQ)</span></div>
    ${name === "Fisher" ? `<p class="small muted">The biggest fish need 4,570 Gathering.</p>` : ""}
    ${bisShopping(set, have, J.c)}
    <p class="muted small">Set from <a href="${esc(J.b)}" target="_blank" rel="noopener">${J.c ? "Teamcraft" : "The Balance"} ↗</a>${set.u || J.u ? `, details on <a href="${esc(set.u || J.u)}" target="_blank" rel="noopener">xivgear ↗</a>` : ""}, ${esc(J.d)} version. Sets change with game updates: check the site before spending a lot.</p>`;
}
function bisFill($b) {
  const name = $b.dataset.bisBody;
  $b.innerHTML = bisBody(name);
  const P = bisPick[name];
  $b.querySelectorAll("[data-bis-w]").forEach((x) => x.addEventListener("click", () => { P.w = x.dataset.bisW; bisFill($b); $b.querySelector(`[data-bis-w="${P.w}"]`)?.focus({ preventScroll: true }); }));
  $b.querySelector("[data-bis-v]")?.addEventListener("change", (e) => { P.v = e.target.value; bisFill($b); $b.querySelector("[data-bis-v]")?.focus({ preventScroll: true }); });
  $b.querySelectorAll("[data-open-guide]").forEach((x) => x.addEventListener("click", () => { $modal.classList.add("hidden"); openGuide(x.dataset.openGuide); }));
  const inModal = $b.closest(".modal");
  $b.querySelectorAll(".bis-ic").forEach((f) => {
    if (!inModal) f.addEventListener("click", () => openLightbox(f)); // la fenêtre des guides agrandit déjà ses images
    f.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(f); } });
  });
}

// Panneau de l'onglet Jobs : tous les jobs de combat, les artisans et les récolteurs
const BIS_FIELD = ["Carpenter", "Blacksmith", "Armorer", "Goldsmith", "Leatherworker", "Weaver", "Alchemist", "Culinarian", "Miner", "Botanist", "Fisher"];
const bisHas = (name) => !!BALANCE[name] || BIS_FIELD.includes(name);
const bisJobs = () => state.char.roles.flatMap((r) => r.jobs.filter((j) => bisHas(j.name)).map((j) => ({ ...j, role: r.role })));
function bisJobCur() {
  const saved = localStorage.getItem("bisJob:" + state.charId);
  return bisJobs().some((j) => j.name === saved) ? saved : defaultGuideJob();
}
function bisPanelHtml() {
  const jobs = bisJobs(), cur = bisJobCur();
  if (!jobs.length) return "";
  return `<details class="panel bis-panel" id="bisPanel"${localStorage.getItem("bisOpen") === "1" ? " open" : ""}><summary class="bis-sum"><h2>Best gear (BiS)</h2><span class="muted small" id="bisSum">${esc(cur)}</span></summary><div class="gear-head">
      <label class="bis-job"><img src="${esc(jobs.find((j) => j.name === cur)?.icon || "")}" alt=""><select id="bisJob" aria-label="Job">${[...new Set(jobs.map((j) => j.role))].map((r) => `<optgroup label="${esc(r)}">${jobs.filter((j) => j.role === r).map((j) =>
        `<option value="${esc(j.name)}" ${j.name === cur ? "selected" : ""}>${esc(j.name)}</option>`).join("")}</optgroup>`).join("")}</select></label></div>
    <div data-bis-body="${esc(cur)}"></div></details>`;
}
function bisShow(name, scroll) {
  localStorage.setItem("bisJob:" + state.charId, name);
  const $p = document.getElementById("bisPanel"); if (!$p) return;
  if (scroll) $p.open = true;
  $p.querySelector("#bisSum").textContent = name; $p.querySelector("#bisJob").value = name;
  $p.querySelector(".bis-job img").src = bisJobs().find((j) => j.name === name)?.icon || "";
  const $b = $p.querySelector("[data-bis-body]"); $b.dataset.bisBody = name; bisFill($b);
  if (scroll) window.scrollTo({ top: $p.getBoundingClientRect().top + scrollY - 90, behavior: "smooth" });
}
function bindBis($root) {
  $root.querySelectorAll("[data-bis-body]").forEach(bisFill);
  $root.querySelector("#bisPanel")?.addEventListener("toggle", (e) => localStorage.setItem("bisOpen", e.target.open ? "1" : "0"));
  $root.querySelector("#bisJob")?.addEventListener("change", (e) => bisShow(e.target.value));
  $root.querySelectorAll("[data-bis]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); bisShow(b.dataset.bis, true); }));
}
