/* ---------- Guide de raid écrit pour l'appli : La Tour de Ténèbres (chaotique), raid chaotique (CAR) ----------
   Textes et schémas à nous, avec les outils de dessin de ba.js, drs.js et ft.js. Faits recoupés : données du jeu (noms français,
   formes et tailles des attaques), guide du Conclave, Console Games Wiki, wtfdig (places de la méthode HealerOut),
   et BossMod (code public, lu seulement) pour la forme exacte des salles, les distances et les durées. */
const CA_TABS = [["prep", "🎒 Avant d'y aller"], ["dark", "🌑 Phases 1 et 3"], ["big", "💥 Leurs grosses attaques"], ["tiles", "🟦 Phase 2 : les cases"], ["roles", "📍 Phase 2 : ta place"], ["mechs", "⚡ Phase 2 : le boss"], ["shadow", "👤 Phase 2 : les ombres"], ["swap", "🔀 Chaos rampant et fin"], ["loot", "🎁 Récompenses"]];

const caA = "#c0504d", caB = "#c9a227", caC = "#2f9db0";
const caP = (x, y, t, f = "#2f8f5b") => bC(x, y, 12, f, "#fff") + bT(x, y + 4, t, "#fff", 11);
// Phases 1 et 3 : un carré posé sur la pointe, coupé à plat au nord, avec le boss (4,24 px par unité du jeu)
const caDia = (more, f = BA_FLOOR) => baSvg(`<clipPath id="d"><path d="M86 109L214 109L270 165L150 285L30 165Z"/></clipPath><path d="M86 109L214 109L270 165L150 285L30 165Z" fill="${f}" stroke="#5b6a92" stroke-width="2"/>${more}${bBoss(150, 78)}`);
const caIn = (s) => `<g clip-path="url(#d)">${s}</g>`;
// Phase 2 : 28 cases, 2 plateformes, un grand anneau (3,375 px par unité du jeu)
const caU = (v) => 150 + v * 3.375;
const caTiles = (f = "#24406b") => { let s = ""; const L = [-15, -9, -3, 3, 9, 15], t = (x, y) => { s += ftRect(caU(x - 3), caU(y - 3), 20.25, 20.25, f, "#7fa6e0"); };
  L.forEach((v) => { t(v, -15); t(v, 15); if (Math.abs(v) < 15) { t(-15, v); t(15, v); } }); [-15, 15].forEach((a) => [-21, 21].forEach((b) => { t(a, b); t(b, a); })); return s; };
