/* ---------- Guide de raid écrit pour l'appli : Tour fourchue de la Magie extrême (FTM) ----------
   Textes et schémas à nous, avec les outils de dessin de ba.js, drs.js et ft.js. Faits recoupés : données du jeu (noms français,
   formes des attaques), guide du Conclave, Console Games Wiki (entrée, jobs, boss du mode normal), Kaia Tools (Nécrophobie). */
const FM_TABS = [["prep", "🎒 Avant d'y aller"], ["jobs", "🎭 Jobs de soutien"], ["aevis", "🐍 Eibis bicéphale"], ["halls", "🌉 Ponts"], ["dancer", "⚔️ Danseur aux épées"], ["storm", "⚡ Ponts et foudroyeurs"], ["necro", "💀 Nécrophobie"], ["clock", "🕰️ Horloge"], ["index", "📚 Index"]];

const fmBlue = "#3d7fc4", fmGreen = "#3f9a5a", fmPink = "#c45a9a";
// Salle de l'Eibis : carré de 4 colonnes, les deux têtes au nord
const fmHeads = bC(105, 30, 19, fmBlue, "#fff") + bT(105, 35, "Bleue", "#fff", 11) + bC(195, 30, 19, fmGreen, "#fff") + bT(195, 35, "Verte", "#fff", 11);
const fmCols = (bad = []) => [0, 1, 2, 3].map((i) => ftRect(30 + i * 60, 55, 60, 230, bad.includes(i) ? "url(#h)" : BA_FLOOR, "#5b6a92")).join("");
// Nécrophobie : salle carrée, positions en fraction de la demi-salle ; el = élément, hs = têtes, boss = le boss copie
const FM_HEAD = { N: [0, -.77], NE: [.667, -.385], SE: [.667, .385], S: [0, .77], SW: [-.667, .385], NW: [-.667, -.385] };
const fmNec = (el, hs, boss, ok, marks) => {
  const px = (v) => 150 + v * 130, col = { ice: "#38a3d8", thu: "#9b7ed9", fire: "#e0703a" }[el], at = [...hs.map((h) => FM_HEAD[h]), ...(boss ? [[0, 0]] : [])];
  const zone = at.map(([x, y]) => el === "fire" ? bC(px(x), px(y), 100) : el === "ice" ? ftRect(px(x) - 43, 20, 86, 260, "url(#h)") + ftRect(20, px(y) - 43, 260, 86, "url(#h)") : [45, 135, 225, 315].map((d) => drWedge(d - 22.5, d + 22.5, 380, "url(#h)", px(x), px(y))).join("")).join("");
  return baSvg(`<clipPath id="n"><rect x="20" y="20" width="260" height="260"/></clipPath>` + ftRect(20, 20, 260, 260, BA_FLOOR, "#5b6a92") + `<g clip-path="url(#n)">${zone}</g>` + Object.entries(FM_HEAD).map(([k, [x, y]]) => bC(px(x), px(y), 11, hs.includes(k) ? col : "#59647f", "#fff")).join("")
    + (marks ? [["1", -.373, -.55], ["2", .373, -.55], ["3", .373, .55], ["4", -.373, .55], ["B", .6, 0], ["D", -.6, 0]].map(([t, x, y]) => t === ok[2] ? "" : bT(px(x), px(y) + 5, t, "#e7c98a", 14)).join("") : "") + bBoss(150, 150) + bOk(px(ok[0]), px(ok[1]), ok[2] || "OK"));
};
// Index : un hexagone troué et des plateformes carrées (angle 0 = sud, sens horaire)
const fmSect = (d, f) => { const p = (a, r) => ftP(180 + d + a, r).map((v) => v.toFixed(1)).join(" "); return `<path d="M${p(-30, 26)}L${p(-30, 71.6)}L${p(30, 71.6)}L${p(30, 26)}Z" fill="${f}" stroke="#5b6a92" stroke-width="2"/>`; };
const fmPlat = (d, f) => `<rect x="114.2" y="212" width="71.6" height="66" fill="${f}" stroke="#5b6a92" stroke-width="2" transform="rotate(${d} 150 150)"/>`;
const fmIndex = (sect, plat, more) => baSvg([0, 60, 120, 180, 240, 300].map((d) => fmSect(d, sect(d))).join("") + [0, 120, 240].map((d) => fmPlat(d, plat)).join("") + more);
Object.assign(BA_FIG, {
  mTerror: () => baSvg(fmCols([0, 1, 3]) + fmHeads + `<circle cx="105" cy="30" r="24" fill="none" stroke="#fff" stroke-width="4"/>` + bOk(180, 180) + bT(90, 180, "2 colonnes") + bT(240, 180, "1") + bT(48, 26, "elle", "#fff", 12) + bT(48, 41, "brille", "#fff", 12)),
  mPush: () => baSvg(fmCols([2]) + fmHeads + bC(180, 180, 16, "#2f8f5b", "#b6f5d0") + bT(180, 185, "Toi", "#fff", 11) + drArrow(162, 180, 108, 180, "#7fc4ff") + bOk(92, 180) + bT(150, 235, "poussé d'une colonne", "#fff", 13)),
  mOrbs: () => baSvg(ftRect(20, 55, 260, 230, BA_FLOOR, "#5b6a92") + fmHeads + [130, 170].map((x) => bC(x, 80, 14, "#cfe9ff", "#fff")).join("") + bT(150, 112, "boules de glace au nord", "#fff", 12) + [["4", 75, 240], ["1", 75, 145], ["2", 225, 145]].map(([n, x, y]) => bC(x, y, 15, "#59647f", "#fff") + bT(x, y + 5, n, "#fff", 14)).join("") + bOk(225, 240, "3") + bT(225, 272, "départ", "#fff", 13) + drArrow(225, 220, 225, 166, "#b6f5d0") + drArrow(205, 240, 96, 240, "#e7c98a") + bT(150, 200, "3, puis 2 ou 4", "#fff", 13)),
  mSwOut: () => baSvg(bC(150, 150, 135, "url(#h)", "#5b6a92") + bC(150, 150, 60, BA_FLOOR, "#7fc4ff") + [0, 60, 120, 180, 240, 300].map((d) => { const [a, b] = ftP(d, 68), [x, y] = ftP(d, 108); return drArrow(a, b, x, y, "#e8ecf5"); }).join("") + bOk(150, 150)),
  mSwIn: () => baSvg(baArena + bC(150, 150, 85, "url(#h)", "#7fc4ff") + [0, 60, 120, 180, 240, 300].map((d) => { const [a, b] = ftP(d, 78), [x, y] = ftP(d, 38); return drArrow(a, b, x, y, "#e8ecf5"); }).join("") + bOk(150, 260) + bOk(150, 40)),
  mMyst: () => baSvg(`<clipPath id="m"><circle cx="150" cy="150" r="134"/></clipPath>` + baArena + `<g clip-path="url(#m)">` + ftRect(150, 0, 150, 300, "url(#h)") + [0, 2].map((i) => ftRect(45 + i * 32, 150, 32, 150, "url(#h)")).join("") + ftRect(77, 0, 32, 150, "url(#h)") + `</g>` + [0, 1, 2].map((i) => drArrow(61 + i * 32, i % 2 ? 162 : 138, 61 + i * 32, i % 2 ? 128 : 172, "#fff")).join("") + bBoss(150, 40) + drArrow(172, 48, 212, 70, "#7fc4ff") + bC(224, 78, 11, "#7fc4ff", "#fff") + bOk(93, 200) + bT(215, 165, "côté de l'épée", "#fff", 12) + bT(215, 180, "liée", "#fff", 12)),
  mDance: () => baSvg(baArena + [[0, "1"], [90, "2"], [45, "3"], [135, "4"]].map(([d, n]) => ftLine(d, -134, 134, "#2b5f94", 26)).join("") + [[0, "1"], [90, "2"], [45, "3"]].map(([d, n]) => { const [x, y] = ftP(d, 108); return bC(x, y, 13, "#1a2135", "#7fc4ff") + bT(x, y + 5, n, "#fff", 13); }).join("") + bOk(...ftP(315, 116), "4") + drArrow(ftP(322, 98)[0], ftP(322, 98)[1], ftP(350, 88)[0], ftP(350, 88)[1], "#b6f5d0") + bT(150, 205, "pars de la 4e,", "#fff", 13) + bT(150, 222, "va sur la 1re", "#fff", 13)),
  mN1i: () => fmNec("ice", ["S", "NE"], 1, [-.667, .385]), mN1t: () => fmNec("thu", ["N", "SW"], 1, [0, .5]), mN1f: () => fmNec("fire", ["SE", "NW"], 1, [0, .88]),
  mN2i: () => fmNec("ice", ["S", "NE"], 0, [-.6, 0, "D"], 1), mN2t: () => fmNec("thu", ["N", "SW"], 0, [.373, .55, "3"], 1), mN2f: () => fmNec("fire", ["SE", "NW"], 0, [-.373, .55, "4"], 1),
  mFert: () => baSvg(ftRect(20, 20, 130, 260, "#24517f") + ftRect(150, 20, 130, 260, "#7f3563") + bC(150, 42, 18, "#8f9bb8") + bT(150, 47, "tête", "#1a1408", 11) + bT(85, 85, "bleu", "#fff", 18) + bT(215, 85, "rose", "#fff", 18) + bC(85, 175, 17, fmPink, "#fff") + bT(85, 180, "Toi", "#fff", 11) + bT(85, 215, "tu es rose :", "#fff", 13) + bT(85, 232, "va dans le bleu", "#fff", 13) + bC(215, 175, 17, fmBlue, "#fff") + bT(215, 180, "Toi", "#fff", 11) + bT(215, 215, "tu es bleu :", "#fff", 13) + bT(215, 232, "va dans le rose", "#fff", 13)),
  mBell: () => fmIndex((d) => d % 120 ? "url(#h)" : BA_FLOOR, BA_FLOOR, bBoss(150, 150) + bOk(150, 245)),
  mSabre: () => fmIndex((d) => d % 120 ? BA_FLOOR : "url(#h)", "url(#h)", bBoss(150, 150) + [240, 0, 120].map((d) => bOk(...ftP(d, 52), "")).join("")),
  mBow: () => fmIndex(() => BA_FLOOR, BA_FLOOR, [180, 300, 60].map((d) => bC(...ftP(d, 95), 38)).join("") + bBoss(150, 150) + [180, 300, 60].map((d) => bOk(...ftP(d, 40), "")).join("")),
  mHarp: () => fmIndex(() => BA_FLOOR, BA_FLOOR, bC(150, 150, 92) + bBoss(150, 150) + [180, 300, 60].map((d) => bOk(...ftP(d, 112))).join("")),
  mSix: () => { const c = { 0: ["#8a4a1f", "Feu"], 180: ["#8a4a1f", "Feu"], 60: ["#24517f", "Glace"], 240: ["#24517f", "Glace"], 120: ["#77681f", "Foudre"], 300: ["#77681f", "Foudre"] };
    return baSvg(Object.keys(c).map((d) => fmSect(+d, c[d][0]) + fmPlat(d, c[d][0])).join("") + bBoss(150, 150) + Object.keys(c).map((d) => { const [x, y] = ftP(180 + +d, 97); return bT(x, y + 5, c[d][1], "#fff", 13); }).join("")); },
  mTurn: () => fmIndex(() => BA_FLOOR, BA_FLOOR, bBoss(150, 150) + [180, 240, 300, 0, 60, 120].map((d, i) => { const [x, y] = ftP(d, 52); return bC(x, y, 13, fmBlue, "#fff") + (i < 4 ? bT(x, y + 5, i ? i : "A", "#fff", 13) : ""); }).join("") + bT(150, 245, "départ : A", "#fff", 13) + drArrow(116, 222, 88, 205, "#b6f5d0")),
});

