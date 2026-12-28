/* ---------- Eurêka : quêtes de Krile, et Lunule : points d'observation, notes et quêtes, avec leurs coordonnées ----------
   Noms, cartes, éthérites et images : données du jeu (XIVAPI). Positions et étapes : ffxiv.consolegameswiki.com. */
const PT_WIKI = "https://ffxiv.consolegameswiki.com/wiki/";
const ptUi = { lu: "pts", on: "" };
// Carte : [nom, fichier, échelle, [éthérites : x, y, nom]]
const PT_MAPS = {
  e1: ["Eurêka Anemos", "z3fa/00", 100, [[18.7, 32.4, "Port Surgate"], [14, 12.3, "éthérite au nord-ouest"], [30.2, 20.5, "éthérite à l'est"]]],
  e2: ["Eurêka Pagos", "z3fb/00", 100, [[3.6, 24.7, "L'Engelure"], [7.4, 15, "éthérite au nord-ouest"], [28.4, 15.6, "éthérite à l'est"], [23.4, 27.5, "éthérite au sud"]]],
  e3: ["Eurêka Pyros", "z3fc/00", 100, [[16.4, 24.4, "Le Septentrion"], [24, 37.4, "éthérite au sud"], [24, 17.6, "éthérite au centre"], [12.6, 9, "éthérite au nord-ouest"]]],
  e4: ["Eurêka Hydatos", "z3fd/01", 100, [[20.3, 13.5, "Le Mitan"], [9.7, 28, "éthérite à l'ouest"], [37.1, 22.7, "éthérite à l'est"]]],
  sud: ["Lunule méridionale", "o6b1/01", 100, [[38.1, 7.6, "Camp de base"], [18, 9.3, "Refuge du Vagabond"], [14.3, 19.1, "Cavernes de cristal"], [27.6, 27.6, "Vieilleracine"], [13.8, 27.1, "Lagune lapidaire"]]],
  nord: ["Lunule septentrionale", "o6b2/01", 100, [[39.1, 39.1, "Camp de base nord"], [28.6, 10.4, "Sanctuaire englouti"], [10.5, 33.4, "Structures suspendues"], [13.7, 12.7, "Faubourgs décrépis"], [21.2, 20.7, "Hameau hanté"], [30.5, 32.1, "Couronne de Karnak"]]],
  sous: ["Spélonque perdue, sous le nord de l'île", "o6b2/17", 100, []],
  ville: ["Ville fantôme", "o6e1/00", 400, []]
};
// Quêtes d'Eurêka. Étape : [texte] ou [texte, x, y]
const EU_QUESTS = {
  1: { open: ["Eurêka, l'île mystérieuse", "Galiena, à L'Étendue de Rhalgr", 9.8, 12.5], q: [
    [1, "La roue de magicités", [["Parle à Krile, puis à Gerolt, au camp."], ["Tue un ennemi, n'importe lequel, pour avoir un cristal protéen, et donne-le à Krile."]], "la roue de magicités, l'amélioration des armes et des armures"],
    [3, "L'observatoire", [["Parle à Krile."], ["Touche le nœud éthéré, dans l'Observatoire de la Société d'histoire naturelle ancienne. Vas-y de jour : la nuit, des ennemis apparaissent dans le bâtiment.", 13.5, 20.2], ["Retourne voir Krile."]], "la 2e magicité"],
    [5, "Le Verger", [["Parle à Krile."], ["Touche le nœud éthéré du Verger, au pied de la grande falaise.", 24.4, 23.1], ["Retourne voir Krile."]], "la 3e magicité"],
    [13, "Le lit de la Val", [["Parle à Krile."], ["Touche le nœud éthéré du Lit de la Val.", 20.9, 13], ["Retourne voir Krile."]], "la 4e magicité"],
    [17, "La salle de contrôle", [["Parle à Krile."], ["Touche le nœud éthéré de la Vallée de l'Étrange.", 32.8, 18.3], ["Retourne voir Krile."], ["Touche l'éthérite relais, dans la Salle de contrôle des éthérites.", 25.5, 16.1], ["Réunis 99 cristaux d'Anemos et touche-la de nouveau."], ["Retourne voir Krile."]], "la 5e magicité et la quête qui mène à Pagos"]] },
  2: { open: ["Pagos, la terre de glace", "à Kugane, une fois l'histoire d'Anemos finie", 8.5, 14.2], q: [
    [20, "L'arrivée", [["Parle à Krile, au camp."]], ""],
    [21, "La Vallée des Pins", [["Parle à Krile."], ["Touche le flux éthéré tari, en haut de la colline.", 16.5, 28.8], ["Retourne voir Krile."]], ""],
    [23, "Le cours moyen de la Val", [["Parle à Krile."], ["Touche le flux éthéré tari.", 26.7, 30.7], ["Retourne voir Krile."]], ""],
    [25, "La Paroi de l'Est", [["Parle à Krile."], ["Touche la magicité.", 30.9, 20.7], ["Examine le point d'intérêt juste à côté.", 30.7, 21], ["Retourne voir Krile."]], "l'amélioration des armes chez Gerolt et la récolte de lumière"],
    [29, "La Paroi de l'Ouest", [["Parle à Krile."], ["Passe par La Bouilloire et laisse-toi tomber de la falaise, puis parle à Ejika Tsunjika.", 10.1, 21.4]], ""],
    [35, "Le geyser d'éther", [["Parle à Krile."], ["Touche la colonne d'éther du Geyser d'éther.", 21.8, 12.4]], "la quête qui mène à Pyros"]] },
  3: { open: ["Pyros, la terre de glace et de feu", "à Kugane, une fois l'histoire de Pagos finie", 8.5, 14.2], q: [
    [35, "Le mélangeur Logos", [["Parle à Krile, puis encore à Krile dans l'Atelier de prototypage, au nord du camp."], ["Au camp, parle à Gerolt puis à Drake. Utilise le mélangeur Logos pour analyser l'éclat qu'on te donne, puis reparle à Drake et à Krile."], ["Touche le nœud éthéré, au nord-est des Aiguilles de givre.", 27.7, 27.1], ["Retourne voir Krile."]], "les actions Logos et les armes élémentaires"],
    [38, "La machine endommagée", [["Parle à Krile, puis à Drake."], ["Examine la machine endommagée, dans la Résidence secondaire de Surgate.", 18.6, 30.6], ["Retourne voir Drake, puis Krile."], ["Touche le nœud éthéré du Site d'expérimentations calorifuges.", 23.8, 17], ["Retourne voir Krile."]], "deux actions Logos fabriquées en même temps"],
    [40, "L'ouest de Rocheflamme", [["Parle à Krile."], ["Touche le nœud éthéré.", 17.2, 11.6], ["Retourne voir Krile."]], ""],
    [45, "Retour à l'atelier", [["Parle à Krile au camp, puis encore dans l'Atelier de prototypage."]], ""],
    [50, "L'est de Rocheflamme", [["Parle à Krile."], ["Touche le nœud éthéré.", 34, 7.3], ["Retourne voir Krile."], ["Va à la Caverne mélodieuse.", 14.5, 37.6]], "la quête qui mène à Hydatos"]] },
  4: { open: ["Hydatos, la fin du voyage", "à Kugane, une fois l'histoire de Pyros finie", 8.5, 14.2], q: [
    [50, "L'arrivée", [["Parle à Krile, puis à Gerolt, puis encore à Krile."]], "l'amélioration des armes de Pyros"],
    [51, "L'éthéroduc central", [["Parle à Krile au camp, puis retrouve-la à l'Éthéroduc central.", 20.3, 24.8], ["Touche l'éther stagnant, à la Source de la Val.", 25.7, 30.7], ["Reviens voir Krile à l'Éthéroduc central."]], ""],
    [54, "L'éthéroduc ouest", [["Parle à Krile au camp, puis retrouve-la à l'Éthéroduc ouest.", 10.6, 29.6], ["Touche l'éther stagnant de la Rive ouest, en haut du grand pilier de pierre.", 6.5, 15.7], ["Reviens voir Krile à l'Éthéroduc ouest."]], ""],
    [57, "L'éthéroduc est", [["Parle à Krile au camp, puis retrouve-la à l'Éthéroduc est.", 31.3, 27.2], ["Touche l'éther stagnant de la Rive est.", 30.8, 14.4], ["Reviens voir Krile à l'Éthéroduc est."]], ""],
    [60, "La tour centrale", [["Parle à Krile au camp, puis retrouve-la au Socle du pont éthéré.", 24, 30.6], ["Entre dans la tour, parle à Krile, puis retrouve-la dans le Bureau du doyen."], ["Examine les tas de livres et reparle-lui."], ["Choisis de parler à Ejika ou à Krile : la fin change, pas les récompenses. Reparle ensuite à celui que tu as choisi, au Mitan."]], "l'Arsenal de Baldesion, en parlant ensuite à la chercheuse de l'expédition"],
    [60, "La vraie fin", [["Termine l'Arsenal de Baldesion : tu arrives à l'entrée de la tour. Parle à Krile."], ["Reparle à Krile au Mitan."]], ""]] }
};
// Registre de Lunule, points d'observation : [numéro (image : 70601 et suivantes), nom, carte, x, y, image]
const LU_POINTS = {
  sud: [[5, "Camp de base", "sud", 38.6, 7.6, 70602], [7, "Forteresse perdue", "sud", 31.4, 17, 70603], [9, "Versant des Visions", "sud", 20.2, 12.2, 70604], [12, "Quiètes collines", "sud", 23.2, 21.5, 70608], [13, "Cité dédaléenne", "sud", 10.2, 22.5, 70605],
    [15, "Cité des Interdits", "sud", 24.2, 32.8, 70606], [18, "Vieilleracine", "sud", 18.5, 33.8, 70609], [19, "L'Ascension archaïque", "sud", 15.6, 29.5, 70607], [21, "Immeubles d'habitation élevés", "sud", 36.6, 33.7, 70612], [22, "Atelier à golems", "sud", 36, 22.6, 70613],
    [23, "Refuge du Vagabond", "sud", 3.8, 5.8, 70611], [24, "Grand brasier céleste", "sud", 8.7, 35.9, 70610], [2, "Ville fantôme", "ville", 6.1, 4.9, 70601], [30, "Étude oubliée", "", "Dans la dernière salle de la Tour fourchue de la Force, après le dernier boss", 0, 70614]],
  nord: [[31, "Camp de base nord", "nord", 39.1, 38, 70631], [32, "Couronne de Karnak", "nord", 36.4, 32.2, 70632], [36, "Lac spectral", "nord", 27.6, 26.3, 70633], [37, "Labyrinthe des damnés", "nord", 39.7, 22.6, 70634], [39, "Mirador paisible", "nord", 27, 14, 70635],
    [40, "Sanctuaire englouti", "nord", 40, 3.9, 70636], [43, "Bois ballotés", "nord", 17.5, 5.2, 70637], [45, "Structures suspendues", "nord", 11.1, 38.8, 70638], [46, "Halte du Vagabond", "nord", 4.8, 36.4, 70639], [47, "Temple des sphères", "nord", 3.3, 24.4, 70640],
    [49, "Cité décrépie", "nord", 7.4, 14, 70641], [51, "Lac aux fleurs fongiques", "nord", 4.1, 3.2, 70642], [52, "Hameau hanté", "nord", 21.3, 19.7, 70643], [54, "Territoire ténébreux", "sous", 22.7, 23.9, 70644], [60, "Collection oubliée", "", "Dans la dernière salle de la Tour fourchue de la Magie, après le dernier boss", 0, 70645]]
};
// Le reste du registre : [numéro, nom, image, confrontation (identifiant) ou explication]
const LU_NOTES = {
  sud: [[1, "Ketenramm Blaufystsyn", 70615, "Quête « La dernière aventure de Ketenramm »"], [3, "Archive", 70616, "Quête « La ville fantôme »"], [4, "Iris", 70617, "Quête « Un familier peu familier »"], [6, "Jobs de soutien", 70630, "Quête « Le b.a.-ba du soutien »"],
    [8, "Tortue à pièces", 70624, 45], [10, "Petalodus de Nym", 70623, 41], [11, "Pots persistants", 70625, "pots"], [14, "Idole mythique", 70622, 39], [16, "Chocobos noirs", 70619, 34], [17, "Berserker de Lunule", 70620, 35], [20, "Démon du Cloître", 70621, 37],
    [25, "Maître de l'île", 70618, "Quête « Le cercle des civilisations disparues »"], ...[[26, "Muraille démonique", 70626], [27, "Trio de la Fosse", 70627], [28, "Dragon marmoréen", 70628], [29, "Magitaure", 70629]].map((x) => [...x, "tour"])],
  nord: [[33, "Arbatel", 70646, 52], [34, "Petit mage", 70647, 60], [35, "Algol", 70648, 54], [38, "Métamorphe", 70649, 63], [41, "Palimagia", 70650, 59], [42, "Nécromancien magi", 70651, 57], [44, "Le Ravisseur", 70652, 61], [48, "Dragon rubrum", 70653, 53], [50, "La Lame d'albâtre", 70654, 51], [53, "Clone de Calofisteri", 70655, 50],
    ...[[55, "Eibis bicéphale", 70656], [56, "Danseur aux épées", 70657], [57, "Nécrophobie", 70658], [58, "Index", 70659]].map((x) => [...x, "tour"]), [59, "Archive, l'omniscient amnésique", 70660, "Quête « Le dernier enseignement »"]]
};
// Quêtes de Lunule : [nom, étapes, ce que ça ouvre]. Étape : [texte, x, y, carte si ce n'est pas celle de la zone]
const LU_QUESTS = {
  sud: [["La dernière aventure de Ketenramm", [["Parle au messager de l'expédition, à Tuliyollal (Perron des Valeureux). Il faut avoir fini l'histoire de Dawntrail.", 17.1, 11.8, "-"], ["Suis Ofangeim et Ketenramm jusqu'à l'île."]], "la Ville fantôme"],
    ["La ville fantôme", [["Explore le village et touche son point d'observation, près de la fontaine.", 6.1, 4.9, "ville"]], ""],
    ["Un familier peu familier", [["Parle à Archive, au village.", 6.1, 6.4, "ville"], ["Parle à Jeffroy pour partir vers le sud de l'île."]], "le sud de l'île"],
    ["S.O.S. jobs fantômes", [["Parle à Ketenramm, au camp.", 38.3, 7.4], ["Parle à Archive.", 38.8, 7.9]], "les jobs fantômes paladin, moine et barde"],
    ["Le b.a.-ba du soutien", [["Parle à Ofangeim, au camp."]], ""],
    ["Le bestiaire de Lunule", [["Parle à Ketenramm.", 38, 7.9], ["Tue un garula, un lézard volant et un bandersnatch de Lunule : ils sont juste devant le camp et marqués sur ta carte."], ["Reviens voir Archive."]], ""],
    ["Une exploration qui va croissant", [["Avant de la prendre, touche le point d'observation de la Forteresse perdue.", 31.4, 17], ["Ramasse l'échantillon de la Forteresse perdue.", 39.2, 18.4], ["Rapporte-le à Archive, au camp.", 37.9, 7.9]], ""],
    ["Une piste qui mène aux ruines", [["Avant de la prendre, touche le point du Versant des Visions.", 20.2, 12.2], ["Puis celui de la Cité dédaléenne.", 10.2, 22.5], ["Et celui de la Cité des Interdits.", 24.2, 32.8], ["Ramasse l'échantillon du Refuge du Vagabond.", 15.4, 5.9], ["Celui des Cavernes de cristal.", 5.2, 25.1], ["Celui de la Cité des Interdits.", 29.7, 37.2], ["Rapporte les trois à Archive, au camp."]], ""],
    ["Le cercle des civilisations disparues", [["Avant de la prendre, touche le point de L'Ascension archaïque.", 15.6, 29.5], ["Gagne la confrontation « Cloître à perpétuité » pour avoir le parchemin abîmé.", 14.5, 37.5], ["Rapporte-le à Archive, au camp."]], "la Tour fourchue de la Force"],
    ["Le mystère reste entier", [["Parle à Ketenramm, à la Ville fantôme.", 6.1, 6.5, "ville"], ["Parle au messager de l'expédition, à Tuliyollal.", 17.2, 11.9, "-"]], "la suite, au nord"]],
  nord: [["Retour au croissant", [["Parle au messager de l'expédition, à Tuliyollal (Perron des Valeureux).", 17.2, 11.9, "-"], ["Parle à Ketenramm puis à Jeffroy, à la Ville fantôme."]], "le nord de l'île"],
    ["Au nord, c'est l'exploration", [["Parle à Ketenramm, au camp nord.", 38.9, 38.7], ["Parle à Archive, à côté."]], ""],
    ["Un nœud à démêler", [["Examine le nœud éthéré.", 15.6, 29.9], ["Reviens voir Archive, au camp."]], ""],
    ["Courants alternatifs", [["Examine le premier nœud éthéré.", 14.9, 38], ["Le deuxième.", 34.1, 12.5], ["Le troisième.", 18, 22.3], ["Le quatrième.", 9.5, 10], ["Reviens voir Archive, au camp."]], ""],
    ["La chasse au familier", [["Gagne la confrontation « Alerte enlèvement » pour avoir la corne du Ravisseur.", 18.4, 4.3], ["Rapporte-la à Archive, au camp."]], ""],
    ["L'omniscience incarnée", [["Parle à Iris au camp, puis retrouve-la à la fontaine de la Ville fantôme et parle-lui quatre fois."]], ""],
    ["Le maître à l'index", [["Parle à Ketenramm, à la Ville fantôme, puis au camp nord.", 6, 5.6, "ville"], ["Gagne la confrontation « Les dérives du clonage ».", 17.2, 20.2], ["Gagne « L'homme à albâtre ».", 12, 8], ["Gagne « Vert de rancœur ».", 38.2, 9.8], ["Reparle à Ketenramm, puis examine le nœud éthéré marqué sur ta carte."], ["Atteins le niveau de connaissance 40 et reparle à Ketenramm."]], "la Tour fourchue de la Magie"],
    ["Le dernier enseignement", [["Finis la Tour fourchue de la Magie, puis parle à Ketenramm, au camp nord.", 39, 38.7], ["Parle à Ofangeim puis à Ketenramm, à la Ville fantôme."], ["Parle deux fois au messager de l'expédition, à Tuliyollal."]], "la fin de l'histoire de l'île"]]
};