const caFull = (under, over) => baSvg(`<clipPath id="r"><circle cx="150" cy="150" r="135"/></clipPath><circle cx="150" cy="150" r="125" fill="none" stroke="#333f5f" stroke-width="20"/>` + [-39, 19].map((x) => ftRect(caU(x), caU(-7.5), 67.5, 50.6, "#4a546e", "#8f9bb8")).join("") + caTiles() + `<g clip-path="url(#r)" opacity=".85">${under}</g>` + bBoss(150, 150) + over);
// Plateforme ouest vue de près : l'ombre au milieu regarde le boss, à droite (10 px par unité)
const caPlat = (under, over) => baSvg(`<circle cx="435" cy="150" r="370" fill="none" stroke="#333f5f" stroke-width="60"/>` + ftRect(45, 75, 200, 150, "#3a4560", "#8f9bb8") + ftRect(255, 0, 45, 300, "#24406b", "#7fa6e0") + under + bC(145, 150, 22, "#6b3fa0", "#c9a4ff") + bT(145, 154, "ombre", "#fff", 11) + bT(277, 154, "cases", "#fff", 12) + over);
Object.assign(BA_FIG, {
  kHand: () => baSvg(baArena + bC(150, 150, 134, "url(#h)", "none") + bC(85, 95, 42, BA_FLOOR, "#7fc4ff") + bBoss(150, 42) + `<path d="M130 50L95 82M170 50L215 42" stroke="#c9a4ff" stroke-width="8" stroke-linecap="round"/>` + bOk(85, 95) + bT(225, 70, "main levée", "#fff", 13) + bT(85, 158, "sous la main baissée", "#fff", 13)),
  kArms: () => baSvg(baArena + `<clipPath id="a"><circle cx="150" cy="150" r="134"/></clipPath><g clip-path="url(#a)">` + bC(150, 42, 104) + `</g>` + bBoss(150, 42) + `<path d="M132 66L168 92M168 66L132 92" stroke="#c9a4ff" stroke-width="7" stroke-linecap="round"/>` + bOk(150, 235)),
  kGrip: () => baSvg(ftRect(8, 8, 138, 284, BA_FLOOR, "#5b6a92") + ftRect(154, 8, 138, 284, BA_FLOOR, "#5b6a92") + bT(77, 34, "Cristal DEVANT", "#fff", 14) + bT(77, 52, "la main", "#fff", 14) + bT(223, 34, "Cristal DERRIÈRE", "#fff", 14) + bT(223, 52, "la main", "#fff", 14)
    + ftRect(55, 158, 44, 88, "url(#h)", "#ff8a80") + bC(77, 174, 14, "#59647f", "#fff") + bT(77, 179, "Toi", "#fff", 10) + drArrow(77, 154, 77, 92, "#b6f5d0") + bT(77, 276, "AVANCE", "#b6f5d0", 16)
    + ftRect(201, 82, 44, 88, "url(#h)", "#ff8a80") + bC(223, 154, 14, "#59647f", "#fff") + bT(223, 159, "Toi", "#fff", 10) + drArrow(223, 174, 223, 236, "#b6f5d0") + bT(223, 276, "RECULE", "#b6f5d0", 16)),
  kWind: () => caDia(bC(150, 165, 34, "url(#h)", "#ff8a80") + bOk(102, 165, "") + bOk(198, 165, "") + bOk(150, 213, "") + drArrow(86, 165, 48, 165, "#b6f5d0") + drArrow(214, 165, 252, 165, "#b6f5d0") + drArrow(150, 229, 150, 267, "#b6f5d0")),
  kDeath: () => caDia(bC(150, 165, 25, "url(#h)", "#ff8a80") + bOk(52, 165, "1") + bOk(248, 165, "1") + drArrow(72, 165, 108, 165, "#7fc4ff") + drArrow(228, 165, 192, 165, "#7fc4ff") + bT(150, 215, "2 : entre au centre", "#fff", 13) + bT(150, 170, "2", "#fff", 15)),
  kFlare: () => caDia(caIn(bC(30, 165, 48) + bC(270, 165, 48) + bC(150, 285, 48)) + caP(50, 165, "A", caA) + caP(250, 165, "C", caC) + caP(150, 262, "B", caB) + bOk(150, 128, "") + bT(150, 160, "tous les autres", "#fff", 14)),
  kMira: () => caDia([[95, "A", caA], [150, "B", caB], [205, "C", caC]].map(([x, t, c]) => bC(x, 137, 25, "#4d3a86", "#a07cff") + bC(x, 196, 25, "#4d3a86", "#a07cff") + caP(x, 137, t, c) + caP(x, 196, t, c)).join("") + bT(38, 122, "groupe 1", "#fff", 14) + bT(38, 222, "groupe 2", "#fff", 14)),
  kRafale: () => caDia(caIn([[68, 247, caA], [150, 290, caB], [232, 247, caC]].map(([x, y, c]) => `<path d="M${150 + (x - 150) * .35} ${50 + (y - 50) * .25}L${x} ${y}" stroke="${c}" stroke-width="30" opacity=".75"/>`).join("")) + [[112, 118, "T"], [150, 128, "T"], [188, 118, "T"], [84, 190, "A"], [150, 230, "B"], [216, 190, "C"]].map(([x, y, t]) => caP(x, y, t, t === "T" ? "#3d7fc4" : "#59647f")).join("")),
  kEyes: () => caDia([[258, 118], [86, 250]].map(([x, y]) => bC(x, y, 20, "#c0392b", "#fff") + bC(x, y, 7, "#fff")).join("") + bC(130, 150, 15, "#2f8f5b", "#b6f5d0") + drArrow(114, 146, 62, 130, "#b6f5d0") + bT(118, 188, "regarde là où il", "#fff", 13) + bT(118, 205, "n'y a rien", "#fff", 13)),
  kMap: () => caFull("", [["A", -15, 21], ["A", -9, 15], ["A", -21, 15]].map(([t, x, y]) => caP(caU(x), caU(y), t, caA)).join("") + [[-15, -21], [-9, -15], [-21, -15], [15, -21], [9, -15], [21, -15]].map(([x, y]) => caP(caU(x), caU(y), "B", caB)).join("") + [[15, 21], [9, 15], [21, 15]].map(([x, y]) => caP(caU(x), caU(y), "C", caC)).join("") + caP(38, 137, "A", caA) + caP(38, 163, "A", caA) + caP(66, 150, "B", caB) + caP(262, 137, "C", caC) + caP(262, 163, "C", caC) + caP(234, 150, "B", caB)),
  kTile: () => baSvg([[120, 60], [60, 120], [120, 120], [180, 120], [240, 120], [120, 180], [120, 240]].map(([x, y]) => ftRect(x, y, 60, 60, "#24406b", "#7fa6e0")).join("") + ftRect(120, 120, 60, 60, "#4f79b8", "#fff") + caP(150, 90, "M", caA) + caP(90, 150, "D", caA) + caP(210, 150, "T", "#3d7fc4") + drArrow(194, 142, 166, 142, "#b6f5d0") + drArrow(166, 160, 194, 160, "#b6f5d0") + bT(236, 220, "sors, puis", "#fff", 14) + bT(236, 238, "reviens", "#fff", 14) + bT(60, 220, "vide", "#fff", 13) + drArrow(74, 210, 128, 172, "#e8ecf5")),
  kCross: () => caFull(ftRect(caU(-15), 0, 101.25, 300, "url(#h)", "none") + ftRect(0, caU(-15), 300, 101.25, "url(#h)", "none"), [-1, 1].map((a) => [-1, 1].map((b) => bC(caU(21 * a), caU(16 * b), 9, "#2f8f5b", "#b6f5d0") + bC(caU(16 * a), caU(21 * b), 9, "#2f8f5b", "#b6f5d0")).join("")).join("")),
  kDonut: () => caFull(`<path fill-rule="evenodd" d="M15 150a135 135 0 1 0 270 0a135 135 0 1 0 -270 0ZM79.1 150a70.9 70.9 0 1 0 141.8 0a70.9 70.9 0 1 0 -141.8 0Z" fill="url(#h)"/>`, [[-15, -9], [-9, -15], [15, -9], [9, -15], [-15, 9], [-9, 15], [15, 9], [9, 15]].map(([x, y]) => bC(caU(x), caU(y), 9, "#2f8f5b", "#b6f5d0")).join("")),
  kSpin: () => caFull(ftRect(0, caU(-9), 300, 60.75, "url(#h)", "none") + `<g transform="rotate(45 150 150)" opacity=".6">` + ftRect(-50, caU(-9), 400, 60.75, "url(#h)", "none") + `</g><g opacity=".45">` + ftRect(caU(-9), 0, 60.75, 300, "url(#h)", "none") + `</g>`, `<path d="M176 98A58 58 0 0 1 208 150" fill="none" stroke="#e7c98a" stroke-width="5"/><path d="M200 146L216 146L208 160Z" fill="#e7c98a"/>` + bOk(caU(17), caU(-17)) + bOk(caU(-17), caU(17)) + bC(caU(33), caU(-16), 9, "#2f8f5b", "#b6f5d0") + bC(caU(-33), caU(16), 9, "#2f8f5b", "#b6f5d0") + [[-17, -17], [17, 17]].map(([x, y]) => bC(caU(x), caU(y), 13, "#8a2f2f", "#fff") + bT(caU(x), caU(y) + 4, "bouge", "#fff", 9)).join("")),
  kTurn: () => caFull(ftRect(caU(-9), 0, 60.75, 300, "url(#h)", "none"), [1, -1].map((k) => [[15, -3, "T", "#3d7fc4"], [15, -9, "T", "#3d7fc4"], [15, -15, "M", "#8a5a2f"], [10.6, -15, "D", "#8a5a2f"], [15, -21, "M", "#2f8f5b"], [21, -15, "D", "#2f8f5b"]].map(([x, y, t, c]) => bC(caU(x * k), caU(y * k), 9, c, "#fff") + bT(caU(x * k), caU(y * k) + 4, t, "#fff", 10)).join("")).join("") + bT(150, 30, "dernière ligne", "#fff", 13)),
  kPairs: () => caPlat([[199, 150], [100, 108], [100, 192]].map(([x, y]) => bC(x, y, 31, "#4d3a86", "#a07cff")).join(""), caP(187, 150, "T", caA) + caP(212, 150, "B", caB) + caP(109, 117, "D", caA) + caP(90, 100, "S1", caA) + caP(109, 183, "M", caA) + caP(90, 200, "S2", caA)),
  kSpread: () => caPlat([0, 90, 180, 270, 315, 225].map((d) => { const [x, y] = [145 + 220 * Math.sin(d * Math.PI / 180), 150 - 220 * Math.cos(d * Math.PI / 180)]; return `<path d="M145 150L${x} ${y}" stroke="#6a52b8" stroke-width="50" opacity=".55"/>`; }).join(""), caP(212, 150, "T", caA) + caP(145, 88, "B", caB) + caP(145, 212, "S2", caA) + caP(62, 150, "S1", caA) + caP(89, 94, "D", caA) + caP(89, 206, "M", caA)),
  kFront: () => baSvg(ftRect(45, 75, 200, 150, "#3a4560", "#8f9bb8") + `<path d="M45 150L255 29L255 271Z" fill="url(#h)"/>` + bC(45, 150, 20, "#6b3fa0", "#c9a4ff") + bOk(62, 98) + bOk(62, 202) + bT(150, 20, "devant : va sur le côté", "#fff", 15)),
  kSides: () => baSvg(ftRect(45, 75, 200, 150, "#3a4560", "#8f9bb8") + `<path d="M45 150L255 29L255 0L45 0Z" fill="url(#h)"/><path d="M45 150L255 271L255 300L45 300Z" fill="url(#h)"/>` + bC(45, 150, 20, "#6b3fa0", "#c9a4ff") + bOk(125, 150) + bT(190, 146, "côtés :", "#fff", 14) + bT(190, 164, "va devant", "#fff", 14)),
  kChase: () => caFull(`<path d="M99.4 99.4H200.6V200.6H99.4Z" fill="none" stroke="#ff9d5c" stroke-width="7"/>`, [[-15, 5], [-5, -15], [15, -5], [5, 15]].map(([x, y], i) => { const v = [[0, -1], [1, 0], [0, 1], [-1, 0]][i]; return drArrow(caU(x), caU(y), caU(x + v[0] * 7), caU(y + v[1] * 7), "#b6f5d0"); }).join("") + [[-15, -9], [9, -15], [15, 9], [-9, 15]].map(([x, y]) => bC(caU(x), caU(y), 9, "#3d7fc4", "#fff") + bT(caU(x), caU(y) + 4, "T", "#fff", 10)).join("") + bT(150, 42, "un tour complet, sens horaire", "#fff", 14)),
});

