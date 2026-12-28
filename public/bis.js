/* ---------- Meilleur équipement (BiS) : combat, artisans, récolteurs ----------
   public/data/bis.json : pièces et matérias des ensembles publiés par The Balance (xivgear) et Teamcraft,
   noms, icônes, coûts et valeurs tirés des données du jeu. Une pièce : [emplacement, objet, matérias, HQ, sertissages sûrs]. */
const BIS_SLOT = { 0: "Arme", 1: "Bouclier", 2: "Tête", 3: "Torse", 4: "Mains", 6: "Jambes", 7: "Pieds", 8: "Boucles d'oreilles", 9: "Collier", 10: "Bracelet", 11: "Bague", 12: "Bague" };
const BIS_W = { r: "Arme relique", u: "Arme fatale", s: "Arme sadique", a: "Artisanat", haut: "Le meilleur", moyen: "Bon compromis", eco: "Petit budget" };
const BIS_WHY = {
  r: "Avec l'arme fantôme au dernier stade (795), dont tu choisis toi-même les statistiques.",
  u: "Avec l'arme du raid fatal de Kefka.",
  s: "Avec l'arme du dernier combat sadique des poids lourds.",
  a: "Sans raid sadique : des pièces fabriquées, que tu peux aussi acheter au comptoir de vente.",
  haut: "Le plus de statistiques possible. Compte beaucoup de matérias XI et XII, et des sertissages qui échouent souvent.",
  moyen: "Presque aussi bon pour un prix bien plus bas : moins de sertissages forcés, avec des matérias moins chères.",
  eco: "Tout s'achète avec des assignats orange, sans aucun sertissage forcé. De quoi débuter au niveau 100.",
};
let bisData = null, bisErr = "", bisLoading = false;
const bisPick = {}; // job -> { w, v }

const bisKey = (name) => BALANCE[name]?.[0] || name;
async function loadBis() {
  if (bisData || bisLoading) return;
  bisLoading = true; bisErr = "";
  try { bisData = await getJson("/data/bis.json"); } catch (e) { bisErr = e.message; }
  bisLoading = false;
  document.querySelectorAll("[data-bis-body]").forEach(bisFill);
}

// Pièces déjà portées : on compare les noms lus sur le Lodestone (sans le signe HQ)
const bisNorm = (s) => (s || "").replace(/[\uE000-\uF8FF]/g, "").replace(/’/g, "'").trim().toLowerCase();
function bisWorn() { return new Set((gearState.data?.items || []).filter((i) => i.slot !== 13).map((i) => bisNorm(i.name))); }

