/* ---------- Fiches des collections : voir l'objet en grand ----------
   Images officielles du jeu. /data/looks.json : coiffures par peuple et sexe, pièces des bardes, couleurs des lunettes, noms anglais (pour le lien photo). */
const LOOK_RACES = ["Hyurois", "Hyurgoth", "Élézen", "Lalafell", "Miqo'te", "Roegadyn", "Ao Ra", "Hrothgar", "Viéra"];
const LOOK_BIG = ["hairstyles", "facewear", "bardings", "emotes", "spells", "relics"]; // pas de grande image chez FFXIV Collect
let lookData = null, lookWait = null;
const loadLooks = () => lookWait ||= getJson("/data/looks.json").then((d) => { lookData = d; }, (e) => { lookWait = null; throw e; });
const lookName = (k) => `${LOOK_RACES[k >> 1]} ${k % 2 ? "♀" : "♂"}`;
// Peuple et sexe du personnage affiché -> numéro de l'image (0 à 17), ou -1
function lookMine() {
  const t = (state.char?.infos || []).find(([k]) => /Sexe/i.test(k))?.[1] || "";
  const r = /hyurgoth/i.test(t) ? 1 : [/hyur/i, null, /l[ée]z/i, /lala/i, /miqo/i, /roe/i, /\bao\b|\bau ra\b/i, /hroth/i, /vi[ée]ra/i].findIndex((x) => x?.test(t));
  return r < 0 ? -1 : r * 2 + (t.includes("♀") ? 1 : 0);
}
const lookFig = (src, cap = "", cls = "") => `<figure class="lk-fig ${cls}"><div class="strat-img lk-big" role="button" tabindex="0" title="Cliquer pour agrandir"><img src="${esc(src)}" alt="${esc(cap)}"><span class="zoom-hint">⤢</span></div>${cap ? `<figcaption>${esc(cap)}</figcaption>` : ""}</figure>`;
// Rangée de petites images : un clic change la grande
const lookStrip = (list, cur) => list.length < 2 ? "" : `<div class="lk-strip" role="group" aria-label="Autres versions">${list.map(([ic, name], n) =>
  `<button data-look="${n}" class="${n === cur ? "active" : ""}" title="${esc(name)}" aria-label="${esc(name)}" aria-pressed="${n === cur}"><img src="${picUrl(ic, true)}" alt="" loading="lazy"></button>`).join("")}</div>`;
const lookPhoto = (en) => `<p class="lk-photo"><a class="ghost small" href="https://ffxiv.consolegameswiki.com/mediawiki/index.php?search=${encodeURIComponent(en)}" target="_blank" rel="noopener">📷 Le voir porté ou en action (wiki, en anglais) ↗</a></p>`;

/* ----- Hauts faits : la récompense ; orchestrions : écouter ----- */
function achReward(i) {
  if (!i.reward) return null;
  if (i.reward.title) { const f = lookMine() % 2 === 1; return { kind: "title", name: (f && i.reward.title.female_name) || i.reward.title.name }; }
  const x = toolData.recompenses?.d?.[i.id];
  return x ? { kind: x[2] || "item", name: x[0], icon: x[1], id: x[3] } : { kind: "item", name: i.reward.name };
}
const REWARDS = [["", "Récompense : peu importe"], ["any", "Avec une récompense"], ["title", "Un titre"], ["thing", "Un objet"], ["mounts", "Une monture"], ["minions", "Une mascotte"]];
const rewardSelectHtml = () => state.coll !== "achievements" ? "" : `<select id="reward" aria-label="Récompense">${REWARDS.map(([k, l]) => `<option value="${k}" ${k === (state.reward || "") ? "selected" : ""}>${l}</option>`).join("")}</select>`;
function rewardOk(i) { if (state.coll !== "achievements" || !state.reward) return true; const r = achReward(i); return !!r && (state.reward === "any" || (state.reward === "thing" ? r.kind !== "title" : r.kind === state.reward)); }
function rewardBadge(i) { if (state.coll !== "achievements" || !i.reward) return ""; loadToolData("recompenses"); const r = achReward(i); return r.kind === "title" ? `<span class="ach-rw t" title="Titre : ${esc(r.name)}">T</span>` : r.icon ? `<span class="ach-rw" title="${esc(r.name)}">${picImg(r.icon)}</span>` : ""; }
const rewardHtml = (i) => { const r = achReward(i); return !r ? "" : `<div id="lookBox" class="rw-box"><h2>🎁 Récompense</h2>${r.kind === "title" ? `<p class="rw-title">${esc(r.name)}</p><p class="muted small">Un titre à afficher avec ton nom.</p>` : r.icon ? lookFig(picUrl(r.icon, true), r.name, "lk-icon") : `<p class="rw-title">${esc(r.name)}</p>`}</div>`; };

