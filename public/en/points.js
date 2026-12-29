/* ---------- Eurêka : quêtes de Krile, et Lunule : points d'observation, notes et quêtes, avec leurs coordonnées ----------
   Noms, cartes, éthérites et images : données du jeu (XIVAPI). Positions et étapes : ffxiv.consolegameswiki.com. */
const PT_WIKI = "https://ffxiv.consolegameswiki.com/wiki/";
const ptUi = { lu: "pts", on: "" };
// Carte : [nom, fichier, échelle, [éthérites : x, y, nom]]
const PT_MAPS = {
  e1: ["Eureka Anemos", "z3fa/00", 100, [[18.7, 32.4, "Port Surgate"], [14, 12.3, "aetheryte to the north-west"], [30.2, 20.5, "aetheryte to the east"]]],
  e2: ["Eureka Pagos", "z3fb/00", 100, [[3.6, 24.7, "Icepoint"], [7.4, 15, "aetheryte to the north-west"], [28.4, 15.6, "aetheryte to the east"], [23.4, 27.5, "aetheryte to the south"]]],
  e3: ["Eureka Pyros", "z3fc/00", 100, [[16.4, 24.4, "Northpoint"], [24, 37.4, "aetheryte to the south"], [24, 17.6, "aetheryte in the center"], [12.6, 9, "aetheryte to the north-west"]]],
  e4: ["Eureka Hydatos", "z3fd/01", 100, [[20.3, 13.5, "Central Point"], [9.7, 28, "aetheryte to the west"], [37.1, 22.7, "aetheryte to the east"]]],
  sud: ["South Horn", "o6b1/01", 100, [[38.1, 7.6, "Expedition Base Camp"], [18, 9.3, "The Wanderer's Haven"], [14.3, 19.1, "Crystallized Caverns"], [27.6, 27.6, "Eldergrowth"], [13.8, 27.1, "Stonemarsh"]]],
  nord: ["North Horn", "o6b2/01", 100, [[39.1, 39.1, "North Horn Base Camp"], [28.6, 10.4, "Sinking Sanctuary"], [10.5, 33.4, "Suspended Masonry"], [13.7, 12.7, "Moldering Outskirts"], [21.2, 20.7, "Unhallowed Hamlet"], [30.5, 32.1, "The Crown of Karnak"]]],
  sous: ["Subterrane, under the north of the island", "o6b2/17", 100, []],
  ville: ["Phantom Village", "o6e1/00", 400, []]
};
// Quêtes d'Eurêka. Étape : [texte] ou [texte, x, y]
const EU_QUESTS = {
  1: { open: ["And We Shall Call It Eureka", "Galiena, at Rhalgr's Reach", 9.8, 12.5], q: [
    [1, "The Magia Board", [["Talk to Krile, then to Gerolt, at the camp."], ["Kill an enemy, any enemy, to get a protean crystal, and give it to Krile."]], "the Magia Board, weapon and armor upgrades"],
    [3, "The Ocular", [["Talk to Krile."], ["Touch the Confluence, in the Early Natural History Society Observatory. Go during the day: at night, enemies appear in the building.", 13.5, 20.2], ["Go back to Krile."]], "the 2nd magicite"],
    [5, "The Orchard", [["Talk to Krile."], ["Touch the Confluence in the Orchard, at the foot of the big cliff.", 24.4, 23.1], ["Go back to Krile."]], "the 3rd magicite"],
    [13, "The Val River Swale", [["Talk to Krile."], ["Touch the Confluence in the Val River Swale.", 20.9, 13], ["Go back to Krile."]], "the 4th magicite"],
    [17, "The control room", [["Talk to Krile."], ["Touch the Confluence in Uncanny Valley.", 32.8, 18.3], ["Go back to Krile."], ["Touch the Aethernet Relay, in Aethernet Control.", 25.5, 16.1], ["Gather 99 Anemos crystals and touch it again."], ["Go back to Krile."]], "the 5th magicite and the quest leading to Pagos"]] },
  2: { open: ["And We Shall Call It Pagos", "in Kugane, once the Anemos story is finished", 8.5, 14.2], q: [
    [20, "Arrival", [["Talk to Krile, at the camp."]], ""],
    [21, "The Cones", [["Talk to Krile."], ["Touch the Depleted Aetherial Stream, at the top of the hill.", 16.5, 28.8], ["Go back to Krile."]], ""],
    [23, "The middle course of the Val", [["Talk to Krile."], ["Touch the Depleted Aetherial Stream.", 26.7, 30.7], ["Go back to Krile."]], ""],
    [25, "The Eastern Edge", [["Talk to Krile."], ["Touch the magicite.", 30.9, 20.7], ["Examine the point of interest right next to it.", 30.7, 21], ["Go back to Krile."]], "weapon upgrades from Gerolt and light farming"],
    [29, "The Western Edge", [["Talk to Krile."], ["Go through Hot Water and drop off the cliff, then talk to Ejika Tsunjika.", 10.1, 21.4]], ""],
    [35, "The Fumarole", [["Talk to Krile."], ["Touch the column of aether at the Fumarole.", 21.8, 12.4]], "the quest leading to Pyros"]] },
  3: { open: ["And We Shall Call It Pyros", "in Kugane, once the Pagos story is finished", 8.5, 14.2], q: [
    [35, "The Logos Manipulator", [["Talk to Krile, then to Krile again in the Living Foundry, north of the camp."], ["At the camp, talk to Gerolt then to Drake. Use the Logos Manipulator to analyse the logogram you are given, then talk to Drake and Krile again."], ["Touch the Confluence, north-east of the Ice Needles.", 27.7, 27.1], ["Go back to Krile."]], "Logos actions and elemental weapons"],
    [38, "The Promising Scrap", [["Talk to Krile, then to Drake."], ["Examine the Promising Scrap, in the Surgate Town House.", 18.6, 30.6], ["Go back to Drake, then Krile."], ["Touch the Confluence at the Firing Chamber.", 23.8, 17], ["Go back to Krile."]], "two Logos actions made at the same time"],
    [40, "West Flamerock", [["Talk to Krile."], ["Touch the Confluence.", 17.2, 11.6], ["Go back to Krile."]], ""],
    [45, "Back to the foundry", [["Talk to Krile at the camp, then again in the Living Foundry."]], ""],
    [50, "East Flamerock", [["Talk to Krile."], ["Touch the Confluence.", 34, 7.3], ["Go back to Krile."], ["Go to the Cavern of the Second Cant.", 14.5, 37.6]], "the quest leading to Hydatos"]] },
  4: { open: ["And We Shall Call It Hydatos", "in Kugane, once the Pyros story is finished", 8.5, 14.2], q: [
    [50, "Arrival", [["Talk to Krile, then to Gerolt, then to Krile again."]], "upgrades for the Pyros weapons"],
    [51, "The Central Columns", [["Talk to Krile at the camp, then meet her at the Central Columns.", 20.3, 24.8], ["Touch the Stagnant Aether, at the Val River Source.", 25.7, 30.7], ["Go back to Krile at the Central Columns."]], ""],
    [54, "The Western Columns", [["Talk to Krile at the camp, then meet her at the Western Columns.", 10.6, 29.6], ["Touch the Stagnant Aether on the West Val River Bank, at the top of the big stone pillar.", 6.5, 15.7], ["Go back to Krile at the Western Columns."]], ""],
    [57, "The Eastern Columns", [["Talk to Krile at the camp, then meet her at the Eastern Columns.", 31.3, 27.2], ["Touch the Stagnant Aether on the East Val River Bank.", 30.8, 14.4], ["Go back to Krile at the Eastern Columns."]], ""],
    [60, "The central tower", [["Talk to Krile at the camp, then meet her at the Aetherbridge Foundation.", 24, 30.6], ["Enter the tower, talk to Krile, then meet her in the Board Room."], ["Examine the piles of books and talk to her again."], ["Choose to talk to Ejika or Krile: the ending changes, not the rewards. Then talk again to the one you chose, at Central Point."]], "the Baldesion Arsenal, by then talking to the expedition's researcher"],
    [60, "The true ending", [["Finish the Baldesion Arsenal: you arrive at the entrance of the tower. Talk to Krile."], ["Talk to Krile again at Central Point."]], ""]] }
};
// Registre de Lunule, points d'observation : [numéro (image : 70601 et suivantes), nom, carte, x, y, image]
const LU_POINTS = {
  sud: [[5, "Expedition Base Camp", "sud", 38.6, 7.6, 70602], [7, "Lost Citadel", "sud", 31.4, 17, 70603], [9, "Vanishing Slope", "sud", 20.2, 12.2, 70604], [12, "Heathcliff", "sud", 23.2, 21.5, 70608], [13, "The Fell Warren", "sud", 10.2, 22.5, 70605],
    [15, "Shadowed City", "sud", 24.2, 32.8, 70606], [18, "Eldergrowth", "sud", 18.5, 33.8, 70609], [19, "Abandoned Ascent", "sud", 15.6, 29.5, 70607], [21, "The Silent Streets", "sud", 36.6, 33.7, 70612], [22, "The Ancient Stoneworks", "sud", 36, 22.6, 70613],
    [23, "The Wanderer's Haven", "sud", 3.8, 5.8, 70611], [24, "The Brazier", "sud", 8.7, 35.9, 70610], [2, "Phantom Village", "ville", 6.1, 4.9, 70601], [30, "Secluded Stacks", "", "In the last room of the Forked Tower: Blood, after the last boss", 0, 70614]],
  nord: [[31, "North Horn Base Camp", "nord", 39.1, 38, 70631], [32, "The Crown of Karnak", "nord", 36.4, 32.2, 70632], [36, "Shadowdeep", "nord", 27.6, 26.3, 70633], [37, "Labyrinth of the Damned", "nord", 39.7, 22.6, 70634], [39, "Panoptical Pillar", "nord", 27, 14, 70635],
    [40, "Sinking Sanctuary", "nord", 40, 3.9, 70636], [43, "The Marrowood", "nord", 17.5, 5.2, 70637], [45, "Suspended Masonry", "nord", 11.1, 38.8, 70638], [46, "The Windward Watch", "nord", 4.8, 36.4, 70639], [47, "Shrine of Spheres", "nord", 3.3, 24.4, 70640],
    [49, "Moldering Streets", "nord", 7.4, 14, 70641], [51, "The Moldering Lake", "nord", 4.1, 3.2, 70642], [52, "Unhallowed Hamlet", "nord", 21.3, 19.7, 70643], [54, "Dark Territory", "sous", 22.7, 23.9, 70644], [60, "Concealed Collection", "", "In the last room of the Forked Tower: Magic, after the last boss", 0, 70645]]
};
// Le reste du registre : [numéro, nom, image, confrontation (identifiant) ou explication]
const LU_NOTES = {
  sud: [[1, "Ketenramm Blaufystsyn", 70615, "Quest “One Last Hurrah”"], [3, "The Archive", 70616, "Quest “The Phantom Village”"], [4, "Iris", 70617, "Quest “Unfamiliar Territory”"], [6, "Phantom Jobs", 70630, "Quest “The Ancient Arts of War”"],
    [8, "Trade Tortoise", 70624, 45], [10, "Nymian Petalodus", 70623, 41], [11, "Persistent Pot", 70625, "pots"], [14, "Mythic Idol", 70622, 39], [16, "Black Chocobos", 70619, 34], [17, "Crescent Berserker", 70620, 35], [20, "Cloister Demon", 70621, 37],
    [25, "The Island's Architect", 70618, "Quest “Past and Crescent”"], ...[[26, "Demon Tablet", 70626], [27, "Dead Stars", 70627], [28, "Marble Dragon", 70628], [29, "Magitaur", 70629]].map((x) => [...x, "tour"])],
  nord: [[33, "Arbatel", 70646, 52], [34, "Tiny Mage", 70647, 60], [35, "Algol", 70648, 54], [38, "Metamorph", 70649, 63], [41, "Pallmagia", 70650, 59], [42, "Phantom Necromancer", 70651, 57], [44, "The Abductor", 70652, 61], [48, "Claret Dragon", 70653, 53], [50, "The Alabaster Blade", 70654, 51], [53, "Conjured Calofisteri", 70655, 50],
    ...[[55, "Two-headed Aevis", 70656], [56, "Sword Dancer", 70657], [57, "Necrophobia", 70658], [58, "Index", 70659]].map((x) => [...x, "tour"]), [59, "The Archive", 70660, "Quest “Wisdom's End”"]]
};
// Quêtes de Lunule : [nom, étapes, ce que ça ouvre]. Étape : [texte, x, y, carte si ce n'est pas celle de la zone]
const LU_QUESTS = {
  sud: [["One Last Hurrah", [["Talk to the Expedition Messenger, in Tuliyollal (High Tide Harbor). You must have finished the Dawntrail story.", 17.1, 11.8, "-"], ["Follow Ofangeim and Ketenramm to the island."]], "Phantom Village"],
    ["The Phantom Village", [["Explore the village and touch its survey point, near the fountain.", 6.1, 4.9, "ville"]], ""],
    ["Unfamiliar Territory", [["Talk to Archive, in the village.", 6.1, 6.4, "ville"], ["Talk to Jeffroy to leave for South Horn."]], "South Horn"],
    ["New Job, Old Tricks", [["Talk to Ketenramm, at the camp.", 38.3, 7.4], ["Talk to Archive.", 38.8, 7.9]], "the Phantom Knight, Monk and Bard"],
    ["The Ancient Arts of War", [["Talk to Ofangeim, at the camp."]], ""],
    ["Creatures of the Crescent", [["Talk to Ketenramm.", 38, 7.9], ["Kill a garula, a flying lizard and a bandersnatch of the Occult Crescent: they are right in front of the camp and marked on your map."], ["Go back to Archive."]], ""],
    ["A Ruined Land", [["Before taking it, touch the survey point at the Lost Citadel.", 31.4, 17], ["Pick up the sample at the Lost Citadel.", 39.2, 18.4], ["Take it to Archive, at the camp.", 37.9, 7.9]], ""],
    ["A Common Thread", [["Before taking it, touch the point on Vanishing Slope.", 20.2, 12.2], ["Then the one in the Fell Warren.", 10.2, 22.5], ["And the one in Shadowed City.", 24.2, 32.8], ["Pick up the sample at the Wanderer's Haven.", 15.4, 5.9], ["The one in the Crystallized Caverns.", 5.2, 25.1], ["The one in Shadowed City.", 29.7, 37.2], ["Take all three to Archive, at the camp."]], ""],
    ["Past and Crescent", [["Before taking it, touch the point at the Abandoned Ascent.", 15.6, 29.5], ["Win the encounter “Calamity Bound” to get the damaged parchment.", 14.5, 37.5], ["Take it to Archive, at the camp."]], "the Forked Tower: Blood"],
    ["Mysteries Abide", [["Talk to Ketenramm, in Phantom Village.", 6.1, 6.5, "ville"], ["Talk to the Expedition Messenger, in Tuliyollal.", 17.2, 11.9, "-"]], "what follows, in North Horn"]],
  nord: [["Occult Reunion", [["Talk to the Expedition Messenger, in Tuliyollal (High Tide Harbor).", 17.2, 11.9, "-"], ["Talk to Ketenramm then to Jeffroy, in Phantom Village."]], "North Horn"],
    ["The North Horn Beckons", [["Talk to Ketenramm, at the northern camp.", 38.9, 38.7], ["Talk to Archive, next to them."]], ""],
    ["A Confluence Conundrum", [["Examine the Confluence.", 15.6, 29.9], ["Go back to Archive, at the camp."]], ""],
    ["Aetherial Oddities", [["Examine the first Confluence.", 14.9, 38], ["The second one.", 34.1, 12.5], ["The third one.", 18, 22.3], ["The fourth one.", 9.5, 10], ["Go back to Archive, at the camp."]], ""],
    ["A Familiar Issue", [["Win the encounter “Lost on the Wind” to get the Abductor's horn.", 18.4, 4.3], ["Take it to Archive, at the camp."]], ""],
    ["The Observant Servant", [["Talk to Iris at the camp, then meet them at Phantom Village's fountain and talk to them four times."]], ""],
    ["In the Shadow of the Tower", [["Talk to Ketenramm, in Phantom Village, then at the northern camp.", 6, 5.6, "ville"], ["Win the encounter “The Spectacle of Inspection”.", 17.2, 20.2], ["Win “Quarried Away”.", 12, 8], ["Win “Appalling Behavior”.", 38.2, 9.8], ["Talk to Ketenramm again, then examine the Confluence marked on your map."], ["Reach knowledge level 40 and talk to Ketenramm again."]], "the Forked Tower: Magic"],
    ["Wisdom's End", [["Finish the Forked Tower: Magic, then talk to Ketenramm, at the northern camp.", 39, 38.7], ["Talk to Ofangeim then to Ketenramm, in Phantom Village."], ["Talk twice to the Expedition Messenger, in Tuliyollal."]], "the end of the island's story"]]
};