function bisSource([slot, id], cls) {
  const [, , , src] = bisData.items[id], [t, a, b] = src, n = (x) => `<b>${num(x)}</b>`;
  if (slot === 1 && !cls) return t === "reli" ? "Obtenu avec l'épée fantôme" : "Reçu avec l'épée, dans le même échange";
  if (t === "tome") return `${n(a)} mémoquartz mnémoniques${b ? `, puis 1 ${b === 1 ? "fibre renforcée" : "agent solidifiant"} du tonnerre fracassant` : ""}`;
  if (t === "raid") return `Poids lourds sadique, match ${a}, ou ${n(b)} registres (tome ${a})`;
  if (t === "norm") return "Raid poids lourds, difficulté normale";
  if (t === "reli") return `Arme fantôme, dernier stade · <button class="linkish" data-open-guide="relique">voir les étapes</button>`;
  if (t === "ulti") return "1 totem du raid fatal de Kefka";
  if (t === "xtrm") return "Défi extrême de Glasya-Labolas";
  if (t === "craft") return "Fabriqué, ou acheté au comptoir de vente";
  if (t === "metier") return "Fabriqué en HQ (recette 3 étoiles), ou acheté au comptoir de vente";
  if (t === "cosm") return `Outil relique de l'exploration cosmique · <button class="linkish" data-open-guide="routils">voir les étapes</button>`;
  if (t === "assi") return `${n(slot < 2 ? 500 : slot === 3 ? 900 : slot > 10 ? 220 : 300)} assignats orange ${cls === "dol" ? "de récolteur" : "d'artisan"}`;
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
  return `<ul class="bis-mats">${ok.map(line).join("")}</ul>${hard.length ? `<ul class="bis-mats hard"><li class="bis-hard">En forçant :</li>${hard.map(line).join("")}</ul>` : ""}`;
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
  if (T.tome) L.push(`<b>${num(T.tome)}</b> mémoquartz mnémoniques`);
  if (T.fib) L.push(`<b>${T.fib}</b> fibre${T.fib > 1 ? "s" : ""} renforcée${T.fib > 1 ? "s" : ""} et <b>${T.ag}</b> agent${T.ag > 1 ? "s" : ""} solidifiant${T.ag > 1 ? "s" : ""} du tonnerre fracassant`);
  if (Object.keys(reg).length) L.push(`Registres des poids lourds, si rien ne tombe : ${Object.entries(reg).map(([k, v]) => `tome ${k} × <b>${v}</b>`).join(", ")}`);
  if (T.assi) L.push(`<b>${num(T.assi)}</b> assignats orange ${cls === "dol" ? "de récolteur" : "d'artisan"}`);
  const M = Object.entries(mat).sort((a, b) => b[1] - a[1]);
  if (!L.length && !M.length) return "";
  return `<details class="bis-shop"><summary>Ce qu'il te reste à réunir</summary>${L.length ? `<ul>${L.map((x) => `<li>${x}</li>`).join("")}</ul>` : ""}
    ${M.length ? `<p class="small"><b>Matérias</b>${cls ? " (compte-en plus : un sertissage forcé qui rate détruit la matéria)" : ""}</p><ul class="bis-mats wide">${M.map(([id, n]) => {
      const [name, stat, val, ic] = bisData.mats[id];
      return `<li><img src="${ICON6(String(ic).padStart(6, "0"))}" alt="" loading="lazy">${n} × ${esc(name)} <small>${esc(stat)} +${val}</small></li>`;
    }).join("")}</ul>` : ""}</details>`;
}