const ptXY = (x, y) => `X ${x.toFixed(1).replace(".", ",")} · Y ${y.toFixed(1).replace(".", ",")}`;
// Éthérite la plus proche à vol d'oiseau
const ptNear = (map, x, y) => { const l = PT_MAPS[map][3]; return l.length ? l.reduce((a, b) => Math.hypot(b[0] - x, b[1] - y) < Math.hypot(a[0] - x, a[1] - y) ? b : a)[2] : ""; };
/* Numérote les positions d'une page, carte par carte : deux étapes au même endroit partagent le même repère */
function ptPins() {
  const by = {};
  return { by, add(map, x, y, label) {
    const l = (by[map] ||= []); let i = l.findIndex((p) => p[0] === x && p[1] === y);
    if (i < 0) i = l.push([x, y, label]) - 1;
    return `<button class="pt-xy" data-pt="${map}:${i + 1}" title="Voir sur la carte"><span class="pt-n">${i + 1}</span>${ptXY(x, y)}</button>`;
  } };
}
function ptMapHtml(map, pins) {
  const [name, file, sf, ae] = PT_MAPS[map], pc = (v) => (v - 1) * sf / 41;
  return `<div class="pt-map" data-pt-map="${map}"><b class="small">${esc(name)}</b><div class="strat-img ga-map" title="Cliquer pour agrandir"><img src="${XIV}/asset/map/${file}" alt="Carte : ${esc(name)}">
      ${ae.map((a) => `<span class="ga-ae" style="left:${pc(a[0])}%;top:${pc(a[1])}%"></span>`).join("")}${pins.map((p, i) => `<span class="hu-num" data-pt-pin="${map}:${i + 1}" style="left:${pc(p[0])}%;top:${pc(p[1])}%">${i + 1}</span>`).join("")}<span class="zoom-hint">⤢</span></div>
    <div class="muted small">🔴 numéros de la liste${ae.length ? " · 🔵 éthérites" : ""}</div></div>`;
}
const ptLayout = (maps, pins, list) => `<div class="hu-zone pt-zone"><div class="pt-maps">${maps.filter((m) => pins.by[m]).map((m) => ptMapHtml(m, pins.by[m])).join("")}</div><div class="pt-list">${list}</div></div>`;
const ptCheck = (store, id, on, label) => `<label class="fish-got"><input type="checkbox" data-pt-ok="${store}:${id}" ${on ? "checked" : ""}> ${label}</label>`;
const ptFoot = (page) => `<p class="muted small">Clique sur des coordonnées pour les voir sur la carte. Ce que tu coches est gardé sur cet appareil, pour ce personnage. Positions et étapes : <a href="${PT_WIKI}${page}" target="_blank" rel="noopener">Console Games Wiki ↗</a>. Noms et cartes : données du jeu.</p>`;
const ptSteps = (steps, map, pins) => `<ol class="small pt-steps">${steps.map(([t, x, y, m]) => `<li>${esc(t)}${x ? ` ${m === "-" ? `<b class="pt-out">${ptXY(x, y)}</b>` : pins.add(m || map, x, y, t)}` : ""}</li>`).join("")}</ol>`;

