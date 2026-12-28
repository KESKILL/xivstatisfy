/* ---------- Guide de raid écrit pour l'appli : Delubrum Reginae Sadique (DRS) ----------
   Textes et schémas à nous, avec les outils de dessin de ba.js. Faits recoupés : données du jeu (noms français, formes
   des attaques), guide et mémentos du Conclave, Console Games Wiki, Materia Raiding. */
const DRS_TABS = [["prep", "🎒 Avant d'y aller"], ["memento", "📜 Mémentos"], ["start", "🟢 Slimes et golems"], ["soudee", "⚔️ Trinité soudée"], ["dahu", "🐲 Dahu et duel"], ["guards", "🛡️ Gardes"], ["phantom", "👻 Fantôme"], ["avowed", "🌡️ Trinité féale"], ["mino", "🐂 Stygimoloch"], ["queen", "👑 Garde-la-Reine"]];

// Part de cercle : angles en degrés, 0 = en haut, sens horaire
const drWedge = (a, b, r = 135, f = "url(#h)", cx = 150, cy = 150) => { const p = (d) => `${(cx + r * Math.sin(d * Math.PI / 180)).toFixed(1)} ${(cy - r * Math.cos(d * Math.PI / 180)).toFixed(1)}`;
  return `<path d="M${cx} ${cy}L${p(a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${p(b)}Z" fill="${f}"/>`; };
const drArrow = (x1, y1, x2, y2, c = "#fff") => { const a = Math.atan2(y2 - y1, x2 - x1), q = (d) => `${(x2 - 11 * Math.cos(a + d)).toFixed(1)} ${(y2 - 11 * Math.sin(a + d)).toFixed(1)}`;
  return `<path d="M${x1} ${y1}L${x2} ${y2}M${q(.5)}L${x2} ${y2}L${q(-.5)}" stroke="${c}" stroke-width="4" fill="none"/>`; };