const ptXY = (x, y) => `X ${x.toFixed(1)} · Y ${y.toFixed(1)}`;
// Éthérite la plus proche à vol d'oiseau
const ptNear = (map, x, y) => { const l = PT_MAPS[map][3]; return l.length ? l.reduce((a, b) => Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a)[2] : ""; };
/* Numérote les positions d'une page, carte par carte : deux étapes au même endroit partagent le même repère */
function ptPins() {
  const by = {};
  return { by, add(map, x, y, label) {
    const l = (by[map] ||= []); let i = l.findIndex((p) => p[0] === x && p[1] === y);
    if (i < 0) i = l.push([x, y, label]) - 1;
    return `<button class="pt-xy" data-pt="${map}:${i + 1}" title="See on the map"><span class="pt-n">${i + 1}</span>${ptXY(x, y)}</button>`;
  } };
}
function ptMapHtml(map, pins) {
  const [name, file, sf, ae] = PT_MAPS[map], pc = (v) => (v - 1) * sf / 41;
  return `<div class="pt-map" data-pt-map="${map}"><b class="small">${esc(name)}</b><div class="strat-img ga-map" title="Click to enlarge"><img src="${XIV}/asset/map/${file}" alt="Map: ${esc(name)}">
      ${ae.map((a) => `<span class="ga-ae" style="left:${pc(a[0])}%;top:${pc(a[1])}%"></span>`).join("")}${pins.map((p, i) => `<span class="hu-num" data-pt-pin="${map}:${i + 1}" style="left:${pc(p[0])}%;top:${pc(p[1])}%">${i + 1}</span>`).join("")}<span class="zoom-hint">⤢</span></div>
    <div class="muted small">🔴 numbers from the list${ae.length ? " · 🔵 aetherytes" : ""}</div></div>`;
}
const ptLayout = (maps, pins, list) => `<div class="hu-zone pt-zone"><div class="pt-maps">${maps.filter((m) => pins.by[m]).map((m) => ptMapHtml(m, pins.by[m])).join("")}</div><div class="pt-list">${list}</div></div>`;
const ptCheck = (store, id, on, label) => `<label class="fish-got"><input type="checkbox" data-pt-ok="${store}:${id}" ${on ? "checked" : ""}> ${label}</label>`;
const ptFoot = (page) => `<p class="muted small">Click coordinates to see them on the map. What you tick is kept on this device, for this character. Positions and steps: <a href="${PT_WIKI}${page}" target="_blank" rel="noopener">Console Games Wiki ↗</a>. Names and maps: game data.</p>`;
const ptSteps = (steps, map, pins) => `<ol class="small pt-steps">${steps.map(([t, x, y, m]) => `<li>${esc(t)}${x ? ` ${m === "-" ? `<b class="pt-out">${ptXY(x, y)}</b>` : pins.add(m || map, x, y, t)}` : ""}</li>`).join("")}</ol>`;