const FM_PAGES = {
  prep: () => `<h3>C'est quoi ?</h3>
    <p>La version <b>extrême</b> de la Tour de la Magie, sur l'île de Lunule septentrionale : 4 boss, de <b>12 à 48 joueurs</b>. Les attaques qui touchent tout le monde font <b>énormément</b> de dégâts : les protections doivent être prévues à l'avance.</p>
    <p><b>Fais d'abord la version normale.</b> Elle montre les mêmes boss, en plus simple. Ce guide parle seulement de l'extrême.</p>
    <p class="muted small">Cet extrême est récent. Pour l'Eibis, le Danseur, les foudroyeurs, l'horloge et Index, le déroulé vient surtout du guide du Conclave. Nous l'avons comparé au mode normal et aux données du jeu, mais il y a moins de sources que pour nos autres guides.</p>
    <h3>Ce qu'il faut</h3>
    <ul><li>Un job de combat au niveau 100, que tu connais bien, et le <b>niveau de savoir 40</b>.</li><li>Avoir fini la quête « Le maître à l'index ».</li>
      <li>Un job de soutien au niveau maximum. Le Conclave demande d'en avoir maîtrisé au moins <b>15</b>.</li><li>L'équipement de Lunule est conseillé, et de la nourriture de raid.</li><li><b>Aucun sceau</b> à offrir, contrairement à la Tour de la Force.</li></ul>
    <h3>Entrer dans la tour</h3>
    ${baOrder(["Formez une alliance d'au moins <b>12 joueurs dans 3 équipes</b>. Tout le monde va à la <b>Ville fantôme</b>.", "Le chef parle à <b>Jeffroy</b> et ouvre une île extrême, fermée aux autres joueurs.", "Après 5 minutes, la météo <b>Mirages</b> arrive. Allez au <b>Pavillon solitaire</b>, au sud-ouest de la carte.", "Restez sur le socle : l'entrée se fait environ 5 minutes plus tard.", "Dans la première salle, choisis ton job et ton job de soutien. <b>Une fois sorti, tu ne peux plus en changer.</b>"])}
    <p>Vous avez <b>35 minutes</b> en entrant, et 20 de plus après chaque boss.</p>
    <h3>Être relevé</h3>
    <p>Seulement par <b>Réanimation</b> (alchimiste fantôme), <b>Magi Vie</b> (mage blanc fantôme) ou la <b>transcendance 3 d'un soigneur</b>. Tu peux être relevé <b>3 fois dans tout le raid</b>.</p>
    <p>Tout le monde est mort ? <b>N'accepte pas le retour au camp</b> : un joueur gardé en réserve peut parfois relever le groupe.</p>
    <h3>Trop d'effets positifs</h3>
    <p>Le nombre d'effets sur ton personnage est limité. Enlève d'un clic ceux qui ne servent à rien, sinon une protection importante peut ne pas s'appliquer.</p>
    <h3>Le compteur d'erreurs</h3>
    <p>Chaque attaque évitable donne une <b>Marque de ruine III</b>, jusqu'à la fin du combat. <b>À la 3e, tu meurs.</b></p>
    <h3>Les pièges</h3>
    <p>Comme dans la Tour de la Force : invisibles, entre les boss. Une <b>grosse ligne rouge</b> au sol marque le début d'une zone de pièges. Le voleur marche devant, le rôdeur les fait exploser de loin. Une invincibilité ne protège pas.</p>
    ${baAtk([["Piège normal", "Tue ceux qui sont dessus ou tout près.", 1], ["Méga piège", "Énorme explosion, qui peut tuer tout le raid. Va très loin avant qu'on le déclenche.", 1]])}
    <h3>L'ordre du raid</h3>
    ${baOrder(["<b>Eibis bicéphale</b>", "Ponts piégés, le raid coupé en deux", "<b>Danseur aux épées</b>", "D'autres ponts, puis les foudroyeurs", "<b>Nécrophobie</b>", "La salle de l'horloge et des couloirs piégés", "<b>Index</b>"])}
    <p>Avec le Conclave, les équipes s'appellent <b>A, B, C</b> et <b>1, 2, 3</b>. Ailleurs, c'est parfois A à F.</p>`,
  jobs: () => `<h3>Obligatoires</h3>
    ${FT_JOBS([["Chronomancien (ou nécromancien)", "2", "Un par côté. Enlever la protection des <b>valmuhs</b> sur les ponts (Magi Dissipation pour le premier). Son Magi Bâillonnement réduit aussi les dégâts magiques des boss."], ["Rôdeur", "2", "Un par côté. Magi Faucon contre les pièges, Magi Licorne pour protéger l'équipe."],
      ["Barde", "1, ou 1 par équipe", "Lied arrêté, pour figer les gluants des foudroyeurs. Hymne militaire pour protéger."], ["Danseur", "2 ou plus", "<b>Envoûtement</b> : le boss tape 40 % moins fort pendant 4 secondes, puis 10 % moins fort pendant 100 secondes. À lancer juste avant les plus gros coups."]])}
    <h3>Très utiles</h3>
    ${FT_JOBS([["Mage blanc", "3 ou plus", "Magi Vie pour relever, et Magi Leurre contre un gros coup magique."], ["Voleur", "2", "Un par côté. Montrer les pièges et les coffres, ouvrir les portes. Désarmement réduit les dégâts physiques, comme ceux du Danseur aux épées."],
      ["Invocateur ou mage bleu", "1 par équipe", "Muraille ou Magi Garde puissante, pour protéger l'équipe."], ["Samouraï", "Autant que possible", "Beaucoup de dégâts, et simple à jouer."], ["Chevalier mage", "1", "Magi Lame Brasier : le boss prend plus de dégâts."], ["Mage noir", "2", "Magi Crapaud sur les monstres, <b>sauf les gluants</b> des foudroyeurs."]])}
    <p>Danseurs : Envoûtement met un petit temps à s'appliquer. Entraîne-toi au bon moment, et répartissez-vous les gros coups.</p>
    <p class="muted small">Le Conclave refuse les moines, les nécromanciens et les freelances fantômes. Il publie aussi des tableaux de protections par rôle : ils sont dans son guide.</p>`,
  aevis: () => `<p>Un serpent à deux têtes : la <b>bleue</b> à gauche, la <b>verte</b> à droite. La salle a <b>4 colonnes</b>, et tu peux tomber dans le vide.</p>
    <p>Avec le Conclave, <b>seuls les chefs d'équipe entrent d'abord</b>, pour poser les marqueurs. Attends la confirmation du chef.</p>
    <p class="muted small">Points faibles : le feu pour la bleue, le vent pour la verte.</p>
    ${baAtk([["Combat décisif", "Tu es lié à la tête <b>la plus proche</b>, la seule que tu peux taper. Avec le Conclave : 1, 2, 3 à gauche et A, B, C à droite."], ["Archéorage", "Très gros coup en cercle sur les <b>2 tanks</b>, un par tête. Défense ou protections obligatoires, loin du groupe."], ["Orage électrique glacial", "Très gros dégâts sur tout le monde. Protections."]])}
    <h3>Les deux têtes attaquent ensemble</h3>
    ${baAtk([["Haleine empoisonnée + Fugue foudroyante", "Grand cercle au centre de la salle, et anneau. <b>Colle-toi à la tête verte</b>, hors du cercle."], ["Souffle tempétueux + Fugue frigide", "Tu es repoussé depuis le centre, et un grand cercle tombe. Fais-toi pousser <b>loin de la tête bleue</b>, sans tomber.", 1],
      ["Boucle givrée", "Petit cercle, puis <b>anneau</b> : évite, puis entre là où le cercle a explosé."], ["Croix givrée", "Petit cercle, puis <b>croix</b> : évite, puis va en diagonale."]])}
    <p class="muted small">Pour les deux premières lignes, la place par rapport au boss est déduite de la taille des attaques. À confirmer avec ton groupe.</p>
    <p>Boucle et Croix arrivent <b>4 fois de suite</b>, 2 par tête. Le nom te dit l'ordre : « Double boucle » fait deux anneaux, « Boucle et croix » fait un anneau puis une croix.</p>
    <h3>Déploiement arcanique</h3>
    ${baFigs(["mTerror", "Terreur bicéphale : une seule colonne sûre"])}
    <p>Des cercles bleus et verts apparaissent. <b>Seuls ceux de la couleur active</b> tirent une ligne.</p>
    ${baAtk([["Avec Terreur bicéphale", "Une tête brille : ses cercles tirent. En plus, chaque tête touche les colonnes devant elle : <b>2 colonnes pour celle qui brille</b>, 1 pour l'autre."],
      ["Avec Fugue frigide", "La bleue : grand cercle, et les cercles <b>bleus</b> tirent. Va loin d'elle."], ["Avec Fugue foudroyante", "La verte : anneau, et les cercles <b>verts</b> tirent. Va près d'elle."]])}
    <p>Les deux Fugues se suivent toujours : prépare-toi à faire l'inverse juste après.</p>
    <h3>Double souffle : les boules</h3>
    ${baFigs(["mOrbs", "Exemple : glace au nord, première attaque au nord"])}
    <p>Il y a deux boules de chaque côté de la salle, de glace ou de foudre. Les têtes montrent d'abord l'ordre, puis les boules tirent des cônes : la bleue active la glace, la verte la foudre.</p>
    ${baOrder(["Regarde les boules du <b>nord</b>. Glace : pars à l'<b>est</b>. Foudre : pars à l'<b>ouest</b>.", "La première attaque montrée est au nord ? Pars au <b>sud</b>. Au sud ? Pars au <b>nord</b>. Tu as ton coin.", "Regarde la deuxième. Elle <b>vient vers ton coin</b> : ton premier déplacement sera vers l'avant ou l'arrière. Elle <b>reste loin</b> : il sera vers l'autre côté, est ou ouest.", "Continue ensuite de coin en coin, <b>toujours dans le même sens</b>, sans t'arrêter."])}
    <p>Avec les marqueurs du Conclave, en partant du 3 (sud-est) : 3, 2, 1, 4 si elle vient vers toi, ou 3, 4, 1, 2 si elle reste loin.</p>
    <h3>Malédiction résonnante</h3>
    ${baFigs(["mPush", "La flèche te pousse d'une colonne"])}
    <p>Tout le monde reçoit une flèche bleue ou verte, et sera poussé <b>2 fois, d'une colonne</b>. La flèche garde sa direction : te tourner ne change rien. En même temps arrivent les 4 Boucles et Croix.</p>
    ${baAtk([["Ta flèche a la couleur de la tête qui commence", "Tu es poussé sur les attaques <b>1 et 3</b>."], ["Ta flèche a l'autre couleur", "Tu es poussé sur les attaques <b>2 et 4</b>."]])}
    <p>Place-toi pour que la poussée t'amène au bon endroit. L'anti-repoussement peut annuler une des deux.</p>`,
  halls: () => `<p>Le raid se coupe en deux. Avec le Conclave : 1, 2, 3 à gauche et A, B, C à droite. Les deux chemins sont pareils.</p>
    ${baAtk([["Les monstres", "Ils tapent <b>très fort</b> sur le tank : protections. Attends qu'il les ait pris avant d'attaquer."], ["Lignes bleues électriques", "Elles s'allument et s'éteignent. Passe seulement quand c'est éteint.", 1], ["Valmuh", "Le chronomancien enlève sa protection. <b>En mourant, il explose</b> et blesse tout le monde : protections, et tuez-les <b>un par un</b>."], ["Les pièges", "N'avance <b>jamais</b> avant l'annonce du chef.", 1]])}
    <h3>Le chemin</h3>
    ${baOrder(["Passez les premières lignes, puis tuez un valmuh.", "Le tank prend les monstres suivants, mais <b>attendez avant de les tuer</b> : un méga piège est tout près. Quand il est montré ou détruit, avancez en l'évitant.", "Tuez ces monstres <b>sur le socle</b> au sol. Le socle s'allume : il sert à ouvrir un secret plus tard.", "Après le deuxième escalier, tuez les monstres et attendez que le méga piège soit montré ou détruit.", "Passez les deux autres séries de lignes.", "Trois valmuhs : le Conclave les tue de gauche à droite.", "<b>Stop.</b> Un piège peut se cacher avant le téléporteur. Devant la salle du boss, il y a toujours un méga piège et un piège normal."])}
    <p>Un coffre est caché sur une des petites plateformes de chaque côté. Seul le voleur peut le montrer.</p>`,
  dancer: () => `<p>Une salle ronde, avec un bord qui tue. Il ne fait <b>pas de gros coup sur le tank</b>, mais ses attaques de groupe sont fortes. Son point faible : la foudre.</p>
    ${baAtk([["Tempête de l'épée", "Très gros dégâts sur tout le monde. Protections."], ["Danse de l'épée", "Quatre coups de suite sur tout le monde : soins sans arrêt. Chaque coup laisse une ligne bleue."]])}
    <h3>La règle des petites épées</h3>
    <p>Souvent, une rangée d'épées apparaît au milieu. Chacune fonce <b>droit devant elle</b>. Mets-toi toujours <b>derrière une épée</b>, du côté du manche.</p>
    <h3>Mysticisme martial</h3>
    ${baFigs(["mMyst", "Évite la moitié de l'épée liée, puis mets-toi derrière une petite épée"])}
    ${baOrder(["<b>Lancer d'épées</b> pose 4 épées : 2 au bord, qui tirent des lignes, et 2 à l'intérieur, qui tournent d'un quart de cercle à chaque fois. Retiens où elles vont.", "Le boss va sur un bord : A la première fois du combat, 4 ou B la deuxième. <b>Pendant qu'il bouge, les 4 épées attaquent</b> : évite-les. Puis il se lie à une épée de l'intérieur.", "Il frappe <b>toute la moitié de salle du côté de cette épée</b>. Elle disparaît ensuite.", "Il recommence deux fois. Les fois suivantes, l'épée est devant ou derrière lui : il frappe de ce côté-là."])}
    <p>La rangée de petites épées arrive avec le <b>1er et le 3e</b> coup.</p>
    <h3>Danse de l'épée : les 4 lignes</h3>
    ${baFigs(["mDance", "La 1re et la 4e sont voisines : bouge tout de suite"])}
    <p>Les lignes explosent dans l'ordre où elles sont apparues. <b>Pars toujours sur la 4e</b>, au bord.</p>
    ${baAtk([["La 1re est juste à côté de la 4e", "Va sur la 1re dès qu'elle a explosé."], ["La 1re est plus loin", "Attends <b>2 explosions</b>, puis va sur la 2e."]])}
    <h3>Cyclo-épées dégainées</h3>
    ${baFigs(["mSwOut", "Épées vers l'extérieur : dedans"], ["mSwIn", "Épées vers l'intérieur : dehors"])}
    <p>Après la première attaque, les épées <b>se retournent</b> et font l'inverse.</p>
    ${baAtk([["1re fois : un cercle", "Fais dedans puis dehors, ou l'inverse. Une rangée de petites épées arrive avec la 2e attaque."], ["2e fois : trois cercles ensemble", "Regarde-les tous avant de bouger. Une place sûre est souvent au centre, l'autre au bord."],
      ["3e fois : trois cercles l'un après l'autre", "Ils partent dans l'ordre d'apparition. Quand un cercle fait sa 2e attaque, <b>le suivant fait sa 1re en même temps</b>."]])}
    <h3>Élan bondissant</h3>
    ${baOrder(["Le boss pose 5 épées, puis saute de l'une à l'autre : <b>retiens l'ordre</b>.", "Chaque épée te repousse dans cet ordre. Fais-toi pousser de l'une vers la suivante, jamais vers le bord.", "Deux épées ont des <b>orbes violets</b> : elles explosent en grand cercle avant de pousser. Reste à côté, puis reviens te placer.", "Après la 5e, une rangée de petites épées arrive. Garde ton anti-repoussement pour cette dernière poussée."])}`,
  storm: () => `<h3>Les ponts</h3>
    ${baOrder(["Tuez encore les monstres <b>sur le socle</b>.", "Deux <b>méga pièges</b> : attendez qu'ils soient montrés ou détruits, puis passez loin d'eux.", "Un <b>gardien des serrures</b> est entouré de pièges. Seul le voleur avance, avec un distant qui <b>interrompt</b> Réinstallation de piège.", "Quand tous les pièges sont partis, laissez-le lancer <b>une fois</b> Réinstallation de piège : c'est ce qui ouvre le passage vers la zone cachée. Puis tuez-le.", "Des pièges sont revenus, aussi plus loin à l'ouest, avant les coffres : attendez encore le voleur."])}
    <p><b>La zone cachée</b> est facultative. Le passage se trouve derrière un des trois emplacements de coffre, à l'ouest. N'avance pas trop vite : tout le monde doit pouvoir le prendre. Dedans, tuez les monstres sur le socle, puis revenez par le téléporteur du nord.</p>
    <p>Il y a <b>4 socles</b> en tout, en comptant les deux côtés des premiers ponts. Les activer tous fait apparaître l'Ermite de la Magie (page Horloge).</p>
    <h3>Les foudroyeurs</h3>
    <p>Trois téléporteurs mènent à trois plateformes. Avec le Conclave : <b>1 et A au milieu, 2 et B à gauche, 3 et C à droite</b>. Chaque plateforme a un foudroyeur et 4 gluants.</p>
    ${baAtk([["Les foudroyeurs doivent mourir ensemble", "Si l'un meurt trop tôt, les autres tuent tout le monde. Arrêtez de taper si vous êtes en avance.", 1], ["Le foudroyeur", "Interrompez ses incantations."],
      ["Premier chant (au milieu)", "À arrêter <b>à chaque fois</b> : c'est le travail des bardes de 1 et A, avec <b>Lied arrêté</b>."], ["Monstres invisibles (à gauche et à droite)", "Ils font d'énormes cercles. On les voit <b>seulement sur l'écran du milieu</b> : écoute le chef, il dit où aller."]])}
    <p><b>Pas de Magi Crapaud sur les gluants.</b></p>`,
  necro: () => `<p>Une salle carrée, avec un bord qui tue. Il faut surtout de la mémoire. Son point faible : la glace.</p>
    ${baAtk([["Pluie flamboyante", "Plusieurs coups très forts sur tout le monde. Protections."], ["Broyeur de cadavre", "Gros coup sur le tank."]])}
    <h3>Les trois éléments</h3>
    ${baAtk([["Glace", "Une <b>croix</b> large."], ["Foudre", "4 cônes vers les <b>diagonales</b>. Les côtés sont sûrs."], ["Feu", "Un <b>grand cercle</b>."]])}
    <h3>Injection magique, 1re fois</h3>
    ${baFigs(["mN1i", "Glace : sur la tête grise de ton coin"], ["mN1t", "Foudre : entre le boss et la tête du sud"], ["mN1f", "Feu : derrière la tête du sud"])}
    <p>Six têtes prennent un élément, deux par élément, et se placent autour de lui dans l'ordre <b>glace, foudre, feu</b>. Ensuite, il choisit un élément au hasard : les deux têtes concernées <b>et lui-même</b> font l'attaque. Puis les deux autres éléments.</p>
    <p><b>L'astuce : trouve ton coin.</b> Une des têtes de glace est sur une diagonale. Ton coin est <b>à l'opposé</b>. Vas-y tout de suite et reste autour.</p>
    ${baAtk([["Glace", "Sur la <b>tête de ton coin</b>."], ["Foudre", "Une tête de foudre est au nord ou au sud ? Va du côté opposé, <b>entre le boss et la tête d'en face</b>. Pas contre le bord : un cône d'une autre tête y passe. Aucune ? Va à l'est ou à l'ouest, du côté de ton coin."], ["Feu", "<b>Derrière</b> la tête du nord ou du sud, la plus proche de ton coin, contre le bord."]])}
    <p>Sprinte juste avant la première attaque : ça va très vite. Sur les dessins, la glace est au sud et au nord-est, donc ton coin est le sud-ouest.</p>
    <h3>Flux sombre, puis Vague de vide</h3>
    ${baAtk([["Flux sombre", "Il tire une ligne vers un joueur au hasard, puis elle <b>s'étend sur les côtés</b> par vagues. Mets-toi juste à côté, puis entre là où la première a explosé. Une rangée de têtes tire aussi : reste <b>derrière une tête</b>."],
      ["Vague de vide", "Il se tourne vers un joueur au hasard et frappe <b>toute la moitié</b> de salle devant lui. Passe derrière lui, toujours derrière une tête."]])}
    <h3>Injection magique, 2e fois</h3>
    ${baFigs(["mN2i", "Glace : marqueur D"], ["mN2t", "Foudre : marqueur 3"], ["mN2f", "Feu : marqueur 4"])}
    <p>Même début, mais il <b>annonce l'ordre avant</b>, et il ne copie plus l'élément : il fait un Flux sombre à chaque fois. À la fin, Vague de vide.</p>
    <p>Marqueurs : 1 au nord-ouest, 2 au nord-est, 3 au sud-est, 4 au sud-ouest, B à l'est, D à l'ouest.</p>
    ${baOrder(["<b>Glace</b> : trouve la tête de glace en diagonale. Va sur B ou D, <b>du côté opposé</b>.", "<b>Foudre</b> : trouve la tête de foudre qui est <b>à côté de l'autre tête de glace</b>, celle du nord ou du sud. Va sur le chiffre en face, à gauche ou à droite : 1 et 2 vont ensemble, 3 et 4 aussi.", "<b>Feu</b> : va sur l'autre chiffre de la paire. Foudre sur 3 ? Feu sur 4.", "Joue les trois places <b>dans l'ordre annoncé</b>. Si la ligne du Flux sombre passe sur toi, décale-toi un tout petit peu."])}
    <p class="muted small">Nous avons vérifié par calcul que les places de ces deux méthodes sont sûres pour les 8 dispositions possibles, avec les positions et les tailles données par Kaia Tools.</p>
    <h3>Terre fertile</h3>
    ${baFigs(["mFert", "Va dans la couleur que tu n'as pas"])}
    ${baOrder(["Gros dégâts sur tout le monde.", "8 têtes se placent une par une, sur 4 coins puis 4 côtés, ou l'inverse. Elles tournent dans un sens, qui peut changer entre les coins et les côtés. <b>Retiens l'ordre.</b> Chacune a un côté bleu et un côté rose.", "Tu reçois une couleur. À chaque tête, fais-toi toucher par <b>l'autre couleur</b>. La tienne change alors : <b>alterne 8 fois</b>.", "Sur la <b>3e, la 5e et la 7e tête</b>, il ajoute un élément au hasard, une fois chacun. Évite-le tout en prenant la bonne couleur."])}
    <h3>S'entraîner</h3>
    <p><a href="https://ftmex.kaia.tools/necrophobia-simulator/" target="_blank" rel="noopener">Un simulateur gratuit ↗</a>, conseillé par le Conclave, fait répéter les Injections et le Flux sombre. Il faut un clavier ou une manette. Active l'option « Show waymarks ». Il est en anglais : Death Shroud = Injection magique, Dark Current = Flux sombre, Vacuum Wave = Vague de vide.</p>`,
  clock: () => `<h3>L'Ermite de la Magie</h3>
    <p>Seulement si les <b>4 socles</b> ont été activés. Dans la salle avant l'horloge, activez le vieux panneau de contrôle. Il montre sa place sur l'île, <b>dehors</b>. L'île est fermée aux autres joueurs : seuls ceux qui n'avaient plus de vies et sont rentrés au camp peuvent aller le tuer. Donnez-leur la place avec le canal <b>/hurler</b> : un faisceau de lumière la montre sur la carte.</p>
    <p>S'il meurt, chaque joueur <b>encore dans la tour</b> récupère une résurrection, avec 3 au maximum. Ceux qui sont au sol sans aucune vie n'en reçoivent pas.</p>
    ${baAtk([["Shiko, puis Orage supercellulaire", "Shiko t'étourdit, impossible à éviter. L'attaque d'après touche tout ce qui est <b>devant lui</b> : passe derrière lui <b>pendant</b> Shiko."], ["Grand tourbillon", "Dégâts sur tout le monde."], ["Poing de foudre", "Une ligne vers un joueur au hasard."], ["Électrisation anneau-croix", "Un anneau, puis une <b>croix</b> juste après : près de lui, puis en diagonale."]])}
    <h3>La salle de l'horloge</h3>
    <p>Une horloge montre une heure. Il faut mettre l'horloge du sol <b>à la même heure en 3 minutes</b>, sinon tout le groupe est <b>expulsé de la tour</b>. On ne touche pas au panneau : le chef lance quand tout le monde est <b>au milieu</b>.</p>
    <p>Des fantômes horlogers sont tout autour. En tuer un <b>avance l'horloge</b>, selon sa taille :</p>
    <div class="tbl-wrap"><table class="hs-table ba-atk"><thead><tr><th>Taille</th><th>Avance de</th></tr></thead><tbody><tr><td>Grosse</td><td><b>3 heures</b></td></tr><tr><td>Moyenne</td><td><b>1 heure</b></td></tr><tr><td>Petite</td><td><b>15 minutes</b></td></tr><tr><td>Mini</td><td><b>5 minutes</b></td></tr></tbody></table></div>
    <p>Exemple : il faut avancer de 4 h 20. Tuez une grosse, une moyenne, une petite et une mini.</p>
    ${baAtk([["Aucune attaque de zone", "Ni danse, ni étoile, ni assise : un mauvais fantôme touché peut tout faire rater. Pas de Lied arrêté non plus. Attends que le chef désigne la cible et qu'elle soit <b>au milieu</b>.", 1], ["Ciblage automatique", "Tourne ta caméra vers le sol pour ne pas viser un autre fantôme par erreur."],
      ["Le tank principal", "Les fantômes tapent très fort : protections."], ["Gardien des serrures", "Il arrive avec le premier fantôme. Un tank le garde. Son <b>Choc de marteau</b> blesse très fort tout le monde, plusieurs fois."]])}
    <h3>Les derniers couloirs</h3>
    <p>Quatre pièges : 2 dans la deuxième salle, 2 dans la troisième. Deux coffres sont derrière des portes que seul un voleur peut ouvrir.</p>`,
  index: () => `<p>Le boss flotte au-dessus d'un trou, entouré de <b>3 plateformes</b>. Il faut <b>3 tanks</b>, un par plateforme. Tu peux tomber au bord et au milieu. Ses points faibles : le feu et le vent.</p>
    <p><b>Un réglage à faire avant</b> : dans Configuration système, Paramètres graphiques, décoche « Réduire le niveau de détail des objets distants (LOD) ». Selon le Conclave, cette option peut faire bugger Contrôle élémentaire.</p>
    <p><b>Les marqueurs</b> : souvent, chaque plateforme a les siens. Ici, <b>A est devant ta plateforme</b> et 1 est juste à côté, dans le sens horaire. Vérifie avec ton chef d'équipe.</p>
    ${baAtk([["Sorcellerie, puis Brasier", "Deux très gros coups de suite sur tout le monde. Protections."], ["Flammes omniscientes", "Va d'abord sur ta plateforme. Le tank y prend un <b>énorme coup</b> : invincibilité, Défense ou Promesse. 3 joueurs marqués posent leur cercle sur la plateforme, <b>sans les superposer</b>. Les autres vont ailleurs : <b>marqueur 1</b> avec le Conclave. Le gros coup vise celui qui a le plus d'inimitié : si c'est un DPS, Magi Leurre peut le sauver.", 1]])}
    <h3>Ses quatre armes</h3>
    ${baFigs(["mBell", "Cloche : reste sur ta plateforme"], ["mSabre", "Sabre : va entre les plateformes"], ["mBow", "Arc : près du boss"], ["mHarp", "Harpe : au fond de ta plateforme"])}
    <p>Elles brillent l'une après l'autre, puis attaquent <b>dans le même ordre</b>. Rien ne s'affiche au sol. Retiens les quatre places, puis enchaîne.</p>
    <p>La 1re et la 3e fois, il te <b>repousse</b> aussi depuis le centre de ta plateforme, juste avant la première arme. L'anti-repoussement marche la 1re fois, pas la 3e.</p>
    <h3>Contrôle élémentaire, 1re fois</h3>
    ${baFigs(["mSix", "Six plateformes, deux par élément (exemple)"])}
    <p>Gros dégâts, puis 3 plateformes de plus. Chacune a un élément : feu, glace ou foudre.</p>
    ${baOrder(["Des <b>anneaux colorés</b> partent du boss : 6 à la suite, très rapides. Chacun fait exploser <b>les deux plateformes de sa couleur</b> et le sol devant elles. Dès qu'une zone à côté de toi vient d'exploser, <b>passe dedans</b>, puis recommence sans attendre.", "Il fait ensuite 2 cercles et 1 anneau. En même temps, certains joueurs ont <b>deux cercles d'éléments</b> autour d'eux : va sur l'élément <b>qui te manque</b> avant la fin du compte à rebours.", "Une arme brille : évite-la. D'autres joueurs ont leurs deux cercles à régler.", "Encore 6 anneaux, une arme, et les derniers cercles."])}
    <p>Tes cercles n'apparaissent <b>pas dans la liste de tes effets</b> : regarde ton personnage. Exemple : feu et glace autour de toi, donc va sur la foudre.</p>
    <h3>Intégration élémentaire</h3>
    ${baFigs(["mTurn", "Tourne vers la gauche, en regardant le boss"])}
    <p>C'est le moment le plus violent du raid. Tu as <b>3 charges</b> à enlever. S'il en reste une seule à la fin, tu meurs.</p>
    ${baOrder(["Mets-toi sur le cercle bleu devant ta plateforme (A) et <b>regarde derrière toi</b>.", "Un élément arrive vers A ? Ne bouge pas. Il arrive vers le cercle d'à côté (1), à ta gauche <b>quand tu regardes le boss</b> ? Va dessus.", "Le prendre dans un cercle bleu enlève 1 charge, mais fait très mal. Soigneurs : soins <b>sans arrêt</b>.", "Passe au cercle suivant, <b>toujours dans le sens horaire</b> (A, 1, 2, 3), jusqu'à 0 charge.", "Juste avant la fin : <b>transcendance des tanks</b>, <b>Envoûtement</b> des danseurs, et toutes les protections."])}
    <p>Mort avec des charges ? <b>Attends qu'elles disparaissent</b> avant d'accepter d'être relevé.</p>
    <h3>Invocation</h3>
    ${baAtk([["6 bombos", "Ils avancent vers le boss et explosent en l'atteignant : très gros dégâts sur tout le monde. Tuez d'abord celui <b>entre les plateformes</b> (marqueur 1), puis celui de votre plateforme. En mode normal, ils craignent la glace."], ["Cercles qui avancent", "Ils partent de la gauche ou de la droite de chaque plateforme. Laisse passer le premier, puis va <b>du côté d'où il est parti</b>. Si les cercles arrivent du côté du marqueur 1 et que son bombo vit encore, les mêlées reculent et les distants le finissent."],
      ["3 oiseaux", "Un par plateforme. Un tank le provoque et le <b>tourne vers l'extérieur</b> : il souffle un cône géant."], ["Lignes au sol", "À gauche ou à droite de chaque plateforme, et sur l'anneau du milieu. Elles explosent dans l'ordre où elles sont apparues."]])}
    <h3>Contrôle élémentaire, 2e fois</h3>
    <p>Comme la 1re fois, mais des <b>lignes d'éléments tournent aussi</b> autour de la salle, toujours dans le sens horaire. Elles font exploser les plateformes de leur couleur.</p>
    ${baOrder(["Trouve la <b>seule plateforme qui n'explosera pas</b>.", "Dès que celle d'à côté a explosé, passe dessus, <b>vers la droite</b> en regardant le boss (sens antihoraire).", "Après 2 déplacements, une arme brille et tu es repoussé. Pars de la plateforme la plus proche pour éviter l'arme <b>et</b> finir sur l'élément qui te manque. L'anti-repoussement marche ici.", "Deuxième série d'anneaux et de lignes, puis 2 cercles et 1 anneau, avec de nouveaux cercles à régler.", "Une dernière arme, avec les derniers cercles."])}
    <p><b>Après chaque Contrôle élémentaire, l'Intégration élémentaire revient.</b></p>
    <h3>Et après ?</h3>
    <p>Tu gagnes le haut fait <b>Indexation terminée I</b> et le titre « Extrémiste de la magie », même si tu es mort à la fin. La monture <b>Ornithorynque porteur</b> peut tomber dans les coffres de Nécrophobie et d'Index, et dans celui de l'Ermite.</p>`,
};