// Damier de 5 × 5 cases : bad(colonne, ligne) = case dangereuse
const drGrid = (bad = () => false) => Array.from({ length: 25 }, (_, i) => { const c = i % 5, l = Math.floor(i / 5); return `<rect x="${25 + c * 50}" y="${25 + l * 50}" width="50" height="50" fill="${bad(c, l) ? "url(#h)" : (c + l) % 2 ? BA_FLOOR : "#1a2135"}" stroke="#5b6a92"/>`; }).join("");
const drAt = (n) => 50 + n * 50;
const drTherm = (y, n, label) => bT(150, y - 14, label, "#fff", 14) + [-2, -1, 0, 1, 2].map((v) => `<rect x="${52 + (v + 2) * 40}" y="${y}" width="36" height="30" rx="4" fill="${v === n ? (n > 0 ? "#c4483f" : n < 0 ? "#3d7fc4" : "#2f8f5b") : BA_FLOOR}" stroke="#5b6a92"/>` + bT(70 + (v + 2) * 40, y + 20, v > 0 ? `+${v}` : v, "#fff", 13)).join("");
Object.assign(BA_FIG, {
  dSides: () => baSvg(bC(150, 150, 135, "url(#h)", "#5b6a92") + `<rect x="129" y="17" width="42" height="266" fill="${BA_FLOOR}"/>` + bBoss(150, 150) + bOk(150, 100) + bOk(150, 200) + bT(70, 155, "DANGER") + bT(230, 155, "DANGER")),
  dCross: () => baSvg(baArena + `<path d="M127 17H173V127H283V173H173V283H127V173H17V127H127Z" fill="url(#h)"/>` + bBoss(150, 150) + [[85, 85], [215, 85], [85, 215], [215, 215]].map(([x, y]) => bOk(x, y)).join("")),
  dBehind: () => baSvg(bC(150, 150, 135, "url(#h)", "#5b6a92") + `<path d="M222 122L272 100V200L222 178Z" fill="${BA_FLOOR}"/><rect x="210" y="120" width="12" height="60" rx="3" fill="#8f9bb8"/>` + bBoss(150, 150) + bOk(243, 150) + bT(150, 75, "DANGER") + bT(205, 108, "barrière", "#fff", 12)),
  dFront: () => baSvg(bC(150, 150, 135, BA_FLOOR, "#ff8a80") + `<rect x="232" y="120" width="12" height="60" rx="3" fill="#8f9bb8"/>` + bBoss(150, 150) + bOk(212, 150) + drArrow(150, 122, 150, 70) + drArrow(122, 150, 70, 150) + drArrow(150, 178, 150, 230) + bT(225, 108, "barrière", "#fff", 12)),
  dRings: () => baSvg([[135, 1], [108, 0], [86, 1], [65, 0], [43, 1]].map(([r, s]) => bC(150, 150, r, s ? "url(#h)" : BA_FLOOR, "#5b6a92")).join("") + bBoss(150, 30) + bOk(150, 247) + bOk(96, 150) + bT(150, 155, "sable", "#fff", 13) + bT(205, 155, "roche", "#fff", 12)),
  dSlap: () => baSvg(baArena + drWedge(180, 360) + bBoss(150, 150) + bT(85, 90, "1er coup") + bT(215, 90, "2e coup") + bOk(205, 150, "1") + bOk(95, 210, "2") + drArrow(190, 165, 115, 203, "#b6f5d0")),
  dClawIn: () => baSvg(bC(150, 150, 135, "url(#h)", "#5b6a92") + drWedge(-45, 45, 62, BA_FLOOR) + bBoss(150, 155) + bOk(150, 112) + bT(150, 60, "DANGER") + bT(150, 235, "griffes")),
  dClawOut: () => baSvg(bC(150, 150, 135, "url(#h)", "#5b6a92") + drWedge(-45, 45, 134, BA_FLOOR) + bC(150, 150, 60) + bBoss(150, 150) + bOk(150, 55) + bT(150, 240, "griffes")),
  dOpen: () => baSvg(`<rect x="12" y="12" width="276" height="276" rx="12" fill="${BA_FLOOR}"/>` + bBoss(150, 45, "Tireur") + bC(150, 190, 16, "#2f8f5b", "#b6f5d0") + bT(150, 195, "Toi", "#fff", 11) + `<path d="M${150 - 34} ${190 - 34}A48 48 0 1 0 ${150 + 34} ${190 - 34}" fill="none" stroke="#7fc4ff" stroke-width="8"/>` + drArrow(150, 72, 150, 165, "#ff8a80") + bT(222, 140, "ouverture", "#fff", 13) + bT(150, 268, "cercle sous tes pieds", "#fff", 12)),
  dShield: () => baSvg(`<rect x="12" y="12" width="276" height="276" rx="12" fill="${BA_FLOOR}"/><path d="M95 95V205M205 95V205" stroke="#ff8a80" stroke-width="12"/>` + bC(150, 150, 34, "#d9b25f") + bT(150, 155, "Garde", "#1a1408", 13) + bOk(150, 62) + bOk(150, 238) + bT(48, 155, "NON", "#ff8a80", 18) + bT(252, 155, "NON", "#ff8a80", 18)),
  dLanes: () => baSvg([0, 1, 2, 3].map((i) => `<rect x="${20 + i * 65}" y="20" width="65" height="260" fill="${i === 1 ? "url(#h)" : BA_FLOOR}" stroke="#5b6a92"/>`).join("") + `<circle cx="52" cy="75" r="22" fill="none" stroke="#e08a3c" stroke-width="14"/>` + bOk(52, 75) + drArrow(52, 115, 52, 175, "#b6f5d0") + bT(117, 145, "3", "#fff", 26) + bT(117, 165, "coups", "#fff", 13) + bC(182, 75, 29) + drArrow(182, 115, 182, 175) + bT(182, 80, "fuis", "#fff", 13) + bT(52, 262, "anneau", "#fff", 12) + bT(117, 262, "carré", "#fff", 12) + bT(182, 262, "rond", "#fff", 12) + bT(247, 262, "4 couloirs", "#fff", 11)),
  dBow: () => baSvg(baArena + drWedge(-135, 135) + drArrow(150, 128, 150, 88) + bBoss(150, 150) + bOk(150, 215) + bT(150, 72, "il regarde ici", "#fff", 13)),
  dSword: () => baSvg(baArena + drWedge(45, 315) + drArrow(150, 128, 150, 102) + bBoss(150, 150) + bOk(150, 72) + bT(150, 235, "DANGER")),
  dTemp: () => baSvg(drTherm(45, 1, "Ta température : +1") + drTherm(125, -2, "Ta malédiction : −2") + bT(150, 188, "Il faut arriver à +2", "#fff", 15) + drTherm(222, 1, "Donc prends un coup de :")),
  dArrows: () => baSvg([60, 120, 180, 240].map((x) => `<path d="M${x} 45V250" stroke="#5b6a92" stroke-width="7"/>`).join("") + `<path d="M60 90H120M120 130H180M180 175H240M60 210H120" stroke="#5b6a92" stroke-width="7"/><path d="M60 45V90H120V130H180V175H240" stroke="#d9b25f" stroke-width="4" fill="none"/>` + drArrow(240, 173, 240, 244, "#d9b25f") + bT(60, 34, "départ", "#fff", 13) + bT(240, 272, "arrivée", "#fff", 13)),
  dAlcove: () => baSvg(bC(150, 150, 140, "#4a2a6b") + bC(150, 150, 112, BA_FLOOR) + bC(150, 150, 72, "#4a2a6b") + `<rect x="134" y="18" width="32" height="30" fill="${BA_FLOOR}"/><rect x="134" y="72" width="32" height="32" fill="${BA_FLOOR}"/><rect x="134" y="252" width="32" height="30" fill="${BA_FLOOR}"/><rect x="134" y="196" width="32" height="32" fill="${BA_FLOOR}"/>` + bC(150, 150, 44, BA_FLOOR) + bC(150, 150, 20, "#d9b25f") + bT(150, 154, "Boss", "#1a1408", 11) + bOk(150, 91, "P") + bOk(150, 34, "A") + bT(212, 95, "couloir", "#fff", 12) + bT(48, 210, "mur", "#fff", 11)),
  dWill: () => baSvg(drGrid((c, l) => c === 2 || l === 1 || c === 4 || l === 3) + bC(50, 100, 15, "#8f9bb8") + bC(150, 100, 17, "#d9b25f") + drArrow(66, 100, 130, 100) + bC(250, 250, 15, "#8f9bb8") + bC(250, 200, 17, "#d9b25f") + drArrow(250, 236, 250, 220) + [[0, 0], [1, 2], [3, 2], [0, 4], [3, 4]].map(([c, l]) => bOk(drAt(c), drAt(l))).join("")),
  dSteps: () => baSvg(drGrid() + `<path d="M100 150V100H150M150 100H250V68" stroke="#d9b25f" stroke-width="5" fill="none"/>` + bC(100, 150, 18, "#3d7fc4", "#fff") + bT(100, 155, "Toi", "#fff", 11) + bC(150, 100, 17, "#d9b25f") + bT(150, 105, "2", "#1a1408", 14) + bOk(250, 50, "Fin") + bT(150, 230, "2 cases, puis 3 cases", "#fff", 15) + bT(150, 252, "= 5 en tout", "#fff", 15)),
  dGlow: () => baSvg(baArena + bC(98, 135, 82) + `<path d="M40 85L160 190M55 205L145 60M232 60V240" stroke="#e08a3c" stroke-width="6"/>` + bT(98, 235, "se croisent", "#fff", 13) + bOk(262, 150) + bOk(200, 185) + bT(98, 128, "DANGER")),
});