const lookHtml = (i, coll) => coll === "achievements" ? rewardHtml(i)
  : coll === "orchestrions" ? `<p class="lk-photo"><a class="ghost" id="lookYt" href="https://www.youtube.com/results?search_query=${encodeURIComponent("FFXIV OST " + i.name)}" target="_blank" rel="noopener">▶ Écouter le morceau (recherche YouTube) ↗</a></p>`
  : LOOK_BIG.includes(coll) ? `<div id="lookBox">${lookFig(i.icon, "", "lk-icon")}</div>`
  : i.image && i.image !== i.icon ? `<div id="lookBox">${lookFig(i.image)}</div>` : "";
function lookBind($b) {
  // Le clic est déjà géré pour toute la fiche (app.js) : ici, seulement le clavier
  $b.querySelectorAll(".lk-big").forEach((f) => f.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(f); } }));
}
async function fillLook(i, coll) {
  if (coll === "orchestrions") { // le titre anglais donne de meilleurs résultats
    const r = await getJson(`${COLLECT}/orchestrions/${i.id}?language=en`).catch(() => null), $a = document.getElementById("lookYt");
    if (r?.name && $a) $a.href = "https://www.youtube.com/results?search_query=" + encodeURIComponent("FFXIV OST " + r.name);
    return;
  }
  if (coll === "achievements" && i.reward && !i.reward.title && !toolData.recompenses?.d) { // fiche ouverte depuis une autre page
    loadToolData("recompenses"); for (let n = 0; n < 40 && toolData.recompenses.loading; n++) await new Promise((r) => setTimeout(r, 100));
    const $o = document.getElementById("lookBox"); if (!$o || !toolData.recompenses.d) return; $o.outerHTML = rewardHtml(i);
  }
  const $b = document.getElementById("lookBox");
  if (!$b) return;
  lookBind($b);
  if (coll === "achievements") { // monture, mascotte… : sa grande image
    const r = achReward(i); if (!r?.id) return;
    const it = (await getCatalog(r.kind).catch(() => [])).find((x) => x.id === r.id);
    if (it?.image && $b.isConnected) { $b.innerHTML = `<h2>🎁 Récompense</h2>${lookFig(it.image, `${it.name} (${norm(collLabel(r.kind)).replace(/s$/, "")})`)}`; lookBind($b); }
    return;
  }
  if (coll === "relics") { // une relique est un objet du jeu : son nom anglais sert au lien photo
    const r = await getJson(`${XIV}/sheet/Item/${i.id}?language=en&fields=Name`).catch(() => null);
    if (r?.fields?.Name && $b.isConnected) $b.insertAdjacentHTML("beforeend", lookPhoto(r.fields.Name));
    return;
  }
  if (!["hairstyles", "facewear", "bardings", "emotes"].includes(coll)) return;
  try { await loadLooks(); } catch { return; } // sans ces données, l'icône agrandie reste
  if (!$b.isConnected) return;
  if (coll === "emotes") { const n = lookData.emote[i.id]; if (n) $b.insertAdjacentHTML("beforeend", lookPhoto(n)); return; }
  if (coll === "bardings") {
    const x = lookData.bard[i.id];
    if (!x) return;
    const parts = [["Tête", x[1]], ["Corps", x[2]], ["Pattes", x[3]]].filter(([, ic]) => ic);
    $b.innerHTML = `<div class="lk-parts">${parts.map(([n, ic]) => lookFig(picUrl(ic, true), n, "lk-icon")).join("")}</div>${lookPhoto(x[0])}`;
    return lookBind($b);
  }
  const hair = coll === "hairstyles", x = hair ? lookData.hair[i.id] : lookData.wear[i.id];
  if (!x) return;
  const list = hair ? x.map((ic, k) => [ic, lookName(k), k]).filter(([ic]) => ic) : x.slice(1);
  const mine = hair ? list.findIndex(([, , k]) => k === lookMine()) : 0;
  const draw = (n, note = "") => {
    $b._look = list[n]; $b.dispatchEvent(new Event("look")); // la 3D suit l'image choisie
    $b.innerHTML = lookFig(picUrl(list[n][0], true), list[n][1], hair ? "" : "lk-icon") + note + lookStrip(list, n) + (hair ? "" : lookPhoto(x[0]));
    lookBind($b);
    $b.querySelectorAll("[data-look]").forEach((b) => b.addEventListener("click", () => { draw(Number(b.dataset.look), note); $b.querySelector(`[data-look="${b.dataset.look}"]`)?.focus({ preventScroll: true }); }));
  };
  draw(Math.max(0, mine), hair && mine < 0 && lookMine() >= 0 ? `<p class="muted small">Le jeu n'a pas d'image de cette coiffure pour ${esc(lookName(lookMine()))} : elle n'existe sans doute pas pour ton personnage.</p>` : "");
}