function euQuestsHtml() {
  const z = eurekaState.zone, D = EU_QUESTS[z], map = "e" + z, ok = perso("eurekaQuetes"), pins = ptPins(), n = D.q.filter((_, i) => ok[`${z}-${i}`]).length;
  const list = D.q.map(([lv, name, steps, gives], i) => `<div class="hs-plot${ok[`${z}-${i}`] ? " pt-done" : ""}"><div class="gather-item"><span class="tag">lv. ${lv}</span><b>${esc(name)}</b>${ptCheck("eurekaQuetes", `${z}-${i}`, ok[`${z}-${i}`], "done")}</div>
      ${ptSteps(steps, map, pins)}${gives ? `<div class="small ok-text">Opens: ${esc(gives)}</div>` : ""}</div>`).join("");
  return `${picCards(EUREKA_ZONES.map((x) => [x.id, x.name, PIC_EUREKA[x.id]]), "eu-zone", z, { label: "Zones" })}
    <p class="small">To open the zone: quest “${esc(D.open[0])}”, ${esc(D.open[1])} (${ptXY(D.open[2], D.open[3])}).</p>
    <p class="muted small">${n} / ${D.q.length} steps done. These steps don't appear in your quest journal. The level is your elemental level.</p>
    ${ptLayout([map], pins, list)}${ptFoot(`The_Forbidden_Land,_Eureka_${EUREKA_ZONES.find((x) => x.id === z).name}`)}`;
}