function bisBody(name) {
  if (bisErr) return `<p class="error">Ensembles illisibles : ${esc(bisErr)}</p>`;
  if (!bisData) { loadBis(); return `<p class="loading">Chargement des ensembles…</p>`; }
  const J = bisData.jobs[bisKey(name)];
  if (!J) return `<p class="muted">Pas d'ensemble publié pour ce job.</p>`;
  const P = bisPick[name] ||= {}, ws = [...new Set(J.sets.map((s) => s.w))];
  if (!ws.includes(P.w)) P.w = ws[0];
  const vs = J.sets.filter((s) => s.w === P.w), set = vs.find((s) => s.v === P.v) || vs[0];
  P.v = set.v;
  const worn = bisWorn(), have = (p) => worn.has(bisNorm(bisData.items[p[1]][0])), got = set.g.filter(have).length;
  const slot = (p) => p[0] === 0 && J.c ? "Outil principal" : p[0] === 1 && J.c ? "Outil secondaire" : BIS_SLOT[p[0]];
  const food = bisData.items[set.p];
  const T = set.t && (J.c === "doh" ? ["Habileté", "Contrôle", "PS"] : ["Collecte", "Savoir-faire", "PR"]);
  return `<div class="bis-pick">
      ${ws.length > 1 ? `<div class="seg" role="group" aria-label="Type d'ensemble">${ws.map((w) => `<button class="${w === P.w ? "active" : ""}" data-bis-w="${w}">${BIS_W[w]}</button>`).join("")}</div>` : ""}
      ${vs.length > 1 ? `<label>${J.c ? "Version" : "Vitesse"} <select data-bis-v>${vs.map((s) => `<option ${s === set ? "selected" : ""}>${esc(s.v)}</option>`).join("")}</select></label>` : ""}</div>
    <p>${BIS_WHY[P.w]}${set.w === "s" && ws.length === 1 && !J.c ? " Le site n'a pas encore publié de version avec l'arme relique ou fatale pour ce job." : ""}
      ${vs.length === 1 && /^\d/.test(set.v) ? `Temps de recharge visé : ${esc(set.v)}.` : ""}</p>
    ${T ? `<div class="kpis bis-kpis">${T.map((l, i) => `<div class="kpi"><b>${num(set.t[i])}</b><span>${l}</span></div>`).join("")}</div>` : ""}
    ${got ? `<p class="bis-got"><b>${got} pièce${got > 1 ? "s" : ""} sur ${set.g.length}</b> déjà portée${got > 1 ? "s" : ""}.</p>` : ""}
    <div class="bis-grid">${set.g.map((p) => {
      const [nm, il, ic, , lv] = bisData.items[p[1]], ico = ICON6(String(ic).padStart(6, "0"));
      return `<div class="bis-it ${have(p) ? "have" : ""}">
        <div class="strat-img bis-ic" role="button" tabindex="0" title="Agrandir"><img src="${ico.replace(".tex", "_hr1.tex")}" alt="" loading="lazy"></div>
        <div class="bis-tx"><small class="muted">${slot(p)}${have(p) ? ` · <span class="bis-ok">✓ portée</span>` : ""}</small>
          <b>${esc(nm)}${p[3] ? " <small>HQ</small>" : ""}</b>
          ${p[0] === 0 && set.r ? `<div class="bis-rel">À choisir sur l'arme : ${set.r.map(([k, v]) => `${esc(k)} <b>${v}</b>`).join(", ")}</div>` : ""}
          ${bisMats(p)}<div class="bis-src">${bisSource(p, J.c)}</div></div>
        <span class="bis-il"><small>ilvl</small> ${il}${lv ? `<small class="gear-lv">Niveau ${lv}</small>` : ""}</span></div>`;
    }).join("")}</div>
    <div class="bis-food"><img src="${ICON6(String(food[2]).padStart(6, "0"))}" alt="" loading="lazy"><span>Plat conseillé : <b>${esc(food[0])}</b> (HQ)</span></div>
    ${name === "Pêcheur" ? `<p class="small muted">Les plus gros poissons demandent 4 570 en Collecte.</p>` : ""}
    ${bisShopping(set, have, J.c)}
    <p class="muted small">Ensemble de <a href="${esc(J.b)}" target="_blank" rel="noopener">${J.c ? "Teamcraft" : "The Balance"} ↗</a>${set.u || J.u ? `, détail sur <a href="${esc(set.u || J.u)}" target="_blank" rel="noopener">xivgear ↗</a>` : ""}, version de ${esc(J.d)}.
      Les ensembles changent avec les mises à jour du jeu : vérifie sur le site avant une grosse dépense.</p>`;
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
const BIS_FIELD = ["Menuisier", "Forgeron", "Armurier", "Orfèvre", "Tanneur", "Couturier", "Alchimiste", "Cuisinier", "Mineur", "Botaniste", "Pêcheur"];
const bisHas = (name) => !!BALANCE[name] || BIS_FIELD.includes(name);
const bisJobs = () => state.char.roles.flatMap((r) => r.jobs.filter((j) => bisHas(j.name)).map((j) => ({ ...j, role: r.role })));
function bisJobCur() {
  const saved = localStorage.getItem("bisJob:" + state.charId);
  return bisJobs().some((j) => j.name === saved) ? saved : defaultGuideJob();
}
function bisPanelHtml() {
  const jobs = bisJobs(), cur = bisJobCur();
  if (!jobs.length) return "";
  return `<details class="panel bis-panel" id="bisPanel"${localStorage.getItem("bisOpen") === "1" ? " open" : ""}><summary class="bis-sum"><h2>Meilleur équipement (BiS)</h2><span class="muted small" id="bisSum">${esc(cur)}</span></summary><div class="gear-head">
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
