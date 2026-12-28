/* ---------- Guide de raid écrit pour l'appli : Tour fourchue de la Force (FTB) ----------
   Textes et schémas à nous, avec les outils de dessin de ba.js et drs.js. Faits recoupés : données du jeu (noms français,
   formes des attaques), guide du Conclave, Console Games Wiki, Materia Raiding (jobs de soutien). */
const FT_TABS = [["prep", "🎒 Avant d'y aller"], ["jobs", "🎭 Jobs de soutien"], ["wall", "🧱 Muraille"], ["halls", "🚪 Couloirs"], ["trio", "✨ Trio de la fosse"], ["bridge", "🌉 Pont"], ["dragon", "🐉 Dragon"], ["lock", "🔒 Salles et serrure"], ["mag", "🐂 Magitaure"]];

// Point à l'angle d (0 = nord, sens horaire) et à la distance r du centre
const ftP = (d, r) => [150 + r * Math.sin(d * Math.PI / 180), 150 - r * Math.cos(d * Math.PI / 180)];
const ftRect = (x, y, w, h, f, s = "none") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${s}" stroke-width="2"/>`;
const ftLine = (d, a, b, c, w = 5) => { const [x, y] = ftP(d, a), [u, v] = ftP(d, b); return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${u.toFixed(1)} ${v.toFixed(1)}" stroke="${c}" stroke-width="${w}"/>`; };
// Salle de la Muraille : deux carrés l'un au-dessus de l'autre, le mur au milieu
const FT_WALL = ftRect(85, 12, 130, 276, BA_FLOOR, "#5b6a92"), ftWallBoss = ftRect(85, 138, 130, 24, "#d9b25f") + bT(150, 155, "Muraille", "#1a1408", 13);
// Salle du Magitaure : 3 carrés tournés de 120° (0 = sud, 120 = nord-ouest, 240 = nord-est)
const ftSq = (rot, f) => `<rect x="109" y="191" width="82" height="82" fill="${f}" stroke="#8fa0c8" stroke-width="2" transform="rotate(${rot} 150 150)"/>`;
const ftMag = (out, sq) => bC(150, 150, 140, out, "#5b6a92") + [0, 120, 240].map((r, i) => ftSq(r, Array.isArray(sq) ? sq[i] : sq)).join("");
// o = décalage vers la droite du joueur qui regarde le boss ; la place 2 est la même dans les deux cas
const ftDag = (lines, o) => baSvg(ftMag("#1a2135", BA_FLOOR) + lines.map((d) => ftLine(d, 0, 138, "url(#h)", 24)).join("") + bBoss(150, 150)
  + [180, 300, 60].map((a) => [[o, "1", "#2f8f5b"], [17, "2", "#3d7fc4"]].map(([w, n, c]) => { const [x, y] = ftP(a - Math.atan2(w, 80) * 180 / Math.PI, Math.hypot(w, 80)); return bC(x, y, 10, c, "#fff") + bT(x, y + 4, n, "#fff", 12); }).join("")).join(""));
Object.assign(BA_FIG, {
  fNear: () => baSvg(FT_WALL + ftRect(85, 12, 130, 126, "url(#h)") + ftRect(85, 162, 130, 62, "url(#h)") + ftWallBoss + bT(150, 60, "rayons") + bT(150, 198, "DANGER") + bOk(150, 258) + drArrow(232, 90, 232, 250) + bT(262, 170, "traverse", "#fff", 13)),
  fFar: () => baSvg(FT_WALL + ftRect(85, 12, 130, 126, "url(#h)") + ftWallBoss + bT(150, 60, "rayons") + bOk(150, 182) + drArrow(110, 180, 110, 270) + drArrow(190, 180, 190, 270) + bT(150, 235, "repousse", "#fff", 13)),
  fTurn: () => baSvg(FT_WALL + ftRect(150, 12, 65, 126, "url(#h)") + ftRect(85, 162, 65, 126, "url(#h)") + ftWallBoss + bOk(182, 215) + bOk(118, 85) + `<path d="M252 185A60 60 0 0 0 252 115M244 126L252 113L262 124" stroke="#d9b25f" stroke-width="4" fill="none"/>` + bT(42, 90, "à ta droite", "#fff", 12) + bT(42, 106, "face au mur", "#fff", 12) + bT(252, 218, "à ta droite", "#fff", 12)),
  fComet: () => baSvg(FT_WALL + bC(150, 32, 17, "#e08a3c") + bT(150, 36, "gros", "#1a1408", 11) + bOk(107, 32, "M") + bOk(193, 32, "M") + ftWallBoss + bC(107, 116, 13, "#3d7fc4", "#fff") + bT(107, 121, "P", "#fff", 13) + drArrow(107, 131, 107, 215, "#7fc4ff") + bC(193, 270, 13, "#3d7fc4", "#fff") + bT(193, 275, "P", "#fff", 13) + drArrow(193, 255, 193, 205, "#7fc4ff") + bOk(135, 255) + bT(42, 28, "M : météore,", "#fff", 12) + bT(42, 44, "tout au bord", "#fff", 12) + bT(42, 112, "P : partage,", "#fff", 12) + bT(42, 128, "près du mur", "#fff", 12) + bT(257, 262, "P : partage,", "#fff", 12) + bT(257, 278, "au bord", "#fff", 12)),
  fCones: () => { const [a, b] = ftP(-60, 72), [c, d] = ftP(60, 72); return baSvg(`<clipPath id="c"><circle cx="150" cy="150" r="134"/></clipPath>` + baArena + `<g clip-path="url(#c)">` + drWedge(60, 180, 300, "url(#h)", a, b) + drWedge(180, 300, 300, "url(#h)", c, d) + `</g>` + bBoss(a, b, "1") + bBoss(c, d, "2") + bC(150, 150, 19, "#8f9bb8") + bT(150, 155, "3", "#1a1408", 12) + bOk(150, 45) + bT(150, 230, "DANGER")); },
  fSnow: () => baSvg(baArena + bBoss(150, 150) + bC(150, 38, 22, "#e8ecf5", "#fff") + bT(150, 42, "boule", "#1a1408", 11) + `<path d="M150 60V262" stroke="#7fc4ff" stroke-width="4" stroke-dasharray="8 6"/>` + bBoss(150, 150) + bOk(150, 268, "Lié") + bC(120, 272, 9, "#3d7fc4", "#fff") + bC(180, 272, 9, "#3d7fc4", "#fff") + drArrow(175, 170, 210, 235) + drArrow(125, 170, 90, 235) + bT(228, 175, "le lien passe", "#fff", 11) + bT(228, 190, "par le boss", "#fff", 11)),
  fTower: () => baSvg(bC(150, 20, 250, BA_FLOOR, "#ff8a80") + bBoss(150, 45) + drWedge(194, 220, 118, "url(#h)", 150, 160) + drWedge(140, 166, 118, "url(#h)", 150, 160) + bC(150, 160, 30, "#5b2a2f", "#ff8a80") + bOk(150, 160, "Tank") + bOk(101, 232, "DPS") + bOk(199, 232, "Soin") + bT(212, 158, "la tour", "#fff", 13) + bT(150, 100, "les autres tanks", "#fff", 13)),
  fPizza: () => baSvg(baArena + [0, 120, 240].map((a) => drWedge(a, a + 60)).join("") + [0, 60, 120].map((a) => ftLine(a, -135, 135, "#5b6a92", 2)).join("") + bC(150, 150, 52) + bBoss(150, 150) + [90, 210, 330].map((a) => bOk(...ftP(a, 98), "1")).join("") + [30, 150, 270].map((a) => { const [x, y] = ftP(a, 98); return bC(x, y, 14, "#3d7fc4", "#fff") + bT(x, y + 5, "2", "#fff", 12); }).join("")),
  fWater: () => baSvg(bT(150, 32, "Une fois gelée :", "#fff", 15) + bC(80, 100, 48) + bC(80, 100, 17, "#3d7fc4", "#cfe9ff") + bT(80, 172, "simple : cercle", "#fff", 13) + `<path d="M208 52H232V88H268V112H232V148H208V112H172V88H208Z" fill="url(#h)"/>` + bC(220, 100, 17, "#3d7fc4", "#cfe9ff") + `<path d="M220 88V112M208 100H232" stroke="#fff" stroke-width="4"/>` + bT(220, 172, "à piques : croix", "#fff", 13) + bC(150, 230, 30, "#1f4a3a", "#b6f5d0") + bT(150, 236, "4", "#fff", 18) + bT(150, 282, "à geyser : tour à 4 joueurs", "#fff", 13)),
  fIce: () => baSvg(baArena + [105, 195].map((y) => [60, 120, 180, 240].map((x) => bC(x, y, 21, "#2b5f94", "#7fc4ff")).join("")).join("") + bC(180, 105, 21, "#e8ecf5", "#fff") + bT(180, 109, "glace", "#1a1408", 11) + bC(240, 195, 21, "#e8ecf5", "#fff") + bT(240, 199, "glace", "#1a1408", 11) + bBoss(150, 150) + bOk(268, 142, "1") + drArrow(266, 160, 254, 178, "#b6f5d0") + bC(228, 224, 12, "#2f8f5b", "#b6f5d0") + bT(228, 229, "2", "#fff", 12) + bT(120, 245, "la glace près du bord", "#fff", 11) + bT(120, 259, "montre le côté", "#fff", 11)),
  fRooms: () => baSvg(ftRect(105, 105, 90, 90, "#1f2840", "#d9b25f") + bT(150, 155, "Serrure") + [[52, 50, "Golem", "gros poison"], [248, 50, "Chevalier", "invulnérable"], [45, 150, "Berserker", "glas"], [255, 150, "3 chauves-souris", "esquive"], [52, 250, "Spectre", "commence ici"], [248, 250, "Arme", "voleur"]].map(([x, y, n, t]) => ftRect(x - 46 + (x === 45 ? 3 : x === 255 ? -3 : 0), y - 30, 92, 60, BA_FLOOR, "#5b6a92") + bT(x + (x === 45 ? 3 : x === 255 ? -3 : 0), y - 3, n, "#fff", n.length > 12 ? 10.5 : 14) + bT(x + (x === 45 ? 3 : x === 255 ? -3 : 0), y + 15, t, "#d9b25f", 11)).join("") + bT(150, 24, "Nord", "#8f9bb8", 12)),
  fAxe: () => baSvg(ftMag("url(#h)", BA_FLOOR) + bC(150, 150, 82) + bBoss(150, 150) + [180, 300, 60].map((a) => bOk(...ftP(a, 106))).join("") + bT(150, 118, "DANGER")),
  fLance: () => baSvg(bC(150, 150, 140, BA_FLOOR, "#5b6a92") + `<path fill-rule="evenodd" d="M150 10A140 140 0 1 1 149.9 10ZM150 98A52 52 0 1 0 150.1 98Z" fill="url(#h)"/>` + [0, 120, 240].map((r) => ftSq(r, "url(#h)")).join("") + bBoss(150, 150) + [0, 120, 240].map((a) => bOk(...ftP(a, 36), "")).join("") + bT(...ftP(0, 100), "DANGER") + bT(150, 240, "DANGER")),
  fZones: () => baSvg(ftMag("#3a2f1f", BA_FLOOR) + bBoss(150, 150) + bT(150, 240, "zone 1", "#fff", 14) + bT(ftP(300, 82)[0], ftP(300, 82)[1] + 5, "zone 2", "#fff", 14) + bT(ftP(60, 82)[0], ftP(60, 82)[1] + 5, "zone 3", "#fff", 14) + bT(150, 50, "zone 4 :", "#e7c98a", 14) + bT(150, 67, "tout le reste", "#e7c98a", 13)),
  fRune: () => { const [x, y] = ftP(0, 118); return baSvg(ftMag("url(#h)", BA_FLOOR) + bC(x, y, 26, "#7b4fc4", "#fff") + bT(x, y + 5, "Grosse", "#fff", 11) + bBoss(150, 150) + [180, 300, 60].map((a) => bOk(...ftP(a, 82))).join("") + bT(222, 45, "l'extérieur", "#fff", 12) + bT(222, 59, "explose", "#fff", 12)); },
  fHoly: () => baSvg(ftMag("#1a2135", BA_FLOOR) + bBoss(150, 150) + [[60, 1], [180, 2], [300, 3]].map(([a, n]) => { const [x, y] = ftP(a, 78); return bC(x, y, 17, "#3d7fc4", "#fff") + bT(x, y + 6, n, "#fff", 17); }).join("") + [60, 180, 300].map((a) => bOk(...ftP(a, 131), "")).join("") + bT(150, 60, "sors par l'arrière", "#fff", 13)),
  fDagA: () => ftDag([0, 120, 240], 38),
  fDagB: () => ftDag([60, 180, 300], -29),
});

const FT_JOB = (j, n, q) => `<tr><td><b>${j}</b></td><td>${n}</td><td>${q}</td></tr>`;
const FT_JOBS = (rows) => `<div class="tbl-wrap"><table class="hs-table dr-role"><thead><tr><th>Job fantôme</th><th>Combien</th><th>À quoi il sert ici</th></tr></thead><tbody>${rows.map((r) => FT_JOB(...r)).join("")}</tbody></table></div>`;
const FT_PAGES = {
  prep: () => `<h3>C'est quoi ?</h3>
    <p>Le raid difficile de l'île de Lunule Méridionale : quatre boss, avec des couloirs piégés entre eux. On y va de <b>24 à 48 joueurs</b>, et une sortie peut durer jusqu'à 4 heures. C'est un contenu de niveau <b>sadique</b> : vas-y avec un groupe organisé.</p>
    <p class="muted small">Ce guide parle seulement de la Tour de la <b>Force</b>. La Tour de la <b>Magie</b>, sur Lunule Septentrionale, est un autre raid : sa version extrême a son propre guide.</p>
    <h3>Ce qu'il faut</h3>
    <ul><li>Un job de combat au niveau 100 et le <b>niveau de savoir 20</b>.</li><li>Avoir fini la quête « Le cercle des civilisations disparues ».</li>
      <li>Des <b>Sceaux arcaniques de la Force</b>, vendus par le numismate de l'expédition, sur l'île. Un seul suffit pour entrer ; le Conclave conseille d'en avoir 4 par soirée.</li>
      <li>Un job de soutien utile au raid, au niveau maximum (page suivante). Le Conclave demande d'en avoir maîtrisé au moins 4.</li><li>De la nourriture de raid.</li></ul>
    <h3>Entrer dans la tour</h3>
    ${baOrder(["Attends la météo <b>Mirages</b>. Sur une île toute neuve, elle arrive après environ 5 minutes, et ne dure que 5 minutes.", "Va au <b>Pavillon solitaire</b>, au centre de la carte.", "Touche une <b>Torche ancienne</b> et offre un sceau. Tu dois avoir le bonus <b>Droit d'entrée à la Tour fourchue</b> : sans lui, tu restes dehors.", "Reste sur le socle. Il faut <b>24 joueurs</b> qui ont offert un sceau. Plus de 48 candidats ? C'est tiré au sort, et offrir plusieurs sceaux aide. Pas pris ? Ils te sont rendus.", "Dans la première salle, choisis ton job et ton job de soutien. <b>Une fois sorti de cette salle, tu ne peux plus en changer.</b>"])}
    <h3>Être relevé</h3>
    <p>Les résurrections normales ne marchent pas. Il reste : <b>Réanimation</b> (alchimiste fantôme), <b>Magi Vie</b> (mage blanc fantôme) et la <b>transcendance 3 d'un soigneur</b>.</p>
    <p>Tu peux être relevé <b>3 fois dans tout le raid</b>. Ensuite, si tu meurs, c'est fini pour toi.</p>
    <p>Tout le monde est mort ? <b>N'accepte pas le retour au camp</b> : souvent, un joueur gardé en réserve peut relever le groupe. Attends la consigne.</p>
    <h3>Le compteur d'erreurs</h3>
    <p>Chaque attaque évitable donne une <b>Marque de ruine III</b>. Elle reste jusqu'à la fin du combat. <b>À la 3e, tu meurs.</b></p>
    <h3>Les pièges</h3>
    <p>Ils sont invisibles, dans les zones <b>entre les boss</b>. Seul le voleur marche devant. Le rôdeur les fait exploser de loin, sur ordre.</p>
    ${baAtk([["Piège normal", "Tue celui qui marche dessus et ceux qui sont tout près.", 1], ["Méga piège", "Énorme explosion : il peut tuer tout le raid. Éloigne-toi beaucoup avant qu'on le déclenche.", 1]])}
    <p class="muted small">Le Conclave laisse parfois un tank déclencher un piège avec son invincibilité. Console Games Wiki dit que ça ne protège plus depuis la mise à jour 7.55.</p>
    <h3>L'ordre du raid</h3>
    ${baOrder(["<b>Muraille démonique</b>", "Couloirs piégés, le raid coupé en deux", "<b>Trio de la fosse</b>", "Pont, le raid coupé en deux", "<b>Dragon marmoréen</b>", "Six salles, puis la serrure", "<b>Magitaure</b>"])}
    <p>Il y a 6 équipes de 8 : <b>A, B, C</b> et <b>1, 2, 3</b>. Retiens bien la tienne : elle décide de ta place partout.</p>`,
  jobs: () => `<p>Sans certains jobs fantômes, le raid est <b>impossible</b>. Ton chef répartit les rôles avant l'entrée : dis-lui ce que tu as.</p>
    <h3>Obligatoires</h3>
    ${FT_JOBS([["Voleur", "2", "Détection des pièges, portes fermées, et Désarmement sur l'Arme gardienne."], ["Géomancien", "2", "Flottement, pour marcher sur le sol électrique et ouvrir le chemin."],
      ["Chronomancien", "2", "Magi Dissipation : Archidémon, Arabesque, scaraléoptères et Chevalier gardien. Magi Méga Lenteur sur les monstres."], ["Barde", "2, ou 1 par équipe", "Lied arrêté, pour figer les idoles du pont."], ["Berserker", "1 au moins", "Fureur, contre l'unité de contrôle du Magitaure."]])}
    <p>Les groupes de deux, c'est un pour chaque moitié du raid (A/B/C et 1/2/3).</p>
    <h3>Très utiles</h3>
    ${FT_JOBS([["Alchimiste ou Mage blanc", "1 par équipe", "Relever les morts."], ["Paladin", "1 par équipe", "Défense et Promesse, contre les plus gros coups. Prière à chaque cristal de savoir."], ["Rôdeur", "2", "Magi Faucon, pour faire exploser les pièges de loin."],
      ["Samouraï, Artilleur, Devin", "1 de chaque", "Iainuki, Tir et Châtiment peuvent tuer net : il en faut pour le Berserker gardien."], ["Artilleur ou Danseur", "1", "Canon affaiblissant ou Envoûtement : le boss tape moins fort et prend plus de dégâts. Les deux ne s'ajoutent pas."], ["Chevalier mage", "1", "Magi Lame Brasier : le boss prend plus de dégâts."]])}
    <p>Pas de rôle précis ? <b>Samouraï</b> est simple et fait beaucoup de dégâts. Son action Shirahadori protège aussi d'un gros coup physique.</p>
    <h3>À ne jamais faire</h3>
    <ul><li><b>Magi Crapaud sur les idoles du pont</b> : tout le raid meurt.</li><li>Faire exploser un piège sans l'accord du chef.</li><li>Une grosse attaque de zone près d'une barrière du pont : tu réveilles les monstres derrière.</li></ul>
    <p class="muted small">Chaque groupe a ses règles. Le Conclave, par exemple, refuse les moines, les nécromanciens et les freelances fantômes.</p>`,
  wall: () => `<p>Un mur qui coupe la salle en deux. Quand il s'envole, tu peux passer dessous. <b>Tu peux tomber dans le vide</b>, et <b>rester sous le mur quand il retombe tue</b>.</p>
    <p class="muted small">Son point faible : la foudre.</p>
    <h3>Les deux mots à retenir</h3>
    ${baFigs(["fNear", "Écrasant : traverse, puis va loin du mur"], ["fFar", "Balayant : traverse, puis reste près du mur"], ["fTurn", "Pivot à gauche : va à droite, face au mur"])}
    <p><b>Écrasant</b> : il tape autour de lui, donc <b>loin</b>. <b>Balayant</b> : il te repousse, donc <b>près de lui, mais pas dessous</b>. Ces deux mots reviennent dans presque toutes ses attaques. L'anti-repoussement marche sur « balayant ».</p>
    ${baAtk([["Extra Ténèbres démoniaques", "Très gros dégâts sur tout le monde. Protections et soins."], ["Glyphe Magia", "Gros coup sur les 3 premiers tanks. Restez loin du groupe."],
      ["Rayon ténébreux écrasant / balayant", "Des rayons vont toucher toute une moitié de salle. Passe sous le mur, puis applique « écrasant » ou « balayant ». Il recommence aussitôt : repasse de l'autre côté.", 1],
      ["Glyphe démoniaque écrasant / balayant", "Pareil, avec 3 tours de chaque côté. <b>Une moitié du raid passe sous le mur</b> pendant qu'il est en l'air (A, B et C avec le Conclave). Quand le mur est retombé, entre dans la tour de ton équipe : <b>4 joueurs minimum</b> par tour."],
      ["Pivot à gauche / à droite", "Va du côté <b>opposé</b> au mot annoncé, en regardant le mur. Il y en a deux de suite : après le premier, passe <b>derrière</b> lui pour le second. Il finit toujours tourné vers le <b>nord</b> et touche tout ce qui est devant : tout le monde finit donc au <b>sud</b>.", 1],
      ["Invocation (démons)", "Trois monstres de chaque côté : chaque équipe tue le sien. Le chronomancien enlève tout de suite la protection de l'<b>Archidémon</b> avec Magi Dissipation. Trop lent, et ils massacrent le groupe."],
      ["Magi Apocalypse", "Le temps est écoulé : tout le monde meurt.", 1]])}
    <h3>Cométéore démoniaque</h3>
    ${baFigs(["fComet", "Météores au bord, du côté du gros météore"])}
    <p>D'abord, évite « écrasant » ou « balayant » comme d'habitude. <b>Ne te colle au mur qu'une fois qu'il est retombé.</b></p>
    <ul><li><b>Météore sur toi</b> (8 joueurs) : va du côté du gros météore et colle-toi <b>tout au bord</b>. Si c'est « balayant », laisse-toi pousser jusqu'au bord : pas d'anti-repoussement. Une fois ton météore posé, sprinte jusqu'à un joueur à partager pour repasser de l'autre côté.</li>
      <li><b>Marque de partage</b> (4 joueurs) : elle a des flèches et fait <b>voler tout le groupe</b> dans leur sens. Pointe-les vers le mur. Du côté des météores, mets-toi près du mur <b>après sa chute</b>. Du côté sûr, mets-toi au bord.</li>
      <li><b>Rien sur toi</b> : va du côté <b>sans</b> gros météore et partage. Répartissez-vous entre les deux marques.</li></ul>
    <h3>Microgravité</h3>
    <p>Des statues et 6 tours apparaissent d'un seul côté : 3 au sol et <b>3 en l'air</b>.</p>
    ${baOrder(["Va du côté des tours et évite « écrasant » ou « balayant ».", "La moitié du raid se colle à une statue pour s'envoler. Avec le Conclave, ce sont A, B et C.", "Entre dans la tour de ton équipe, au sol ou en l'air.", "Les statues retombent en gros cercles : file dans le <b>coin sans statue</b>."])}
    <details class="mkt-more"><summary>Ordre des attaques</summary>${baOrder(["Extra Ténèbres, Rayon deux fois", "Glyphe Magia, Glyphe démoniaque et ses tours", "Pivot deux fois, Cométéore", "Pivot deux fois, Invocation des démons", "Statues et Microgravité", "Pivot deux fois, Cométéore, Rayon, Glyphe Magia, Extra Ténèbres", "Magi Apocalypse : tout le monde meurt"])}</details>`,
  halls: () => `<p>Le raid se coupe en deux : A/B/C d'un côté, 1/2/3 de l'autre. Les deux chemins sont pareils. <b>Le côté change selon les groupes</b> : attends l'annonce avant de partir.</p>
    <h3>Comment avancer</h3>
    ${baOrder(["Le <b>voleur</b> passe devant et montre les pièges. Tout le monde reste derrière lui.", "Le <b>tank</b> tape en premier. Laisse-lui le temps.", "Le <b>chronomancien</b> ralentit les monstres : tu as plus de temps pour éviter.", "Le <b>géomancien</b> utilise Flottement pour passer les deux sols électriques et ouvrir le chemin.", "Le <b>voleur</b> traverse seul une salle contre la montre, puis ouvre la porte du coffre.", "Au téléporteur de sortie, <b>n'y touche pas</b> avant l'annonce : c'est un aller simple."])}
    <h3>Les monstres</h3>
    <p>Leurs attaques au sol <b>tuent d'un seul coup</b>. Évite d'abord, tape ensuite.</p>
    ${baAtk([["Manticore : Marteau dextre / senestre", "Elle frappe la moitié annoncée, <b>puis l'autre moitié juste après</b>. Change de côté entre les deux. Le tank la tourne face au groupe, ou dos au groupe.", 1],
      ["Scaraléoptère : Garde rhino", "Il esquive presque tout : le chronomancien utilise Magi Dissipation."], ["Orbes vertes", "Elles se promènent. Entrer dans leur cercle, c'est 1 minute de <b>silence</b>, impossible à enlever."]])}
    <p>Les actions qui tuent net marchent sur ces monstres (Iainuki, Tir, Châtiment). Le Conclave interdit <b>Fureur</b> aux berserkers ici et sur le pont.</p>
    <p class="muted small">Il y a des coffres cachés. Certains groupes les ignorent pour gagner du temps.</p>`,
  trio: () => `<p>Trois boss : <b>Phobos</b>, <b>Néregat</b> et <b>Tritonien</b>. Tour à tour, l'un va au centre pendant que les deux autres se transforment. Le bord tue.</p>
    <p class="muted small">Points faibles selon le Conclave : foudre pour Phobos (vert), glace pour Tritonien (rouge), feu pour Néregat (violet). Console Games Wiki conseille plutôt les attaques sacrées sur les trois.</p>
    <h3>Ce qui revient tout le temps</h3>
    ${baFigs(["fCones", "Cônes de fin de phase : derrière, entre les deux boss"])}
    ${baAtk([["Combat décisif", "Trois énormes cercles : <b>n'en prends qu'un</b>, sinon tu meurs. Tu es alors lié à un boss, le <b>seul que tu peux taper</b>. Regarde ton lien : ce n'est pas toujours le boss prévu.", 1],
      ["Éventrement", "Gros cône sur le tank : ne reste pas à côté de lui."], ["Artillerie lourde", "Une ligne sur un joueur : tout le monde dedans pour partager."],
      ["Éventrement et artillerie lourde", "Les deux ensemble. En regardant le centre, le <b>tank à gauche, le groupe à droite</b>."], ["Attaque Delta", "Trois coups très forts sur tout le monde. Regroupe-toi pour être soigné."],
      ["Méga Feu, Glace ou Bactérie", "À la fin de chaque phase, deux boss tirent un très grand cône vers le centre. Va <b>entre les deux, vers le bord</b>. Pris dans les deux : 2 erreurs."]])}
    <p><b>Tanks</b> : reprenez votre boss à chaque fin de phase, quand les liens reviennent.</p>
    <h3>1. Phobos et les slimes</h3>
    <p>Paradis empoisonné te donne <b>1 à 3 charges</b>, rouges ou bleues. Tu dois les enlever avant la fin.</p>
    ${baOrder(["Regarde ta couleur et ton nombre.", "Regarde où les slimes vont sauter : 4 sauts chacun, dans les 4 diagonales. L'ordre est montré avant.", "Fais-toi toucher par le slime <b>de l'autre couleur</b>, autant de fois que tu as de charges. Exemple : 2 bleues, donc 2 sauts du slime <b>rouge</b>.", "À zéro ? N'en touche plus aucun. Au dernier saut, une moitié de salle est toujours sûre."])}
    ${baAtk([["Les deux slimes en même temps", "Ne sois jamais touché par les deux à la fois.", 1], ["Explosion toxique", "S'il te reste une seule charge, tu meurs, même invincible.", 1]])}
    <p>Mort à ce moment ? N'accepte d'être relevé qu'<b>après les cônes</b>.</p>
    <h3>2. Néregat et les boules de neige</h3>
    ${baFigs(["fSnow", "Lié : fais-toi pousser en face de ta boule"])}
    ${baAtk([["Branle-bas de boule de neige", "Chaque boule roule 3 fois en ligne. A, B et C prennent la boule du nord ; 1, 2 et 3 celle du sud. Une équipe par ligne, <b>4 joueurs minimum, un tank devant</b>. A et 1 prennent la première ligne, B et 2 la deuxième, C et 3 la troisième. <b>N'en prends qu'une</b> : la suivante te tuerait.", 1],
      ["Impact glacé", "Tout le monde est repoussé depuis le centre. <b>Lié</b> : place-toi pour partir à l'opposé de ta boule, le lien doit passer par le boss. Les autres se partagent entre les deux liés. Collez-vous <b>tout au bord</b> : un peu trop vers le centre, et c'est la mort.", 1],
      ["Casser les boules", "Elles sont invincibles jusque-là. Ensuite, tuez <b>les deux</b> avant la fin de leur incantation. Une ligne ratée rend ça impossible.", 1]])}
    <h3>3. Tritonien et les boules de feu</h3>
    ${baFigs(["fTower", "Autour de la tour, en regardant le centre"])}
    <p>Des flèches au sol tournent, puis s'arrêtent : la tour est là. Il y en a une pour A/B/C et une pour 1/2/3.</p>
    ${baOrder(["Un tank dans la tour prend <b>3 énormes coups</b> : protections sur le premier, invincibilité ou Promesse pour les suivants.", "À chaque coup, un cône part vers un DPS et un autre vers un soigneur. DPS à gauche, soigneurs à droite. Les autres tanks restent vers le centre.", "Tous se regroupent sur les DPS et <b>tournent dans le sens horaire</b> : 3 cercles tombent sous vos pieds. Restez groupés pour partager une ligne.", "Retour en place pour 3 nouveaux coups, avec un autre tank si besoin.", "Tuez les deux boules de feu avant la fin de leur incantation. La vôtre est morte en premier ? N'approchez pas trop de l'autre, ses cônes vous viseraient."])}
    <p class="muted small">C'est le placement du Conclave. Certains groupes américains mettent les soigneurs de chaque côté de la tour.</p>
    <h3>4. Les trois réunis</h3>
    ${baFigs(["fPizza", "Dégâts collatéraux : 3 parts, puis les 3 autres"])}
    <p><b>Empoignade effrénée</b> : ils fusionnent au centre avec un gros coup pour tous. Ne marche plus dans l'anneau du milieu. Une équipe par part : évitez les 2 vagues de cônes, puis <b>écartez-vous dans votre part</b>, car chacun prend un petit cercle. Avec le Conclave : DPS à gauche, tanks et soigneurs à droite. Ça recommence une fois, puis Fusion explosive tue tout le monde.</p>
    <details class="mkt-more"><summary>Ordre des attaques</summary>${baOrder(["Combat décisif, Éventrement", "<b>Phobos</b> : charges, slimes, Explosion toxique, cônes", "Attaque Delta, Artillerie lourde", "<b>Néregat</b> : boules de neige, Impact glacé, cônes", "Attaque Delta, Éventrement et artillerie lourde", "<b>Tritonien</b> : tours, cercles, tours, cônes", "<b>Fusion</b> : Dégâts collatéraux deux fois, puis Fusion explosive"])}</details>`,
  bridge: () => `<p>Deux ponts côte à côte, une moitié du raid sur chacun. Chaque côté a besoin d'un <b>barde</b>, d'un <b>géomancien</b> et si possible d'un <b>chronomancien</b>.</p>
    <h3>Tout le long</h3>
    ${baAtk([["Le feu derrière", "Il brûle mais ne tue pas tout de suite. <b>Ne cours pas devant le groupe</b> pour le fuir : les pièges, eux, tuent."],
      ["Magi Lance", "Des lignes à partager, dans les parties 1, 2 et 4. Tout le monde <b>sur la même ligne, un tank devant</b>. Celui de devant doit laisser sa place au tank suivant : ordre A/1, B/2, C/3.", 1]])}
    <h3>Partie 1</h3>
    <p>Un bhut et deux épouvantômes. Interrompez <b>Méga Paralysie</b> du bhut. Puis cassez la barrière, <b>sans grosse attaque de zone</b> : une Arabesque attend juste derrière. Avancez en même temps que l'autre pont.</p>
    <h3>Partie 2</h3>
    ${baAtk([["Ténèbres denses, puis diffuses", "L'Arabesque se renforce. Le chronomancien lui enlève ce bonus avec Magi Dissipation <b>tout de suite</b>, sinon le coup suivant tue tout le pont.", 1]])}
    <p>Il y a un piège normal juste devant la barrière.</p>
    <h3>Partie 3</h3>
    ${baOrder(["Six <b>idoles</b> apparaissent. Attendez qu'elles commencent <b>toutes</b> Méga Vent ancien. À ce moment, et pas avant, le barde lance <b>Lied arrêté</b>, depuis le bord extérieur du pont.", "Deux pièges normaux juste derrière elles.", "Le géomancien du pont de <b>droite</b> utilise Flottement et active la borne : le pont de gauche se complète.", "Un bhut et deux épouvantômes, avec un <b>méga piège au milieu</b> et un piège normal sur un côté.", "Le géomancien du pont de <b>gauche</b> fait pareil pour le pont de droite."])}
    <p><b>Jamais de Magi Crapaud sur les idoles</b> : quand il se termine, elles lancent leur attaque et tout le raid meurt.</p>
    <h3>Partie 4 : Maman et Papa bombo</h3>
    <p>Le chemin se sépare en deux : un côté cache un piège normal, l'autre un <b>méga piège</b>. Attends que le chef dise où passer. Un autre méga piège se cache dans la salle du combat.</p>
    ${baAtk([["Annonce d'explosion proche (lien bleu)", "<b>Éloignez</b> les deux boss jusqu'à ce que le lien disparaisse."], ["Annonce d'explosion distante (lien vert)", "<b>Rapprochez</b>-les jusqu'à ce que le lien disparaisse."],
      ["Bombordement", "Deux bombos par boss avancent vers lui. Le tank éloigne le boss, le groupe reste et tue les bombos."], ["Bond belliqueux", "Gros coup à partager : regroupez-vous."],
      ["La fin", "Les deux doivent mourir à <b>moins de 12 secondes</b> d'écart, sinon tout le monde meurt.", 1]])}`,
  dragon: () => `<p>Une grande salle ronde, avec un bord qui tue. Tout tourne autour de <b>l'eau qui gèle</b>. Il faut <b>6 tanks</b> prêts, un par équipe. Son point faible : le feu.</p>
    ${baFigs(["fWater", "Ce que devient chaque flaque"], ["fIce", "Réplique de stalactite : 1, puis 2"])}
    <p>Une flaque d'eau est <b>sans danger</b> tant qu'elle n'est pas gelée. La glace la touche : elle gèle, puis explose, et peut geler les suivantes.</p>
    ${baAtk([["Réplique d'étoile", "Gros dégâts sur tout le monde, avec un saignement. Protections et soins."], ["Déluge effroyable", "Gros coup sur les <b>6 tanks</b>, avec des dégâts qui durent. Protections, même avec une invincibilité."],
      ["Motion draconique", "Il se tourne vers un joueur au hasard, puis souffle un cône <b>devant et derrière</b>. Tous au sud (ou au nord), tanks en face, puis sortez <b>sur le côté dès que l'incantation commence</b>.", 1]])}
    <h3>Réplique de stalactite</h3>
    <p>8 flaques sur deux lignes et 2 glaces : une près du milieu, <b>une près du bord</b>. Évite d'abord Motion draconique, en sortant du côté de la glace du bord. Mets-toi un peu à l'écart d'elle. Dès que son cercle a explosé, <b>sprinte à cet endroit</b> : les autres explosions passent à côté.</p>
    <h3>Tornades de glace</h3>
    <p>6 flaques au nord et au sud, une à piques au centre, et deux tornades qui tournent. Motion draconique vient encore en premier. Regarde ensuite <b>la première flaque</b> que les tornades vont toucher :</p>
    <ul><li><b>À piques (croix)</b> : attends à l'est ou à l'ouest, puis va là où la croix vient d'exploser.</li><li><b>Simple (cercle)</b> : attends dans un coin, sur une flaque à piques, puis longe le bord jusqu'à l'est ou l'ouest.</li></ul>
    <p>Les deux côtés marchent. Suis le tien, ou celui annoncé par le chef.</p>
    <h3>Les golems</h3>
    ${baOrder(["6 golems : <b>chaque équipe garde le sien à sa place</b>. Trop proches l'un de l'autre, ils ne prennent presque plus de dégâts.", "7 flaques : une à piques au centre et 6 geysers.", "Le dragon plonge en ligne et gèle le centre et <b>2 tours</b>. Attends à côté, puis entre : <b>4 joueurs par tour</b>.", "La croix du centre gèle ensuite les <b>4 autres tours</b>. Prends la plus proche.", "Ça recommence une fois, avec d'autres places. Selon le Conclave, seulement si les golems ne sont pas morts assez vite."])}
    <p>N'entre dans une tour <b>qu'après le gel</b>, sinon tu prends une erreur. Un golem encore vivant à la fin tape énormément plus fort : invincibilité du tank.</p>
    <h3>Les élémentaires</h3>
    <p>Six élémentaires marchent vers le dragon, un par équipe. Tuez-les <b>avant qu'ils l'atteignent</b> : un seul suffit pour que Morne héritage tue tout le monde. Le barde peut les figer avec Lied arrêté quand ils sont près.</p>
    <h3>Stalactite avec bulles</h3>
    ${baAtk([["Eau abjecte", "12 joueurs reçoivent une bulle qui les <b>ralentit</b>. Évite comme d'habitude, en sprintant. Puis <b>fais-toi toucher exprès par le dernier cercle de glace</b> : il te met en geôle et te sauve. Sans ça, tu étouffes.", 1], ["Sans bulle", "Évite tout, puis cassez <b>vite les geôles</b> pour libérer les autres."]])}
    <h3>Tornades avec tours</h3>
    ${baOrder(["Évitez Motion draconique.", "Éloignez-vous des flaques que les tornades vont toucher en premier.", "Après les premiers cercles, chaque équipe prend <b>sa tour</b>.", "Sortez à l'opposé des tornades, tous ensemble, pour la Motion suivante.", "Une deuxième vague suit <b>aussitôt</b>, avec les tours tournées d'un quart. Les équipes B et 2 doivent alors se décaler : souvent B à l'est et 2 à l'ouest."])}
    <details class="mkt-more"><summary>Ordre des attaques</summary>${baOrder(["Réplique d'étoile, Motion draconique", "Stalactite avec Motion, Déluge effroyable", "Tornades avec Motion, Déluge effroyable", "Golems et tours deux fois", "Élémentaires, Morne héritage", "Stalactite avec bulles, Réplique d'étoile", "Tornades avec tours, deux fois", "Réplique d'étoile, Déluge effroyable", "Morne héritage : tout le monde meurt"])}</details>`,
  lock: () => `<p>Un petit groupe de monstres, puis six salles autour de la serrure. Dans ce groupe, les actions qui tuent net ne marchent pas sur le <b>pétroglyphe</b>. Il y a <b>beaucoup de pièges</b> : reste derrière le voleur, même après avoir ouvert.</p>
    ${baFigs(["fRooms", "Qui est dans quelle salle"])}
    <h3>Les six salles</h3>
    ${baAtk([["Sud-ouest : Spectre gardien", "<b>Cri</b> : énorme cercle autour de lui, éloigne-toi. Touché, tu ne peux plus bouger, et <b>Rancune</b> te vise : il faut qu'un soigneur te tire de là.", 1],
      ["Ouest : Berserker gardien", "Il ne prend presque aucun dégât. Un tank le tient, et on le tue avec <b>Iainuki, Tir ou Châtiment</b>. Sa ligne passe <b>à travers les murs</b>.", 1],
      ["Nord-ouest : Golem gardien", "<b>Un seul tank</b> y va d'abord. Son poison devient un Glas mortel : un soigneur l'enlève avec Guérison. Les autres viennent après. <b>Oblitération</b> : à interrompre toujours.", 1],
      ["Nord-est : Chevalier gardien", "Le chronomancien enlève son invulnérabilité, et recommence quand elle revient. <b>Poing pulvérisant</b> : loin de lui, <b>puis tout près</b>. Il tire ensuite deux lignes, sans prévenir, à travers les murs."],
      ["Est : trois chauves-souris", "Elles esquivent presque tout. Transcendance d'un mage, ou Ciblage du rôdeur. Leur Méga Vent touche tout le monde autour."],
      ["Sud-est : Arme gardienne", "<b>N'approche pas</b> avant que le voleur ait utilisé <b>Désarmement</b> : jusque-là, chaque coup tue. Un tank l'attire avec son invincibilité pendant que le voleur s'approche. Ensuite, évite le cercle, puis la ligne.", 1]])}
    <h3>Régler la serrure</h3>
    <p>Chaque salle a un socle rouge. Sur la serrure, six cylindres ont chacun une ligne qui brille. Il faut <b>1, 2 ou 3 joueurs</b> sur chaque socle pour la descendre au ras du sol : le chef annonce les nombres. En tout, 12 joueurs.</p>
    <h3>Les gardiens des serrures</h3>
    <p>Quand un joueur active la serrure, des gardiens arrivent <b>par trois</b>, de plus en plus vite. Interrompez <b>chaque Cylindre de serrure</b>, sinon il faut tout refaire. Avec le Conclave, les équipes tournent : 1 et A, 2 et B, 3 et C, puis on recommence.</p>
    <ul><li><b>Version courte</b> : au bout d'une minute, pendant la 4e vague, un joueur touche le verrou. C'est ouvert.</li>
      <li><b>Version longue</b>, pour plus de récompenses : on ne touche à rien. À la 8e vague arrive le <b>Maître des serrures</b>. Lui, <b>ne l'interrompez pas</b>. Il change les nombres : on règle la serrure une 2e fois, puis on fait la version courte.</li></ul>
    <h3>L'Ermite de la Force</h3>
    <p>Seulement après la version longue. Une salle cachée a une carte : l'activer fait apparaître l'Ermite <b>dehors, sur l'île</b>. Donnez sa position avec /hurler pour que les joueurs dehors le tuent. Pendant ce temps, prenez les coffres cachés.</p>
    <p>Si tu es dehors : il fait un <b>anneau</b> (va près de lui), puis un <b>cercle</b> (éloigne-toi), puis un <b>cône devant lui</b> très rapide. Pour le cercle, sors donc par le côté ou par derrière. Glas sur toi ? Il faut Guérison en 7 secondes.</p>`,
  mag: () => `<p>Une salle ronde avec <b>3 grands carrés</b>. Chacun accueille deux équipes : A et 1, B et 2, C et 3. <b>Reste dans ton carré</b>, sauf quand une attaque te force à sortir : ailleurs, tu peux faire tuer les autres. Son point faible : la foudre.</p>
    <h3>Fendoir ou Pique ?</h3>
    ${baFigs(["fAxe", "Fendoir critique : au fond de ton carré"], ["fLance", "Pique critique : près de lui, entre les carrés"])}
    <p>Ces deux attaques reviennent tout le combat. Retiens : <b>Fendoir = dehors, Pique = dedans</b>.</p>
    ${baAtk([["Libération d'aura", "Très gros dégâts sur tout le monde. Protections et soins."], ["Descellage", "Une arme brille, et il frappe 2 joueurs par carré. <b>Hache jaune : les 2 plus proches</b>. <b>Lance bleue : les 2 plus éloignés</b>. Ces places sont pour les tanks."],
      ["Furie fourchue", "Énorme coup sur le plus <b>proche</b> et le plus <b>éloigné</b> de chaque carré. Un tank devant, un tank derrière, tous les autres entre eux.", 1]])}
    <h3>Dague d'assassin</h3>
    ${baFigs(["fDagA", "Dagues entre les carrés : à droite (1), puis (2)"], ["fDagB", "Dagues dans les carrés : à gauche (1), puis (2)"])}
    <p>Trois lignes de dagues partent du boss, reviennent, puis tournent un peu. Six allers-retours. Gauche et droite, c'est <b>en regardant le boss</b>.</p>
    ${baOrder(["Regarde les premières lignes. <b>Entre les carrés</b> : place 1, à droite. <b>En plein milieu des carrés</b> : place 1, à gauche. Ne bouge plus.", "Il annonce Fendoir ou Pique : évite-le, en entrant <b>du même côté</b> que ta place si c'est Pique. Laisse d'abord les dagues revenir sur lui.", "Retourne dans ton carré, à la place 2, et ne bouge plus.", "Après le dernier retour des dagues, évite l'autre attaque."])}
    <p class="muted small">C'est la méthode « BAP ». Les places doivent être précises : utilise les marqueurs de ton équipe, pas ce dessin.</p>
    <h3>Les décupleurs</h3>
    <p>Sept machines sortent du bord. Chaque carré détruit celle <b>de la couleur de l'arme</b> : jaune pour la hache, bleue pour la lance. Trop lent, et tout le monde meurt.</p>
    ${baAtk([["Canon de riposte", "En mourant, la machine tue les <b>2 joueurs les plus proches</b>. Deux tanks se collent dessus avec Promesse, Défense ou leur invincibilité, à lancer quand il lui reste 30 à 40 % de PV. <b>Les autres restent loin.</b>", 1],
      ["Unité de contrôle général", "Un <b>berserker seul</b> la détruit. Il se met entre elle et le bord, et utilise <b>Fureur</b> juste avant. Les autres : pas de grosse attaque de zone à côté."]])}
    <h3>Bâton de sage</h3>
    <p>Évite d'abord Fendoir ou Pique. Ensuite, trois bâtons tirent chacun une ligne à partager. Avec le Conclave, <b>tout le raid se regroupe au centre</b>, avec des protections. Puis pareil une 2e fois, avec les bâtons en face.</p>
    <h3>La règle des 4 zones</h3>
    ${baFigs(["fZones", "Les 3 carrés, plus tout le reste"], ["fRune", "1er coup : la grosse au bord, les autres dans leur carré"], ["fHoly", "Lance sacrée : qui sort, et quand"])}
    <p>Pour les deux attaques qui suivent, un cercle qui touche une zone, même un peu, <b>fait exploser toute la zone</b>. Ceux qui sont dedans prennent une erreur. Sois dans ton carré <b>avant la fin de l'incantation</b>, et vérifie si tu es marqué.</p>
    <h3>Hache runique</h3>
    ${baOrder(["<b>1 grosse marque</b>, au bout de 10 secondes. Le joueur court <b>tout au bord</b>, derrière la machine violette la plus proche, sans toucher un carré, puis revient. Les autres restent dans leur carré.", "<b>Une petite marque par carré</b>. Chaque marqué reste <b>au milieu du sien</b> jusqu'à l'explosion. Les autres vont près du boss, car Pique arrive. <b>Dès que sa marque a explosé, le marqué court les rejoindre</b>, sinon Pique le touche.", "<b>Rune découpante</b> : gros dégâts sur des joueurs au hasard, 4 fois. Soigneurs, tout le monde à fond.", "<b>1 grosse et 2 petites</b> ensemble. La grosse au bord, les petites au milieu de leur carré. Tous les autres vont dans <b>le carré sans petite marque</b>."])}
    <p>Le carré d'où viennent les grosses marques est toujours le même : c'est celui du <b>nord-ouest</b>. Son nom change selon les groupes.</p>
    <h3>Lance sacrée</h3>
    <p>Dans chaque carré, 3 joueurs auront un <b>partage</b>, l'un après l'autre. Douze lances explosent aussi, dans l'ordre des aiguilles d'une montre depuis le nord.</p>
    ${baOrder(["Évite Pique, puis retourne <b>au milieu</b> de ton carré.", "Les carrés explosent dans cet ordre : <b>nord-est, sud, nord-ouest</b>. Le tien est le suivant ? Regarde le sol : après l'explosion de l'extérieur, <b>sors par l'arrière</b>, tous ensemble.", "Prenez votre partage dehors, <b>loin des carrés</b>, puis rentrez dès que ses 3 lances ont explosé.", "À la fin, Fendoir : au fond du carré."])}
    ${baAtk([["Partage marqué sur toi", "Dans le carré, reste <b>bien au milieu</b>. Dehors, reste bien derrière. Ton cercle ne doit toucher qu'une zone.", 1], ["Pas marqué", "Sois <b>toujours dans un partage</b>, sinon tu prends une erreur."]])}
    <details class="mkt-more"><summary>Ordre des attaques</summary>${baOrder(["Libération d'aura, Descellage (arme au hasard)", "Dague d'assassin, Furie fourchue", "Décupleurs", "Bâton de sage deux fois, Libération d'aura", "Descellage : <b>toujours la hache</b>", "Hache runique, Furie fourchue, décupleurs jaunes", "Dague d'assassin", "Descellage : <b>toujours la lance</b>", "Lance sacrée, Libération d'aura, Furie fourchue, décupleurs bleus", "Dague d'assassin, puis Libération d'aura qui tue tout le monde"])}</details>
    <h3>S'entraîner</h3>
    <p>Un joueur a fait un <a href="https://mathranger101.itch.io/magitaur-sim" target="_blank" rel="noopener">simulateur de ce combat ↗</a>, conseillé par le Conclave.</p>
    <h3>Et après ?</h3>
    <p>Va chercher ta monture <b>Muraille démonique</b> dans les hauts faits : Combat, puis missions d'exploration. Le haut fait s'appelle <b>Tour de force I</b>. Même mort à la fin, il compte.</p>`,
};