function euQuestsHtml() {
  const z = eurekaState.zone, D = EU_QUESTS[z], map = "e" + z, ok = perso("eurekaQuetes"), pins = ptPins(), n = D.q.filter((_, i) => ok[`${z}-${i}`]).length;
  const list = D.q.map(([lv, name, steps, gives], i) => `<div class="hs-plot${ok[`${z}-${i}`] ? " pt-done" : ""}"><div class="gather-item"><span class="tag">niv. ${lv}</span><b>${esc(name)}</b>${ptCheck("eurekaQuetes", `${z}-${i}`, ok[`${z}-${i}`], "fait")}</div>
      ${ptSteps(steps, map, pins)}${gives ? `<div class="small ok-text">Ouvre : ${esc(gives)}</div>` : ""}</div>`).join("");
  return `${picCards(EUREKA_ZONES.map((x) => [x.id, x.name, PIC_EUREKA[x.id]]), "eu-zone", z, { label: "Zones" })}
    <p class="small">Pour ouvrir la zone : quête « ${esc(D.open[0])} », ${esc(D.open[1])} (${ptXY(D.open[2], D.open[3])}).</p>
    <p class="muted small">${n} / ${D.q.length} étapes faites. Ces étapes n'apparaissent pas dans ton journal de quêtes. Le niveau est ton niveau élémentaire.</p>
    ${ptLayout([map], pins, list)}${ptFoot(`The_Forbidden_Land,_Eureka_${EUREKA_ZONES.find((x) => x.id === z).name}`)}`;
}