function luPointsHtml() {
  const z = lunuleState.zone, pins = ptPins(), body = { pts: luObsHtml, notes: luNotesHtml, quests: luQuestsHtml }[ptUi.lu](z, pins);
  return `${picCards(Object.entries(LUNULE_ZONES).map(([k, x]) => [k, x.name, PIC_LUNULE[k]]), "lu-zone", z, { label: "Zones" })}
    ${opsSeg("data-pt-view", ptUi.lu, [["pts", "🔭 Survey points"], ["notes", "📓 Boss notes"], ["quests", "❗ Quests"]])}
    ${body}${ptFoot(ptUi.lu === "quests" ? "Occult_Crescent_Quests" : "Occult_Record")}`;
}
const luRec = (n, name, img, have, body) => `<div class="hs-plot pt-rec${have[n] ? " pt-done" : ""}"><div class="strat-img" title="Click to enlarge"><img src="${opsPic(img)}" alt="" loading="lazy"><span class="zoom-hint">⤢</span></div>
    <div><div class="gather-item"><b>${esc(name)}</b>${ptCheck("lunuleRegistre", n, have[n], "I have it")}</div><div class="muted small">Entry #${n}</div>${body}</div></div>`;
const luCount = (l, have) => `${l.filter((r) => have[r[0]]).length} / ${l.length}`;
function luObsHtml(z, pins) {
  const have = perso("lunuleRegistre"), l = LU_POINTS[z];
  const list = l.map(([n, name, map, x, y, img]) => luRec(n, name, img, have, map ? `<div class="small">${pins.add(map, x, y, name)}${map === "ville" ? " in Phantom Village" : map === "sous" ? " in the Subterrane, under Unhallowed Hamlet" : ""}${ptNear(map, x, y) ? `<br><span class="muted">Closest aetheryte: ${esc(ptNear(map, x, y))}</span>` : ""}</div>` : `<div class="small">${esc(x)}</div>`)).join("");
  return `<p class="muted small">${luCount(l, have)} found. These points aren't marked on your in-game map: go there and touch them to fill the record. ${z === "sud" ? "Some are required for the quests." : ""} The closest aetheryte is worked out in a straight line.</p>${ptLayout([z, "ville", "sous"], pins, list)}`;
}
function luNotesHtml(z, pins) {
  const have = perso("lunuleRegistre"), l = LU_NOTES[z];
  const how = (s) => {
    if (typeof s === "number") { const c = LUNULE_CES.find((e) => e[0] === s); return `Encounter “${esc(cap1(c[2].replace(/^Trial: /, "")))}” ${pins.add(z, c[5], c[6], c[2])}`; }
    if (s === "pots") return `Pot FATEs, in both South Horn and North Horn. Here: ${["n", "s"].map((k) => pins.add(z, LUNULE_POTS[z][k][1], LUNULE_POTS[z][k][2], "pot")).join(" ")}`;
    if (s === "tour") return z === "sud" ? "This boss's personal coffer, in the Forked Tower: Blood. Also sold at the northern camp." : "This boss's personal coffer, in the Forked Tower: Magic, normal or extreme.";
    return esc(s);
  };
  const list = l.map(([n, name, img, s]) => luRec(n, name, img, have, `<div class="small">${how(s)}</div>`)).join("");
  return `<p class="muted small">${luCount(l, have)} found. Bosses leave notes: use them from your inventory to fill the record.</p>${ptLayout([z], pins, list)}`;
}
function luQuestsHtml(z, pins) {
  const ok = perso("lunuleQuetes"), l = LU_QUESTS[z];
  const list = l.map(([name, steps, gives], i) => `<div class="hs-plot${ok[`${z}-${i}`] ? " pt-done" : ""}"><div class="gather-item"><span class="tag">${i + 1}</span><b>${esc(name)}</b>${ptCheck("lunuleQuetes", `${z}-${i}`, ok[`${z}-${i}`], "done")}</div>
      ${ptSteps(steps, z, pins)}${gives ? `<div class="small ok-text">Opens: ${esc(gives)}</div>` : ""}</div>`).join("");
  return `<p class="muted small">${l.filter((_, i) => ok[`${z}-${i}`]).length} / ${l.length} quests done, in order.</p>${ptLayout([z, "ville"], pins, list)}`;
}