const CA_ROLES = (rows) => `<div class="tbl-wrap"><table class="hs-table ba-atk"><thead><tr><th>Rôle</th><th>Ta place</th></tr></thead><tbody>${rows.map(([a, b]) => `<tr><td><b>${a}</b></td><td>${b}</td></tr>`).join("")}</tbody></table></div>`;
const CA_PAGES = {
  prep: () => `<h3>C'est quoi ?</h3>
    <p><b>La Tour de Ténèbres (chaotique)</b> : un seul boss, le <b>Nuage de Ténèbres</b>, à <b>24 joueurs</b>. C'est difficile, car une seule personne perdue peut en faire tomber d'autres. À ce jour, c'est le seul raid chaotique expliqué par le Conclave.</p>
    <h3>Ce qu'il faut</h3>
    <ul><li>Un job de combat au niveau <b>100</b>, que tu connais bien.</li><li>Un équipement de niveau <b>710</b> au minimum. Au-dessus de 735, il est ramené à 735 : c'est ce que demande le Conclave.</li>
      <li>Avoir fini l'épopée de Dawntrail, puis parler au <b>ménestrel errant à Tuliyollal</b>.</li><li>De la nourriture de raid.</li></ul>
    <p>Depuis la mise à jour 7.5, on peut aussi y aller en équipe sans restriction, avec un équipement plus fort. Ce guide explique le combat normal.</p>
    <h3>Les équipes</h3>
    <p>Trois équipes de 8 : <b>A, B et C</b>. Dans chacune : 2 tanks, 2 soigneurs, 2 mêlées et 2 à distance. Une place de mêlée peut être prise par un autre DPS. Demande ton <b>équipe</b> et ton <b>numéro</b> (1 ou 2) avant de commencer : ta place en phase 2 en dépend.</p>
    <h3>Le déroulé</h3>
    ${baOrder(["<b>Phase 1</b> : une salle en losange, une des deux séries d'attaques.", "<b>Phase 2</b> : des cases fragiles et deux plateformes. L'ordre des attaques ne change jamais.", "<b>Phase 3</b> : comme la phase 1, avec <b>l'autre série</b>. Le boss tue tout le monde vers 11 min 07 s."])}
    <h3>À préparer sur tes barres</h3>
    ${baAtk([["Anti-repoussement", "Portée de bras ou Stoïcisme. Utile en phases 1 et 3."], ["Tanks et DPS à distance physiques", "Interjection ou Écorche-tête, pour <b>interrompre</b> Déluge de Ténèbres en phase 2."], ["Soigneurs", "<b>Guérison</b>, contre le Glas : il tue en <b>5 secondes</b>. Un barde peut aider son équipe.", 1]])}
    <p>Affiche aussi les <b>icônes de job</b> des autres joueurs, dans Configuration personnage, Plaques de nom, Général.</p>
    <h3>Si tu te fais toucher ou relever</h3>
    <ul><li>Une attaque évitable baisse tes dégâts. Ce malus s'additionne.</li><li>Après une résurrection, tu es protégé de presque tout pendant <b>5 secondes, tant que tu ne fais aucune action</b>. Marche seulement, et attends d'être soigné.</li><li>Soigneurs : relevez aussi les joueurs des <b>autres équipes</b>.</li></ul>`,
  dark: () => `<p>Le combat commence dans une grande salle ronde, avec 2 fois Ténèbres acérées. Puis un Déluge de Ténèbres la change en <b>losange</b>, avec le boss au nord. La phase 3 marche pareil.</p>
    <h3>Ténèbres acérées</h3>
    ${baFigs(["kHand", "Une main baissée : va dessous"], ["kArms", "Bras croisés, lames violettes : éloigne-toi"])}
    <p>Il en fait souvent. Se faire toucher donne des dégâts qui durent. Les mêlées et les tanks restent souvent <b>exprès</b> dans le grand cercle pour continuer à taper : les soigneurs doivent le savoir.</p>
    <h3>Les attaques de base</h3>
    ${baAtk([["Grand Déluge de Ténèbres", "Très gros dégâts sur tout le monde, puis un saignement. Protections. <b>Il change aussi la salle.</b>"], ["Les coups sur le tank", "Chaque coup le rend plus fragile. Échangez vers <b>6 charges</b>, et protégez-vous dès 2 ou 3 charges."]])}
    <h3>Étreinte funèbre</h3>
    ${baFigs(["kGrip", "Une main va te traverser : change de côté"])}
    ${baOrder(["Il lance l'attaque <b>deux fois</b> et lie 12 joueurs à chaque fois. Quand c'est ton tour, regarde le <b>cristal</b>.", "Cristal <b>devant</b> la main : tu devras <b>avancer</b>. Cristal <b>derrière</b> : tu devras <b>reculer</b>. Écris-le dans ton chat pour t'en souvenir.", "Tu as un compte à rebours, différent pour chacun. Avant la fin, va <b>au bord de la salle</b>, loin des autres.", "Tu es ralenti, puis la main apparaît : avance ou recule tout de suite."])}
    <p>Si la main touche quelqu'un, il reçoit un <b>Glas de 5 secondes</b>. Un soigneur peut l'enlever.</p>
    <h3>Les lasers</h3>
    <p>Quatre vagues de petites boules apparaissent au bord de la salle, et chacune tire une ligne. Elles partent <b>dans l'ordre d'apparition</b>. Trouve une place que les <b>2 premières vagues</b> ne touchent pas. Ensuite, entre là où la 1re vague vient d'exploser, puis là où la 2e a explosé.</p>
    <p>Pendant les lasers, il lance aussi <b>Giga Vent, Giga Mort ou Brasier</b> (page suivante).</p>
    <h3>Les deux séries</h3>
    ${baAtk([["Brasier d'abord", "Lasers et Brasier, Miracle ténébreux, Ténèbres acérées, Onction, Giga Brèche, Ténèbres acérées avec l'attaque gardée, lasers, puis Giga Vent ou Giga Mort."], ["Vent ou Mort d'abord", "Lasers et Giga Vent ou Giga Mort, Onction, Rafale plasmique, lasers et Ténèbres acérées avec l'attaque gardée, puis Brasier <b>sans</b> Miracle ténébreux."]])}
    <p>Tu auras une série en phase 1 et l'autre en phase 3. Les comptes à rebours de l'Étreinte continuent pendant tout ça.</p>`,
  big: () => `<h3>Giga Vent</h3>
    ${baFigs(["kWind", "Juste derrière le cercle, face à un coin"])}
    <p>« Que le tumulte ténébreux vous emporte ! » Il te repousse loin du centre, sur la moitié de la salle. Mets-toi <b>juste derrière le cercle central</b>, dans la direction d'un <b>coin : ouest, sud ou est</b>.</p>
    <p><b>Dans le cercle, tu meurs.</b> Trop loin du cercle, ou face à un côté plat, <b>tu tombes</b>. L'anti-repoussement marche aussi.</p>
    <h3>Giga Mort</h3>
    ${baFigs(["kDeath", "Pars d'un coin, puis entre au centre"])}
    ${baOrder(["« La mort n'est que le commencement... » Va <b>au bout d'un coin</b>, ouest, sud ou est : il t'attire vers le centre.", "Un cercle explose au centre. Le toucher donne un Glas de 5 secondes, et plus tu es près, plus ça fait mal.", "Attends de <b>recevoir ces dégâts</b>, puis entre au centre : un anneau touche tout le reste."])}
    <h3>Onction : l'attaque gardée pour plus tard</h3>
    <p>S'il lance <b>Onction : Giga Vent</b> ou <b>Onction : Giga Mort</b>, rien ne se passe tout de suite. L'attaque partira <b>juste après les prochaines Ténèbres acérées</b>. C'est le meilleur moment pour ton anti-repoussement.</p>
    <h3>Brasier, puis Miracle ténébreux</h3>
    ${baFigs(["kFlare", "Brasier : chacun dans le coin de son équipe"], ["kMira", "Miracle : 6 petits groupes"])}
    ${baAtk([["Brasier", "3 joueurs sont marqués, un par équipe. <b>A à l'ouest, B au sud, C à l'est</b>, tout au bout du coin. Les autres vont sous le boss, au nord. Protections. Si tu ne peux pas arriver à ton coin à temps, saute dans le vide : tu meurs seul.", 1], ["Miracle ténébreux", "Juste après, chaque soigneur est marqué : regroupez-vous à 4 sur lui. Groupe 1 au nord, groupe 2 au sud. <b>Ne superposez jamais deux groupes.</b> Soignez d'abord celui qui était seul au Brasier.", 1]])}
    <p>Tu ne vois pas bien ton marqueur ? Saute sur place quand les Brasiers apparaissent, pour vérifier si c'est toi.</p>
    <h3>Rafale plasmique</h3>
    ${baFigs(["kRafale", "Trois lignes, les tanks devant (T)"])}
    <p>Chaque équipe se met en ligne : <b>A au sud-ouest, B au sud, C au sud-est</b>. Quatre coups de suite. Les <b>2 premiers de la ligne</b> prennent beaucoup plus : ce sont les tanks, avec leurs protections. Soigneurs : protections aussi. S'il ne reste qu'un tank dans une équipe, il se met devant avec son <b>invincibilité</b>.</p>
    <h3>Giga Brèche</h3>
    ${baFigs(["kEyes", "Ne regarde ni le boss, ni les deux yeux"])}
    <p>Deux yeux apparaissent au bord. Tourne-toi vers un côté où il n'y a <b>ni boss, ni œil</b>. Sinon tu es pétrifié.</p>`,
  tiles: () => `<p>Après un nouveau Grand Déluge, le sol disparaît. Il reste des <b>cases</b> au milieu, une <b>plateforme</b> à l'ouest et une à l'est. Va à ta place <b>en avance</b> : un retard, et tu tombes.</p>
    ${baFigs(["kMap", "Au départ : 12 joueurs sur les cases, 12 sur les plateformes"])}
    <p>Sur les cases, on tape le <b>boss</b>. Sur une plateforme, on tape son <b>ombre</b> (le « suppôt de Ténèbres ») : environ 80 % de ces dégâts iront au boss à la fin de la phase. Tanks : <b>provoquez tout de suite</b>, le boss sur les cases, l'ombre sur une plateforme.</p>
    <h3>La règle des cases</h3>
    ${baFigs(["kTile", "Un coin : mêlée, distance, tank, et la case du milieu vide"])}
    ${baAtk([["Un seul joueur par case", "À deux, la case casse et <b>vous tombez tous les deux</b>.", 1], ["Une case s'use", "Après un peu plus de <b>40 secondes</b> avec quelqu'un dessus, elle disparaît. Elle prévient environ 6 secondes avant : c'est assez. <b>Sors, puis reviens</b>.", 1], ["Ne recule jamais", "Quelqu'un est peut-être derrière toi."]])}
    <h3>Qui bouge en premier ?</h3>
    ${baOrder(["Le <b>tank</b>", "Le <b>mêlée</b>, ou le DPS qui a la place de mêlée 2", "Le <b>mage</b>", "Le <b>distant</b>", "Un soigneur perdu sur les cases bouge en dernier"])}
    <h3>Les atomos</h3>
    <p>Quatre atomos apparaissent sur l'anneau, dans les diagonales. <b>Tuez-les vite</b> à distance : ils se lient à un joueur, lui volent sa vie et soignent le boss. Morts, ils laissent un <b>cercle violet</b>.</p>
    <h3>Tu es mort sur les cases ?</h3>
    ${baOrder(["Tu es relevé sur une plateforme, au hasard à l'ouest ou à l'est.", "Fais le tour par l'anneau jusqu'au cercle violet <b>de ton coin</b>.", "Marche dedans, puis <b>tourne-toi pour viser</b> une case vide : tu y es téléporté."])}
    <p><b>Attention</b> : l'anneau devient mortel après Domaines obscurs, deux fois dans la phase. Voir la page « Phase 2 : le boss ».</p>
    <p>S'il manque quelqu'un dans un coin, un tank ou un DPS d'une plateforme peut prendre sa place de la même façon.</p>`,
  roles: () => `<p>Ces places sont celles de la méthode <b>HealerOut</b>, utilisée par le Conclave : les soigneurs commencent tous sur les plateformes. <b>D'autres groupes ont d'autres places</b> : demande la méthode avant d'entrer.</p>
    <h3>Au départ</h3>
    ${CA_ROLES([["Équipe A, numéros 1", "Plateforme <b>ouest</b>"], ["Équipe A, numéros 2", "Cases du <b>sud-ouest</b> (le soigneur 2 : plateforme ouest)"], ["Équipe B, numéros 1", "Cases du <b>nord-ouest</b> (le soigneur 1 : plateforme ouest)"], ["Équipe B, numéros 2", "Cases du <b>nord-est</b> (le soigneur 2 : plateforme est)"], ["Équipe C, numéros 1", "Plateforme <b>est</b>"], ["Équipe C, numéros 2", "Cases du <b>sud-est</b> (le soigneur 2 : plateforme est)"]])}
    <h3>Dans un coin de cases</h3>
    ${CA_ROLES([["Tank", "La case qui va vers le milieu du côté"], ["Mêlée", "La petite case qui dépasse au nord, ou au sud"], ["Distance", "La petite case qui dépasse à l'ouest, ou à l'est"]])}
    <p>Laissez la case du <b>milieu du coin</b> vide : elle sert à renouveler la tienne.</p>
    <h3>Sur une plateforme</h3>
    ${baFigs(["kPairs", "Les paires (plateforme ouest)"], ["kSpread", "Dispersés (plateforme ouest)"])}
    <p>T : tank, M : mêlée, D : distance, S1 et S2 : tes soigneurs, B : le soigneur de l'équipe B. Le tank garde l'ombre <b>au milieu, tournée vers le boss</b>.</p>
    <p><b>Plateforme est</b> : le nord et le sud ne changent pas. Seuls l'ouest et l'est sont inversés, car l'ombre regarde de l'autre côté.</p>
    <p>Pour les paires, le tank et les DPS se collent au <b>bord du cercle de l'ombre</b>, et les soigneurs sont juste derrière eux.</p>
    ${baAtk([["Tours, 3 joueurs chacune", "Tank, mêlée et distance : tour du <b>nord</b>, ou celle de l'<b>extérieur</b>. Les 3 soigneurs : tour du <b>sud</b>, ou celle de l'<b>intérieur</b>."],
      ["Ronces à étirer", "Soigneur 1 : côté cases, au nord. Distance : côté cases, au sud. Soigneur 2 : côté anneau, au nord. Soigneur B : côté anneau, au sud."],
      ["Canon plasma diffus", "Sur la plateforme : tank côté cases au nord, mêlée côté cases au sud, distance côté anneau au nord, soigneur 1 côté anneau au sud. Sur l'anneau : soigneur B au nord, soigneur 2 au sud."]])}
    <p>Le site <a href="https://wtfdig.info/71/chaotic" target="_blank" rel="noopener">wtfdig ↗</a> (anglais) montre ta place exacte : choisis HealerOut, ton équipe, ton rôle et ton numéro.</p>`,
  mechs: () => `<h3>Domaines obscurs</h3>
    <p>Gros dégâts et saignement sur tout le monde. <b>L'anneau extérieur devient mortel</b> une seconde après : reviens sur ta plateforme.</p>
    <p>La 1re fois, il redevient sûr <b>environ 3 secondes après les tours</b>. La 2e fois, environ 3 secondes après la fin d'<b>Arts ténébreux triple</b>. N'y va pas avant. Le reste du temps, tu peux marcher dessus.</p>
    <h3>Rayon sphérique : les tours</h3>
    ${baAtk([["Sur une plateforme", "2 tours de <b>3 joueurs</b>."], ["Sur les cases", "8 tours, pour <b>1 ou 2</b> joueurs : compte les petits cercles violets. N'importe qui peut prendre une tour."], ["Une tour vide", "Elle peut <b>tuer tout le raid</b>. Mieux vaut 1 joueur que zéro.", 1]])}
    <p>Si une tour est déjà sur la case du tank ou du mêlée, c'est le <b>DPS à distance</b> qui bouge vers l'autre tour.</p>
    <h3>Nuée calorifique</h3>
    ${baFigs(["kCross", "Croix : dans les petites cases des coins"], ["kDonut", "Anneau : près du boss"])}
    <p>Regarde les nuages autour du boss : en <b>croix</b> ou en <b>cercle</b>. La 2e fois, c'est toujours <b>l'autre forme</b>. Il la refait une <b>3e fois</b> après la poursuite : regarde bien les nuages. Sur une plateforme : va sur l'anneau, près d'une diagonale, pour la croix, et <b>tout au bord</b> côté cases pour l'anneau.</p>
    <h3>Canon plasma</h3>
    ${baAtk([["« Soyez anéantis ! » (lumière violette)", "<b>Dispersez-vous</b>, chacun à sa place. S'il y a des morts, certains sont touchés deux fois : un tank peut utiliser son invincibilité."], ["« Sombrez dans l'abîme ! » (lumière jaune)", "<b>Regroupez-vous</b> par coin et par plateforme, en ligne, le <b>tank devant</b> avec une protection. Sur les cases : le tank sur la case du milieu du coin, les DPS serrés contre elle, <b>sans marcher dessus</b>."]])}
    <p>Il fait les deux dans la phase, l'un au début et l'autre à la fin.</p>
    <h3>Canon plasma rotatif</h3>
    ${baFigs(["kSpin", "Sens horaire : le nord-ouest et le sud-est bougent"], ["kTurn", "Sens horaire : les places à la fin"])}
    <p>Une ligne très large part vers l'<b>ouest et l'est</b>, puis tourne petit à petit, d'un quart de tour en tout.</p>
    ${baAtk([["Sens horaire (orange)", "Le coin <b>nord-ouest</b> va vers le nord-est. Le coin <b>sud-est</b> va vers le sud-ouest."], ["Sens antihoraire (bleu)", "Le coin <b>nord-est</b> va vers le nord-ouest. Le coin <b>sud-ouest</b> va vers le sud-est."]])}
    <p>Là où tout le monde arrive, les <b>2 tanks</b> se mettent sur le côté ouest ou est, quand la ligne s'en est éloignée. Le <b>mêlée</b> qui arrive va au milieu du coin, et le <b>distance</b> juste derrière lui. Ne t'arrête pas avant : la dernière ligne, du nord au sud, touche les 2 cases du milieu et la <b>moitié des cases voisines</b>.</p>
    <p>Les <b>tanks des cases bougent toujours</b>. Les DPS des deux autres coins restent <b>sur leur case</b>, même si elle s'use : bouger ferait tomber ceux qui arrivent.</p>
    <p><b>Sur une plateforme</b>, la 1re ligne la couvre en entier : sors sur l'<b>anneau</b>, du côté d'où la ligne s'éloigne. Sens horaire : au <b>sud</b> si tu es à l'ouest, au <b>nord</b> si tu es à l'est. Sens antihoraire : l'inverse. Reviens sur la plateforme quand la ligne est passée. Évite d'abord les Faisceaux de l'ombre.</p>`,
  shadow: () => `<p>L'ombre de chaque plateforme attaque pendant que le boss fait ses propres attaques. Les deux ombres ne font pas toujours la même chose : <b>regarde la tienne</b>.</p>
    <h3>Arts ténébreux triple</h3>
    <p>Elle montre <b>3 signes</b>, puis fait les 3 attaques dans cet ordre. Il y a toujours 2 coups sur une moitié, et une fois les paires ou la dispersion.</p>
    ${baAtk([["Une boule dans une main", "Elle frappe <b>ce côté</b> de la plateforme. Va de l'autre côté."], ["Une boule dans chaque main", "<b>Paires</b> : à 2, à vos places."], ["Son corps brille", "<b>Dispersion</b> : chacun à sa place, une ligne part vers chaque joueur."]])}
    <h3>Malédiction particulaire</h3>
    <p>Chaque joueur des plateformes reçoit un compte à rebours, <b>différent pour chacun</b>. À zéro, un long cône part <b>devant toi</b>. Tourne-toi à temps pour ne toucher <b>personne</b>, ni sur ta plateforme, ni sur les cases. Le poison laissé est très fort.</p>
    <h3>Tir semant, puis les ronces</h3>
    ${baOrder(["8 joueurs ont une graine sur la tête : 2 par plateforme, 4 sur les cases, sur les côtés ouest et est. <b>Pose-la sur le marqueur</b> le plus proche, au bord.", "Sur les cases, une graine posée <b>compte comme un joueur</b> : ne marche pas sur sa case. Ne marche pas non plus dans les ronces.", "« La végétation s'agite... » Sur une plateforme, le joueur <b>le plus près</b> de chaque graine est lié. Va près de la tienne.", "Une fois lié, <b>éloigne-toi vite</b> pour casser le lien. Pars seulement quand le lien est là. Va <b>à l'opposé</b> : du nord vers le sud, ou du sud vers le nord, <b>en contournant les ronces</b>."])}
    <p><b>Sur les cases</b>, deux coins sont touchés : 2 joueurs du même coin sont liés ensemble. Restez collés avant, puis le <b>tank</b> s'éloigne, ou le mêlée si le tank n'est pas lié. Tanks : commencez sur la <b>case du milieu du coin</b>, au plus près des DPS. Si tu n'es pas lié, laisse la place : va sur la case <b>à côté</b> de celle de la graine, jamais dessus. Le sprint aide.</p>
    <h3>Déluge de Ténèbres</h3>
    <p><b>À interrompre</b>, sinon gros dégâts sur tout le raid. Tank ou distant de la plateforme : décidez qui le fait.</p>
    <h3>Les Faisceaux</h3>
    ${baFigs(["kFront", "Devant : passe sur le côté"], ["kSides", "Côtés : reste devant elle"])}
    <p>L'ombre se met au bord extérieur et fait deux attaques. <b>Le nom donne l'ordre.</b></p>
    ${baAtk([["Faisceaux centrés et latéraux", "D'abord devant, puis les côtés. Pars <b>sur un côté</b>, puis reviens devant elle."], ["Faisceaux latéraux et centrés", "D'abord les côtés, puis devant. Pars <b>devant elle</b>, puis va sur un côté."]])}
    <p class="muted small">Au début de ce raid, les deux noms étaient inversés dans le jeu. C'est corrigé depuis : méfie-toi des vieux guides.</p>
    <h3>Empalement ténébreux</h3>
    <p>Gros coup en cercle sur le <b>tank</b> de la plateforme. Protection, et les autres s'écartent.</p>`,
  swap: () => `<h3>L'ordre de la phase 2</h3>
    <p>Il est toujours le même.</p>
    ${baOrder(["Domaines obscurs", "Arts ténébreux triple, puis les tours", "Nuée calorifique : croix ou anneau", "Malédiction particulaire : les premières partent presque tout de suite", "Graines, Nuée calorifique (l'autre forme), puis ronces", "Déluge de Ténèbres, <b>à interrompre</b>", "Canon plasma : dispersés ou regroupés", "Faisceaux, puis Canon plasma rotatif", "Empalement ténébreux", "<b>Chaos rampant : tout le monde change de place</b>", "Malédiction particulaire", "Faisceaux, puis les tours", "Domaines obscurs", "Rayon pénétrant, avec Arts ténébreux triple : <b>toujours les paires</b>", "Nuée calorifique", "Faisceaux", "Canon plasma : l'autre forme", "Déluge de Ténèbres, <b>à interrompre</b>", "Retour à la salle du début, puis phase 3"])}
    <h3>Chaos rampant</h3>
    <p>Les joueurs sont liés deux par deux, et <b>échangent leurs places</b>. Avant, sur une plateforme : tank et DPS côté <b>extérieur</b>, soigneurs côté <b>cases</b>. Sur les cases : reste dans ton coin, pas besoin d'être en ligne.</p>
    ${baAtk([["Soigneurs", "Vous arrivez sur <b>l'autre plateforme</b>, avec les mêmes places en miroir."], ["Tank et DPS des plateformes", "Vous arrivez sur une <b>case</b>. Applique aussitôt la règle des cases."], ["Tank et DPS des cases", "Vous arrivez sur une case <b>ou</b> sur une plateforme."], ["Tous les tanks", "<b>Provoquez tout de suite</b> : l'inimitié est remise à zéro."]])}
    <p>S'il y a des morts, les échanges sont imprévisibles : regarde où tu es, puis rejoins une place libre.</p>
    <h3>Rayon pénétrant : la poursuite</h3>
    ${baFigs(["kChase", "T : les tanks au départ. Les 4 joueurs visés font un tour des cases"])}
    ${baOrder(["Dans chaque coin, un joueur est visé : un cercle avec une flèche va le suivre.", "<b>C'est toi ?</b> Pars <b>tout de suite</b> et fais un <b>tour complet, sens horaire</b>. Pas besoin de sprint : c'est même déconseillé.", "<b>C'est un DPS de ton coin, et tu es tank ?</b> Prends sa case, une fois qu'il est parti, pour libérer le passage.", "Avant la poursuite, le <b>tank du nord-ouest</b> passe sur le côté ouest, et le <b>tank du sud-est</b> sur le côté est, juste à côté du coin. Les deux autres tanks sont déjà bien placés."])}
    <p><b>Ne meurs pas en route</b> : la poursuite passe alors sur un autre joueur.</p>
    <h3>Passer en phase 3</h3>
    <p>Le boss doit être vers <b>27 % de vie ou moins</b> pour espérer gagner. La salle redevient comme au début. Relis la page « Phases 1 et 3 » : tu auras la série d'attaques que tu n'as pas encore vue.</p>`,
  loot: () => `<h3>À chaque victoire</h3>
    <ul><li>2 <b>demi-matérias de la nuée obscure</b> et 1 <b>demi-matéria du vortex obscur</b>.</li><li>2 demi-matérias du vortex obscur en plus pour <b>chaque joueur qui gagne pour la première fois</b>.</li>
      <li>Un coffre par équipe, avec <b>2 coffres d'équipement</b>. Il n'y a pas de limite par semaine.</li></ul>
    <h3>Les objets rares</h3>
    <div class="tbl-wrap"><table class="hs-table ba-atk"><thead><tr><th>Objet</th><th>Prix chez Uah'shepya</th></tr></thead><tbody>
      <tr><td><b>Exhalaison de Ténèbres</b> (monture)</td><td>99 de la nuée obscure</td></tr><tr><td><b>Domaine ténébreux</b> (monture)</td><td>75 du vortex obscur</td></tr><tr><td><b>Coupe demi-couettes</b> (coiffure)</td><td>49 du vortex obscur</td></tr><tr><td><b>Vapeur de Ténèbres</b> (mascotte)</td><td>Seulement dans le coffre</td></tr>
      <tr><td>Équipement : tête, mains, pieds</td><td>2 de la nuée obscure</td></tr><tr><td>Équipement : torse, jambes</td><td>3 de la nuée obscure</td></tr></tbody></table></div>
    <p>Uah'shepya est à <b>Solution Neuf</b>, près des Arcades marchandes. Contre 5 demi-matérias de la nuée obscure, tu peux aussi avoir 1 demi-matéria du vortex obscur.</p>
    <h3>Le bonus temporaire</h3>
    <p>Il apparaît <b>au hasard</b> sur un centre de données et dure quelques heures, 12 au maximum. Les objets rares tombent plus souvent, et chaque équipe se partage 8 demi-matérias de la nuée obscure en plus.</p>
    <h3>Le défi : niveau d'objet minimum</h3>
    <p>Avec cette option, tout l'équipement est ramené au niveau <b>710</b>. C'est bien plus dur, mais les deux montures, la mascotte et la coiffure sont <b>garanties dans chaque coffre</b>. À garder pour un groupe qui connaît déjà bien le combat.</p>
    <h3>Le haut fait</h3>
    <p>La victoire donne <b>Nuage dissipé</b>.</p>`,
};