function luPointsHtml() {
  const z = lunuleState.zone, pins = ptPins(), body = { pts: luObsHtml, notes: luNotesHtml, quests: luQuestsHtml }[ptUi.lu](z, pins);
  return `${picCards(Object.entries(LUNULE_ZONES).map(([k, x]) => [k, x.name, PIC_LUNULE[k]]), "lu-zone", z, { label: "Zones" })}
    ${opsSeg("data-pt-view", ptUi.lu, [["pts", "🔭 Points d'observation"], ["notes", "📓 Notes des boss"], ["quests", "❗ Quêtes"]])}
    ${body}${ptFoot(ptUi.lu === "quests" ? "Occult_Crescent_Quests" : "Occult_Record")}`;
}
const luRec = (n, name, img, have, body) => `<div class="hs-plot pt-rec${have[n] ? " pt-done" : ""}"><div class="strat-img" title="Cliquer pour agrandir"><img src="${opsPic(img)}" alt="" loading="lazy"><span class="zoom-hint">⤢</span></div>
    <div><div class="gather-item"><b>${esc(name)}</b>${ptCheck("lunuleRegistre", n, have[n], "je l'ai")}</div><div class="muted small">Registre n° ${n}</div>${body}</div></div>`;
const luCount = (l, have) => `${l.filter((r) => have[r[0]]).length} / ${l.length}`;
function luObsHtml(z, pins) {
  const have = perso("lunuleRegistre"), l = LU_POINTS[z];
  const list = l.map(([n, name, map, x, y, img]) => luRec(n, name, img, have, map ? `<div class="small">${pins.add(map, x, y, name)}${map === "ville" ? " à la Ville fantôme" : map === "sous" ? " dans la Spélonque perdue, sous le Hameau hanté" : ""}${ptNear(map, x, y) ? `<br><span class="muted">Éthérite la plus proche : ${esc(ptNear(map, x, y))}</span>` : ""}</div>` : `<div class="small">${esc(x)}</div>`)).join("");
  return `<p class="muted small">${luCount(l, have)} trouvés. Ces points ne sont pas marqués sur ta carte en jeu : va sur place et touche-les pour remplir le registre. ${z === "sud" ? "Certains sont obligatoires pour les quêtes." : ""} L'éthérite la plus proche est calculée à vol d'oiseau.</p>${ptLayout([z, "ville", "sous"], pins, list)}`;
}
function luNotesHtml(z, pins) {
  const have = perso("lunuleRegistre"), l = LU_NOTES[z];
  const how = (s) => {
    if (typeof s === "number") { const c = LUNULE_CES.find((e) => e[0] === s); return `Confrontation « ${esc(cap1(c[2].replace(/^Défi : /, "")))} » ${pins.add(z, c[5], c[6], c[2])}`; }
    if (s === "pots") return `Aléas des pots, au sud comme au nord. Ici : ${["n", "s"].map((k) => pins.add(z, LUNULE_POTS[z][k][1], LUNULE_POTS[z][k][2], "pot")).join(" ")}`;
    if (s === "tour") return z === "sud" ? "Coffre personnel de ce boss, dans la Tour fourchue de la Force. Aussi en vente au camp nord." : "Coffre personnel de ce boss, dans la Tour fourchue de la Magie, normale ou extrême.";
    return esc(s);
  };
  const list = l.map(([n, name, img, s]) => luRec(n, name, img, have, `<div class="small">${how(s)}</div>`)).join("");
  return `<p class="muted small">${luCount(l, have)} trouvées. Les boss laissent des notes : utilise-les depuis ton inventaire pour remplir le registre.</p>${ptLayout([z], pins, list)}`;
}
function luQuestsHtml(z, pins) {
  const ok = perso("lunuleQuetes"), l = LU_QUESTS[z];
  const list = l.map(([name, steps, gives], i) => `<div class="hs-plot${ok[`${z}-${i}`] ? " pt-done" : ""}"><div class="gather-item"><span class="tag">${i + 1}</span><b>${esc(name)}</b>${ptCheck("lunuleQuetes", `${z}-${i}`, ok[`${z}-${i}`], "fait")}</div>
      ${ptSteps(steps, z, pins)}${gives ? `<div class="small ok-text">Ouvre : ${esc(gives)}</div>` : ""}</div>`).join("");
  return `<p class="muted small">${l.filter((_, i) => ok[`${z}-${i}`]).length} / ${l.length} quêtes faites, dans l'ordre.</p>${ptLayout([z, "ville"], pins, list)}`;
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