function bindPoints($tab) {
  const all = (s, ev, f) => $tab.querySelectorAll(s).forEach((b) => b.addEventListener(ev, () => f(b)));
  all("[data-eu-zone]", "click", (b) => { eurekaState.zone = +b.dataset.euZone; localStorage.setItem("eurekaZone", b.dataset.euZone); renderTab(); });
  all("[data-lu-zone]", "click", (b) => { lunuleState.zone = b.dataset.luZone; localStorage.setItem("lunuleZone", b.dataset.luZone); renderTab(); });
  all(".strat-img", "click", (b) => openLightbox(b));
  all("[data-pt-view]", "click", (b) => { ptUi.lu = b.dataset.ptView; renderTab(); });
  all("[data-pt-ok]", "change", (b) => { const [k, id] = b.dataset.ptOk.split(":"), s = perso(k); b.checked ? (s[id] = 1) : delete s[id]; persoSave(k, s); renderTab(); });
  all("[data-pt]", "click", (b) => {
    $tab.querySelectorAll(".pt-on").forEach((e) => e.classList.remove("pt-on"));
    const pin = $tab.querySelector(`[data-pt-pin="${b.dataset.pt}"]`); if (!pin) return;
    pin.classList.add("pt-on"); b.classList.add("pt-on");
    const m = pin.closest(".pt-map"), r = m.getBoundingClientRect();
    if (r.top < document.querySelector(".topbar").offsetHeight || r.bottom > innerHeight) m.scrollIntoView({ block: "center", behavior: "smooth" });
  });
}