const DRS_ROLE = (r, b, a) => `<tr><td><b>${r}</b></td><td>${b}</td><td>${a}</td></tr>`;
const DRS_PAGES = {
  prep: () => `<h3>C'est quoi ?</h3>
    <p>La version sadique du raid de Bozja. On y va de 24 à 48 joueurs, avec 3 heures maximum. C'est <b>bien plus dur que l'Arsenal de Baldesion</b> : vas-y avec un groupe organisé, qui te donnera ta place avant le départ.</p>
    <h3>Ce qu'il faut</h3>
    <ul><li>Un job de combat au niveau 80.</li>
      <li>Le <b>rang de résistant 15</b> et <b>700 000 points de faits d'armes</b> en poche. Ils servent seulement à débloquer l'entrée.</li>
      <li>Avoir fini la quête « Que les Dieux gardent la Reine », puis « Les bons contes font les bons amis », à Gangos.</li>
      <li>Les actions oubliées et le breuvage de ton rôle (page Mémentos).</li></ul>
    <h3>Être relevé</h3>
    <p>La résurrection normale ne marche pas. Si personne ne te relève à temps, tu es <b>expulsé du raid</b>.</p>
    <ul><li><b>Vitaplume de la résistance</b> : 70 % de chances de te relever tout seul. Garde-la <b>toujours active</b>, et remets-en une après chaque mort.</li>
      <li><b>Maxi-Vie oubliée</b>, par un soigneur avec le Breuvage érémitique de saint : environ 10 % de chances à chaque essai.</li>
      <li><b>Sacrifice oublié</b> : relève à coup sûr, mais peut tuer celui qui l'utilise.</li>
      <li><b>La transcendance 3 d'un soigneur</b>.</li></ul>
    <h3>Le compteur d'erreurs</h3>
    <p>Chaque attaque évitable qui te touche peut te donner une <b>Marque de ruine</b>. Elle reste jusqu'à la fin du combat.</p>
    <div class="tbl-wrap"><table class="hs-table ba-atk"><thead><tr><th>Quand</th><th>Tu meurs à</th></tr></thead><tbody><tr><td>Jusqu'aux Gardes</td><td><b>3 erreurs</b></td></tr><tr><td>À partir du Fantôme bozjien</td><td><b>2 erreurs</b></td></tr></tbody></table></div>
    <h3>L'ordre du raid</h3>
    ${baOrder(["Slimes et golems, le raid coupé en deux", "<b>Trinité soudée</b>, puis des pièges", "Dahu (et le duel, pour un seul joueur)", "<b>Les gardes de la reine</b>", "Fantôme bozjien, puis des pièges", "<b>Trinité féale</b>, puis des pièges", "Seigneur stygimoloch, caché", "<b>Garde-la-Reine</b>"])}
    <p><b>Pièges</b> : ils sont invisibles. Reste derrière les tanks qui ont Vision radar oubliée, et n'avance qu'au signal.</p>`,
  memento: () => `<p>Ton mémento est ton sac d'actions oubliées. À l'entrée, une malle te permet de le remplir. <b>Une fois que tu as sauté dans la zone, tu ne peux plus revenir</b> : il doit être complet pour tout le raid.</p>
    <h3>Par rôle</h3>
    <div class="tbl-wrap"><table class="hs-table dr-role"><thead><tr><th>Rôle</th><th>Breuvage érémitique</th><th>Actions principales</th></tr></thead><tbody>
      ${DRS_ROLE("Tank", "de héros illustre", "Fontaine de puissance, Seuil de l'abnégation, Égide d'éther, Vision radar")}
      ${DRS_ROLE("Soigneur", "de saint", "Maxi-Vie, Barrière II, Dissipation, Forgesort, Morsure de l'acier, Méga Bannissement")}
      ${DRS_ROLE("Mêlée", "de fine lame", "Fontaine de puissance, Seuil de l'abnégation, Brise-armure")}
      ${DRS_ROLE("Distant", "d'archer émérite", "Fontaine de puissance, Seuil de l'abnégation ou Taillade, Célérité extrême")}
      ${DRS_ROLE("Mage", "de sage", "Fontaine de magie, Seuil de l'abnégation, Avalanche de sorts, Giga-soin")}</tbody></table></div>
    <p>C'est la liste du Conclave ; un autre groupe peut demander autre chose. Les quantités exactes sont dans <a href="https://drsmementosconclave.crd.co/" target="_blank" rel="noopener"><b>les mémentos du Conclave ↗</b></a>.</p>
    <h3>Pour tout le monde</h3>
    <ul><li>Plusieurs <b>Vitaplumes de la résistance</b>.</li><li>Des <b>Rideaux de lumière</b> : ils renvoient les explosions des orbes, ce qui les tue. Très utiles à la fin.</li><li>Un <b>Kit médical de la résistance</b> ou des antidotes, contre les pièges empoisonnés. Le Conclave les demande surtout aux tanks.</li></ul>
    <h3>À quoi servent les actions de soutien ?</h3>
    ${baAtk([["Vision radar oubliée", "Montre les pièges autour de toi."], ["Dissipation oubliée", "Enlève un bonus à un ennemi : Guerrière, Stygimoloch et Garde-la-Reine."],
      ["Forgesort / Morsure de l'acier", "Change tes dégâts en magiques / en physiques. Pour les Gardes seulement."], ["Méga Bannissement oublié", "Le Fantôme prend 25 % de dégâts en plus pendant 1 minute."],
      ["Barrière II oubliée", "Dégâts magiques réduits. À poser avant Trinité féale et Garde-la-Reine."], ["Égide d'éther oubliée", "Dégâts réduits de 30 % pour l'équipe. Les tanks la gardent pour ces deux mêmes boss."]])}
    <p>Le sac est trop petit ? La quête « Un mémento d'éléphant », à Gangos, l'agrandit.</p>`,
  start: () => `<p>Le raid se coupe en deux groupes de 24, qui jouent <b>en même temps</b> et doivent <b>finir ensemble</b>. Ici, <b>pas d'actions oubliées offensives</b> et pas de grosses attaques de zone.</p>
    <p>Dans les deux salles, il y a des pièges cachés : deux dans les pièces et un dans le couloir du milieu. Même visibles, ils restent dangereux.</p>
    <h3>Côté slimes</h3>
    <p>Le but : faire exploser un gros slime vert sur chacune des 4 plateformes vertes, <b>à moins de 15 secondes d'écart</b>.</p>
    ${baAtk([["Slimes verts (caillots visqueux)", "Un tank garde un gros slime sur la plateforme. On lui amène des petits : à 5 charges, il explose. Il commence à 2, donc il en faut 3."],
      ["Slimes rouges (caillots terrifiants)", "Ne les laisse <b>jamais toucher un autre slime</b> : interromps leur Fusion corporelle si besoin. Ils suivent le premier qui les tape : sors-les de la pièce, au nord ou au sud, et tuez-les.", 1],
      ["Le dernier petit slime", "<b>Attends le signal du chef</b> avant de l'amener."], ["Rupture", "Tous les verts vont exploser : cours au point de rassemblement.", 1]])}
    <p>Ne reste pas au milieu, c'est là que les slimes apparaissent.</p>
    <h3>Côté golems</h3>
    <p>Le but : tuer chaque golem <b>sur la plateforme de sa couleur</b>, dans l'ordre <b>bleu, vert, blanc, rouge</b>.</p>
    ${baAtk([["Nature changeante", "Le golem change de couleur. Bleu et vert : interromps-la toujours. Blanc et rouge : laisse-la passer <b>une seule fois</b>, puis interromps."],
      ["Golem bleu", "Il empoisonne son tank : les soigneurs utilisent Guérison tout de suite.", 1], ["Golem vert", "Il absorbe les petits golems pour taper plus fort : le tank garde ses protections pour ce moment."],
      ["Golem blanc", "Il est d'abord bleu, et empoisonne alors son tank comme le bleu. Une fois blanc, il incante une bénédiction vers 30 % de ses PV : tuez-le avant la fin."], ["Golem rouge", "Il est d'abord vert. Une fois rouge, il vise le premier qui le tape, et ses coups tuent. <b>Arrête tout et laisse le tank commencer</b> ; un distant interrompt ses coups. Gardez-le presque mort jusqu'au signal des slimes, puis le tank l'amène sur sa plateforme avec son invincibilité.", 1],
      ["Oblitération", "À la fin, étourdissez les petits golems qui l'incantent."]])}
    <p class="muted small">Cette page vient surtout du guide du Conclave : les autres sources n'expliquent pas ces deux salles. Les places de chacun y sont dessinées.</p>`,
  soudee: () => `<p>Elle change d'arme, et <b>chaque arme commence toujours par la même attaque</b>. Reste près d'elle. Le mur du bord tue.</p>
    ${baFigs(["dSides", "Aura rouge : devant ou derrière elle"], ["dCross", "Aura bleue : dans les diagonales"], ["dBehind", "Assaut normal : derrière une barrière"], ["dFront", "Assaut + Épées spectrales : devant une barrière"], ["dRings", "Fracas : va sur l'autre sol qu'elle"])}
    <h3>Quand elle change d'arme</h3>
    ${baAtk([["Aura rouge (grandes épées)", "Ses deux côtés sont touchés. Mets-toi devant ou derrière elle, bien aligné."], ["Aura bleue (sabres)", "Une croix part d'elle. Va en diagonale."], ["Aura verte (poings)", "Un rayon vise un joueur : tout le monde dedans pour partager."]])}
    <h3>Le reste</h3>
    ${baAtk([["Tempête de la Voie verdoyante", "Dégâts sur tout le monde."], ["Éventail rédempteur", "Coup large sur le tank : ne reste pas devant elle."],
      ["Fendoir singulier", "Sur le tank : à deux tanks, ou avec une invincibilité. Après Épées spectrales, un seul tank le prend."],
      ["Assaut singulier", "Va <b>derrière</b> une barrière.", 1], ["Épées spectrales, puis Assaut", "L'attaque te repousse à la place : mets-toi <b>devant</b> une barrière, qui te retient.", 1],
      ["Quatre lames, puis Quatuor", "Quatre épées s'allument l'une après l'autre. Chacune coupera la moitié de la salle, <b>dans le même ordre</b>. Reste collé à elle et fais un petit pas à chaque coup. Parfois, c'est un clone qui frappe."],
      ["Setsugekka rédempteur", "Dans l'ordre : évite les cases au sol, <b>détourne le regard de l'orbe</b>, évite les cases suivantes, puis éloigne-toi de la fleur qui grandit."],
      ["Chaînes brûlantes", "Marqué ? Regroupez-vous d'abord, puis éloignez-vous quand la chaîne apparaît."],
      ["Fracas des poings de feu", "Elle tape sur du sable ou de la roche : <b>tout le sol pareil</b> explose. Va sur l'autre."],
      ["Vague des poings de feu", "3 joueurs marqués : éloignez votre cône du groupe, sans quitter le bon sol."],
      ["Canon de pugnacité", "Les clones tirent des rayons droits sur des joueurs : écarte-toi de la ligne."],
      ["Ruée de flammes singulière", "Des clones tombent un par un sur les bords, puis traversent la salle. Attends au milieu qu'ils soient tombés, puis évite leurs couloirs <b>dans l'ordre d'arrivée</b>. Les guides ne donnent pas tous la même place : écoute l'annonce."]])}
    <details class="mkt-more"><summary>Ordre des attaques</summary>${baOrder(["<b>Sabres</b> : Tempête, clone, quatre lames et Quatuor, Setsugekka, Tempête, Éventail", "<b>Grandes épées</b> (vers 80 % de ses PV) : aura rouge, Fendoir deux fois, chaînes, Assaut, Ruée de flammes, Assaut, Tempête", "<b>Poings</b> (vers 61 %) : aura verte, Canon, Fracas, Fracas avec Vague deux fois, Canon, Tempête", "<b>Sabres</b> (vers 41 %) : aura bleue, Ruée, lames et Setsugekka, chaînes, Tempête, puis lames avec Fracas", "<b>Grandes épées</b>, avec tout mélangé : lames, Assaut, chaînes, Fracas"])}
      <p class="muted small">Épées spectrales peut tomber ou non avant chaque Fendoir et chaque Assaut. Limite de temps : environ 9 min 15 selon Console Games Wiki.</p></details>
    <p>Après le combat, <b>6 pièges</b> sont à révéler. Attends le signal.</p>`,
  dahu: () => `<p>Un petit boss rapide. <b>Ne reste jamais devant lui</b> : il charge sans prévenir.</p>
    ${baFigs(["dSlap", "Onde de choc gauche : à droite (1), puis à gauche (2)"])}
    ${baAtk([["Cri disloquant", "Des cercles tombent sous 3 joueurs, trois fois de suite. Continue de bouger."], ["Charge brûlante", "Il fonce tout droit, sans incantation."],
      ["Souffle de lave", "Un cône devant lui. Il peut tourner : tourne dans le même sens, en restant derrière."],
      ["Onde de choc gauche / droite", "Il frappe le côté annoncé, <b>puis l'autre juste après</b>. Change de côté entre les deux."],
      ["Charge bestiale", "Les monstres du bord traversent la salle en ligne droite."],
      ["Crachat enflammé", "Un numéro de 1 à 4 sur toi ? Va au marqueur du même numéro. Le feu tue les monstres du bord et <b>ouvre une place sûre</b> pour la suite."],
      ["Rugissement / Assaut forcené", "Il repousse tout le monde. Place-toi pour finir dans une place ouverte, pas sur un monstre."],
      ["Griffes prédatrices", "Les monstres du bord explosent en cercle : reste loin d'eux."],
      ["Combustion", "Deux tanks marqués : ils partent d'un côté (au nord avec le Conclave), le groupe de l'autre."],
      ["Marchosias alpha", "Des monstres liés au tank tapent de plus en plus fort : tuez-les vite."]])}
    <details class="mkt-more"><summary>Ordre des attaques</summary>${baOrder(["Cri deux fois, Charge brûlante deux fois, Souffle", "Charge bestiale, Crachat, Charge bestiale deux fois", "Onde de choc deux fois", "Rugissement, Griffes, Souffle qui tourne 5 fois", "Marchosias alpha, Cri", "Charge bestiale et Onde de choc, deux fois", "Crachat, Charge bestiale, Assaut forcené avec Combustion", "Souffle qui tourne 5 fois, Onde de choc deux fois, Charge brûlante, Souffle"])}</details>
    <h3>Le duel (un seul joueur)</h3>
    <p>Un volontaire peut affronter seul le <b>guerrier stygimoloch</b>. S'il gagne, il reçoit un gros bonus pour la suite. Il doit prendre la plateforme dorée <b>avant que le raid attaque Dahu</b>.</p>
    <p>Ce n'est pas pour une première fois, donc il n'est pas expliqué ici. Tout est dans <a href="https://drsguideconclave.crd.co/" target="_blank" rel="noopener">le guide du Conclave ↗</a>.</p>`,
  guards: () => `<p>Quatre gardes : le <b>chevalier</b>, la <b>guerrière</b>, le <b>fusilier</b> et le <b>soldat</b>. On les tape tous jusqu'à 80 %, puis ils reviennent <b>deux par deux</b>. Leurs attaques servent aussi contre Garde-la-Reine : <b>apprends-les bien ici</b>.</p>
    <p>Dans chaque duo, <b>les deux doivent mourir en même temps</b>. Garde-les éloignés l'un de l'autre, sinon ils se renforcent.</p>
    ${baAtk([["Tranchage rapide / Tir à une main", "Gros coup sur le tank."], ["Onde tranchante / Tir tous azimuts", "Dégâts sur tout le monde. Souvent deux à la suite : soigneurs, préparez-vous."]])}
    <h3>1. Chevalier et guerrière</h3>
    ${baFigs(["dClawIn", "Griffes + bouclier : colle-le, côté sans griffe"], ["dClawOut", "Griffes + épée : loin de lui, côté sans griffe"])}
    ${baAtk([["Le lien du début", "Les gardes résistent aux dégâts physiques ou magiques. Les soigneurs donnent le bon bonus : <b>Forgesort</b> aux jobs physiques, ou <b>Morsure de l'acier</b> aux jobs magiques, selon l'annonce. Mauvais bonus sur toi ? Clique dessus pour l'enlever. Relevé ? Il faut te le redonner."],
      ["Technique de maître d'armes", "Trois griffes montrent les côtés touchés : va du côté <b>sans griffe</b>. Bouclier : colle-le. Épée : éloigne-toi."],
      ["Charge de maître d'armes", "Il tombe au centre. Épée : va au bord. Bouclier : tu es repoussé depuis le centre, et l'orbe du centre part exploser vers un bord. Pars de près du centre, <b>du côté opposé à l'orbe</b>.", 1],
      ["Inversion des masses", "Relié à la guerrière, tu deviens <b>lourd</b> : tu as un bonus visible. Sinon, tu es <b>léger</b>. Les bombes reliées s'inversent aussi."],
      ["Bombes et Aire de flottement", "Tout le monde s'envole. Mets-toi près d'une bombe <b>de l'autre poids</b> que toi. Léger : grosse bombe, ou petite reliée. Lourd : petite bombe, ou grosse reliée.", 1],
      ["Pesanteur et légèreté", "Relié : va dans le <b>vent, vert</b>. Pas relié : va dans la <b>gravité, violet</b>. Reviens vite au milieu.", 1],
      ["Renforcement", "À enlever à la guerrière avec Dissipation."]])}
    <h3>2. Fusilier et soldat</h3>
    ${baFigs(["dOpen", "Analyse : tourne l'ouverture vers celui qui tire"])}
    ${baAtk([["Analyse des faiblesses", "Un cercle apparaît sous toi, <b>ouvert d'un seul côté</b>. Tourne l'ouverture vers le fusilier pour Tir tous azimuts, puis vers une tourelle.", 1],
      ["Boules de feu et crapauds", "Les boules deviennent des crapauds, sautent ailleurs, puis explosent. Retiens les grosses et suis-les des yeux."],
      ["Rideau de givre", "Glace : <b>bouge sans t'arrêter</b>."], ["Rideau de flammes", "Feu : <b>ne fais plus rien</b>, ni bouger, ni attaquer, ni incanter."],
      ["Tourelles dirigées", "Un tank avec son invincibilité prend chaque tir. Tuez vite les tourelles, sinon elles tuent tout le monde.", 1],
      ["Manipulation des ombres", "Seuls les clones <b>reliés</b> au soldat explosent vraiment. Va sur un clone qui n'était pas relié."],
      ["Ricochets frénétiques", "Les tirs vont en ligne droite, puis rebondissent sur les tourelles."]])}
    <h3>3. Les quatre boucliers</h3>
    ${baFigs(["dShield", "Tape seulement par un côté sans bouclier"])}
    <p>Il faut casser les 4 barrières magiques <b>en 1 minute</b>.</p>
    ${baAtk([["Bouclier directionnel", "Deux côtés brillent : <b>ne tape pas par là</b>, sinon tu es repoussé, étourdi et tu prends une erreur. Les côtés changent : arrête-toi au moment du changement."],
      ["Sphères immatérielles", "12 orbes. Les soigneurs se mettent dans leur cercle avec un Rideau de lumière pour les tuer. Sinon tout le monde fait moins de dégâts."],
      ["Sphères de brutalité", "Une au nord, une au sud. Un tank prend chacune et <b>on les tue vite</b>, avant la fin de leur incantation : sinon elles visent des joueurs au hasard. Un marqueur rouge sur toi, tank ? Invincibilité.", 1]])}
    <details class="mkt-more"><summary>Ordre des attaques</summary>${baOrder(["<b>Chevalier et guerrière</b> : lien, posture, bombes, Inversion, Charge, Aire de flottement, Renforcement", "Inversion, Pesanteur et légèreté, posture, Technique, Renforcement, coups sur les tanks, puis ça tourne", "<b>Fusilier et soldat</b> : boules de feu et crapauds, tourelles, Analyse, Tir tous azimuts", "Tourelles dirigées, puis Rideau de givre ou de flammes", "Ombres et tourelles, Analyse, Tir tous azimuts", "Tourelles et Ricochets, Rideau de givre ou de flammes, puis ils tuent tout le monde", "<b>Boucliers</b> : sphères et changement de côtés, deux fois"])}</details>`,
  phantom: () => `<p>À partir d'ici, <b>2 erreurs et tu meurs</b>. Les bords nord et sud tuent. Les soigneurs gardent <b>Méga Bannissement oublié</b> actif sur lui.</p>
    ${baFigs(["dLanes", "Ce que chaque symbole envoie dans son couloir"])}
    <h3>Les couloirs</h3>
    <p>La salle a 4 couloirs. Au nord, chacun a <b>deux symboles</b>, un en bas et un en haut. Chaque symbole lance une attaque dans son couloir, et <b>celui qui brille part en premier</b>.</p>
    ${baAtk([["Anneau orange", "Le danger est autour : entre <b>dedans</b> au nord et descends avec lui."], ["Rond vert", "Le danger descend : ne sois pas dans son couloir."],
      ["Carré violet", "Tout le couloir est touché <b>3 fois</b>. Après le 3e coup, il est sûr."],
      ["Contrôle des miasmes", "D'abord les symboles <b>du bas</b>, puis ceux du haut."], ["Contrôle des miasmes inversé", "D'abord ceux <b>du haut</b>, puis ceux du bas."]])}
    <p><b>La méthode de base</b> : pars au nord dans l'anneau, descends avec lui, puis attends au sud et glisse dans un couloir violet qui a fini ses 3 coups.</p>
    <h3>Le reste</h3>
    ${baAtk([["Malédiction lancinante", "Dégâts sur tout le monde."], ["Vague de malveillance", "Un grand cône vers un joueur au hasard : passe derrière lui."], ["Atroce douleur", "Gros coup sur le tank."],
      ["Pointes de glace", "Arrête de le taper jusqu'à ce qu'un joueur utilise Dissipation."],
      ["Invocation (1re fois)", "Tuez les spectres <b>sanglants</b> et <b>soignez les spectres vaporeux</b> à 100 %. Ensuite, interrompez vite sa Malédiction, sinon elle tue tout le monde.", 1],
      ["Invocation (les autres fois)", "Un spectre au nord ou au sud repousse tout le monde vers l'autre bord. Les actions contre les repoussements <b>ne marchent pas</b> : place-toi pour tomber dans l'anneau."]])}
    <details class="mkt-more"><summary>Ordre des attaques</summary>${baOrder(["Malédiction lancinante", "Miasmologie, puis Contrôle des miasmes", "Miasmologie, puis Contrôle inversé", "Invocation et ses trois vagues, Malédiction à interrompre", "Miasmologie avec le spectre qui repousse", "Vague de malveillance, Malédiction lancinante, puis ça tourne"])}<p class="muted small">Un bon groupe le tue souvent avant la première Invocation.</p></details>
    <p>Après le combat, <b>6 pièges</b> sont à révéler.</p>`,
  avowed: () => `<p>Le combat le plus compliqué à comprendre. Tout tourne autour de <b>ta température</b> : elle doit revenir à 0, sinon tu meurs. <b>Barrière II</b> avant le combat, <b>Égide d'éther</b> sur chaque Gloire de Bozja.</p>
    <h3>Ses trois armes</h3>
    ${baFigs(["dBow", "Arc : derrière elle"], ["dSword", "Épée : devant elle"], ["out", "Bâton : loin d'elle"])}
    <p>Rien ne s'affiche au sol : regarde son arme et reste à distance moyenne. Au début, elle montre ses 3 armes, puis joue <b>la 3e, la 1re, la 2e</b>, deux fois de suite.</p>
    <p class="muted small">Exemple : elle montre bâton, arc, épée. Le combat sera épée, bâton, arc, puis encore épée, bâton, arc.</p>
    <h3>La température</h3>
    ${baFigs(["dTemp", "Exemple avec une malédiction"])}
    <ul><li>Tu as une température de <b>−2 (froid) à +2 (chaud)</b>. Prends exprès un coup de l'autre signe pour revenir à 0. Exemple : tu as +1, prends −1.</li>
      <li>Déjà à 0 ? Va sur une case qui n'est pas touchée.</li>
      <li><b>Au 2e tour</b>, tu as aussi une <b>malédiction</b>, qui s'ajoute à la fin. Arrive au <b>nombre opposé</b> : malédiction −2, termine à +2.</li>
      <li>Dépasser 2 dans un sens te tue.</li></ul>
    <h3>Comment prendre le bon coup ?</h3>
    ${baAtk([["Bâton", "Mets-toi au milieu pour les 4 impacts. Ils laissent des météores chauds et froids : va près de celui qu'il te faut. Au 2e tour, des clones tirent en plus : il y a une case sûre près de chaque météore. <b>Aucune place n'est neutre</b> : ne relève personne à ce moment-là.", 1],
      ["Arc", "Un côté brûle : va du côté opposé. Des flèches chaudes et froides suivent un labyrinthe et arrivent chacune sur une case. Une case reste vide : c'est la neutre. Au 2e tour, attends que les clones aient tiré, puis cours vers le bon côté.", 1],
      ["Épée", "Elle et ses 3 clones coupent chacun la moitié de la salle, <b>deux fois</b>. Regarde la température de chaque épée. Au 2e tour, il faut parfois prendre deux coups.", 1]])}
    ${baFigs(["dArrows", "Flèches : elles tournent à chaque croisement"])}
    <p>Pour trouver ta flèche, pars de celle que tu veux et <b>tourne à chaque croisement</b>. Le chemin ne s'allume pas en sadique.</p>
    <h3>Le reste</h3>
    ${baAtk([["Gloire de Bozja", "Très gros dégâts sur tout le monde, avec un saignement."], ["Courroux de Bozja", "Coup à partager entre 3 tanks. Tous les autres restent loin de l'avant du boss."],
      ["Ordre de marche", "Une flèche sur toi : à la fin du compte à rebours, tu avances tout seul de <b>2 cases</b> dans ce sens. Prépare ton départ."],
      ["Spectres de l'ouragan de fleurs", "Des clones au bord tirent en ligne droite. Trouve la case qu'aucun ne vise."]])}
    <details class="mkt-more"><summary>Ordre des attaques, par arme</summary>${baOrder(["<b>Bâton 1</b> : température, Ordre de marche, impacts, météores, Gloire", "<b>Bâton 2</b> : température et malédiction, impacts, spectres, météores, Gloire", "<b>Arc 1</b> : Ordre de marche, Courroux, flammes, température, flèches, Gloire", "<b>Arc 2</b> : spectres, flammes, température et malédiction, Ordre de marche, flèches, Gloire, Courroux", "<b>Épée 1</b> : température, clones, deux coupes, Gloire", "<b>Épée 2</b> : température et malédiction, clones, deux coupes, Gloire"])}<p class="muted small">L'ordre des armes change à chaque fois. Après les deux tours, elle tue tout le monde.</p></details>`,
  mino: () => `<p>Il faut le battre, sinon <b>Garde-la-Reine reste invincible</b>. Il est caché avant la salle de Trinité féale : un joueur marche sur un <b>piège qui rétrécit</b>, passe sous une grille près d'une statue de lion et ouvre aux autres. Il y a des pièges derrière.</p>
    <h3>Le boss</h3>
    ${baAtk([["Fendoir horizontal", "Coup sur le tank : ne reste pas devant."], ["Vrille tranchante", "Il tourne sur lui-même et repousse, sans prévenir. Garde un peu de distance et ne tourne pas le dos au bord. Les guides ne sont pas d'accord : les actions contre les repoussements marchent selon le Conclave, pas selon Console Games Wiki."],
      ["Tannée", "Trois cônes de suite vers des joueurs au hasard : fais un pas de côté à chaque fois.", 1], ["Swing de 1111 tonz", "Énorme cercle : cours au bord.", 1],
      ["Torrent d'éclairs", "3 joueurs marqués : posez votre cercle au bord, puis revenez."], ["Saut pesant", "Éloigne-toi du point d'impact."], ["Déflagration de foudre", "Dégâts sur tout le monde."]])}
    <h3>Les 4 petits stygimolochs</h3>
    ${baFigs(["dAlcove", "P = Projection, A = Attraction"])}
    <p>Vers 70 % de ses PV, il va au centre. Un mur violet mortel ne laisse que <b>deux zones</b> : un cercle intérieur et un couloir extérieur, avec de petites <b>alcôves</b> au nord, à l'est, au sud et à l'ouest.</p>
    <ul><li><b>Dehors</b> : tanks et mêlées. <b>Dedans</b> : soigneurs. Distants et mages : là où le chef le dit.</li></ul>
    ${baAtk([["Les stygimolochs", "Un tank chacun. Ils <b>tournent tous dans le même sens</b> pour ne jamais se croiser : chaque coup compte comme une erreur, et deux trop proches accélèrent. Tuez-les pour faire tomber le mur.", 1],
      ["Pièges", "Ils apparaissent dans le couloir extérieur, jamais devant une alcôve. Certains tuent, d'autres empoisonnent. Des tanks les font sauter avec leur invincibilité.", 1],
      ["Cercle de foudre", "Toute la zone est touchée <b>sauf les alcôves</b> : entre dans une alcôve."], ["Pluie de foudre", "Des cercles sous tes pieds : continue de bouger."],
      ["Projection", "Le boss va te <b>pousser</b> : pars de l'alcôve du côté du boss.", 1], ["Attraction", "Le boss va te <b>tirer</b> : pars de l'alcôve la plus loin du boss.", 1],
      ["Orbe de feu", "Un joueur avec un Rideau de lumière se met dans son cercle pour la tuer."], ["Orbe de sable", "Enlevez son bonus avec Dissipation, puis tuez-la vite. Sinon tout le monde prend une erreur.", 1]])}
    <details class="mkt-more"><summary>Ordre des attaques</summary>${baOrder(["Fendoir, Vrille, Tannée, Swing, Torrent d'éclairs", "<b>Les stygimolochs</b> : pièges, Projection ou Attraction, Cercle et Pluie de foudre, deux fois", "Déflagration, Torrent, Swing, Torrent deux fois, Saut pesant, Tannée, Fendoir, Vrille, puis ça tourne"])}</details>`,
  queen: () => `<p>Ses propres attaques, plus celles des Gardes. <b>Barrière II</b> avant le combat, et les tanks se relaient avec <b>Égide d'éther</b>. Le bord tue.</p>
    <h3>Ses attaques</h3>
    ${baFigs(["dGlow", "Étoile du Nord : loin des lignes qui se croisent"], ["hen", "Lame du jugement : fuis le côté de l'épée"])}
    ${baAtk([["Injustice empyréenne", "Très gros dégâts sur tout le monde, avec un saignement."],
      ["Taillade purifiante", "Deux coups sur le tank. Les tanks alternent ou utilisent une invincibilité. Si <b>Glas</b> apparaît, un soigneur utilise Guérison tout de suite.", 1],
      ["Étoile du Nord", "3 lignes avancent au sol. Là où deux se croisent, une énorme explosion. Repère celles qui vont se rejoindre et va du côté où elles ne se touchent pas."],
      ["Lame du jugement", "Elle se met au bord, puis traverse. Va du côté opposé à son épée, pas sur sa ligne."],
      ["Ire céleste", "Une ligne bleue repousse des deux côtés. Mets-toi du côté où tu as le plus de place, jamais sur la ligne."],
      ["Que les Dieux gardent la Reine", "Elle prend 4 bonus : 4 Dissipations. Des orbes de foudre arrivent : renvoyez leurs coups avec un <b>Rideau de lumière</b>."],
      ["Fulmination", "Mets-toi dans un <b>dôme</b> laissé par un orbe détruit. Dehors, tu meurs.", 1]])}
    <h3>Les échiquiers</h3>
    ${baFigs(["dWill", "Édit : avance les gardes, puis trace leurs croix"], ["dSteps", "Injonction : compte tes deux déplacements"])}
    ${baAtk([["Édit de Gunnhildr (le facile)", "Deux gardes ont des points sur la tête : ils avancent <b>d'autant de cases</b>, puis touchent en croix. Ça arrive deux fois. Évite aussi l'Étoile du Nord."],
      ["Injonction de Gunnhildr (le difficile)", "Tu reçois <b>deux déplacements</b> : 2, 3 ou 4 cases chacun, jamais le même nombre. <b>Celui qui a le temps le plus court se fait en premier.</b> Pendant ce temps, 4 gardes avancent deux par deux, puis tirent en ligne droite. Les cases en diagonale comptent pour 2. Trop ou pas assez de cases : tu meurs.", 1],
      ["Lame de Gunnhildr", "Tout explose sauf <b>la case bleue</b>. Tu dois y arriver avec ton dernier déplacement.", 1]])}
    <p><b>Comment faire l'Injonction ?</b></p>
    <ol><li>Additionne tes deux nombres : <b>5, 6 ou 7</b>.</li><li>Trouve la case bleue. Elle est au nord ou au sud.</li><li>Mets-toi sur une case qui est à ce nombre de pas d'elle, et que les gardes ne toucheront pas.</li>
      <li>Fais ton premier déplacement, à l'abri des lignes.</li><li>Puis le second, jusqu'à la case bleue.</li></ol>
    <p>Le chef annonce souvent d'où partir. Avec la méthode du Conclave : une case <b>noire</b> pour 5 ou 7, une case <b>blanche</b> pour 6. Leur guide a des images et <b>deux mini-jeux pour t'entraîner</b>.</p>
    <h3>Avec les Gardes</h3>
    ${baAtk([["1. Guerrière et fusilier", "Évite l'Étoile du Nord, va dans le vent ou la gravité, puis tourne ton ouverture vers le fusilier, puis vers une tourelle."],
      ["2. Chevalier et soldat", "Tu es repoussé depuis le centre : pars vers le côté que la Lame du jugement ne touche pas. Ensuite, va sur un clone non relié, du bon côté de la 2e Lame."],
      ["3. Chevalier et fusilier", "Va du côté sans griffe, près ou loin selon la posture, puis évite les tirs. Les orbes de foudre et la Fulmination suivent."],
      ["4. Guerrière et soldat", "Laisse-toi pousser par la ligne bleue (2 cases) vers la bonne bombe. Givre : bouge. Flammes : arrête-toi. Puis envole-toi près d'une bombe de l'autre poids."],
      ["5. Tous les gardes", "Une longue suite de gros dégâts. Soigneurs : <b>ne faites que soigner</b>. Tanks : une Égide au début, l'autre sur Injustice.", 1]])}
    <details class="mkt-more"><summary>Ordre des attaques</summary>${baOrder(["Injustice, Édit et Étoile du Nord", "Taillade purifiante, Injustice", "Injonction, Lame de Gunnhildr", "Que les Dieux gardent la Reine, orbes, Fulmination", "Gardes 1, Taillade purifiante, Gardes 2, Injustice", "Injonction, Lame de Gunnhildr", "Taillade purifiante, Gardes 3, orbes, Fulmination", "Injustice, Gardes 4, Gardes 5", "Puis elle tue tout le monde"])}</details>
    <h3>Et après ?</h3>
    <p>Va chercher ta monture <b>Cerbère</b> dans les hauts faits : Combat, puis missions d'exploration. Même à terre, tu l'as si tu es encore dans la salle.</p>`,
};
