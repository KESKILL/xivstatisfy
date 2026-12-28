/* ---------- Guides de raid écrits pour l'appli : Arsenal de Baldesion ----------
   Textes et schémas à nous. Faits recoupés : données du jeu (noms français, formes des attaques), Console Games Wiki,
   BA Primer (Light), Materia Raiding. Le guide du Conclave est cité en lien. */
const BA_TABS = [["prep", "🎒 Avant d'y aller"], ["path", "🧭 Le parcours"], ["twins", "🌍 Art et Owain"], ["raiden", "⚡ Raiden"], ["av", "🌪️ Vertu absolue"], ["ozma", "🔮 Proto-Ozma"]];

// Schémas : rouge hachuré = danger, vert « OK » = où aller, rond doré = boss
const baSvg = (body) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="0 0 300 300" font-family="Segoe UI,Arial,sans-serif" font-weight="700" text-anchor="middle">
  <defs><pattern id="h" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#7a2a2f"/><rect width="4" height="9" fill="#a8383d"/></pattern></defs>
  <rect width="300" height="300" fill="#0f1420"/>${body}</svg>`);
const bC = (x, y, r, f = "url(#h)", s = "none") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="2"/>`;
const bT = (x, y, t, c = "#fff", z = 14) => `<text x="${x}" y="${y}" fill="${c}" font-size="${z}">${t}</text>`;
const bBoss = (x, y, t = "Boss") => bC(x, y, 19, "#d9b25f") + bT(x, y + 5, t, "#1a1408", 12);
const bOk = (x, y, t = "OK") => bC(x, y, 16, "#2f8f5b", "#b6f5d0") + bT(x, y + 5, t, "#fff", 12);
const BA_FLOOR = "#26304a", baArena = bC(150, 150, 135, BA_FLOOR, "#5b6a92");
const baPlate = `<rect x="20" y="180" width="260" height="34" fill="#1f2840" stroke="#5b6a92"/><rect x="95" y="85" width="110" height="200" fill="${BA_FLOOR}" stroke="#5b6a92" stroke-width="2"/>`;
const baOzma = (t) => bC(150, 38, 28, "#d9b25f") + bT(150, 43, t, "#1a1408", 12);
const BA_FIG = {
  out: () => baSvg(baArena + bC(150, 150, 82) + bBoss(150, 150) + bOk(48, 150) + bOk(252, 150) + bT(150, 95, "DANGER")),
  in: () => baSvg(bC(150, 150, 135, "url(#h)", "#5b6a92") + bC(150, 150, 44, BA_FLOOR) + bBoss(150, 140) + bOk(150, 174) + bT(150, 60, "DANGER")),
  owain: () => { const p = Array.from({ length: 8 }, (_, i) => [150 + 98 * Math.cos(i * Math.PI / 4 + .39), 150 + 98 * Math.sin(i * Math.PI / 4 + .39)]);
    return baSvg(baArena + bC(150, 150, 46) + p.map(([x, y], i) => i % 2 ? "" : bC(x, y, 33)).join("") + p.map(([x, y], i) => i % 2 ? bC(x, y, 23, "#2f8f5b", "#b6f5d0") + bT(x, y - 1, "Glace", "#fff", 11) + bT(x, y + 12, "OK", "#fff", 11) : bT(x, y + 5, "Feu", "#fff", 13)).join("") + bC(150, 150, 22, "#d9b25f") + bT(150, 154, "Feu", "#1a1408", 12)); },
  hen: () => baSvg(`<clipPath id="a"><circle cx="150" cy="150" r="134"/></clipPath>` + baArena + `<rect x="0" y="0" width="300" height="150" fill="url(#h)" clip-path="url(#a)"/>` + bBoss(26, 150) + `<path d="M26 128V84" stroke="#fff" stroke-width="5"/>` + bT(56, 100, "épée", "#fff", 12) + `<path d="M52 150H262" stroke="#d9b25f" stroke-width="3" stroke-dasharray="8 6"/>` + bT(160, 85, "DANGER", "#fff", 18) + bOk(155, 215)),
  exa: () => baSvg(baArena + [90, 150].map((x) => [70, 120].map((y) => bC(x, y, 25)).join("")).join("") + `<path d="M90 160V205M81 194l9 12l9-12M150 160V205M141 194l9 12l9-12" stroke="#fff" stroke-width="4" fill="none"/>` + bOk(214, 95, "1") + bOk(150, 52, "2") + `<path d="M200 82L172 62M184 62l-13-1l4 12" stroke="#b6f5d0" stroke-width="3" fill="none"/>`),
  stream: () => baSvg(`<path d="M150 15A135 135 0 0 0 150 285Z" fill="url(#h)"/><path d="M150 15A135 135 0 0 1 150 285Z" fill="#26304a" stroke="#5b6a92"/>` + bT(80, 75, "LUMIÈRE") + bT(215, 75, "TÉNÈBRES") + bC(150, 150, 27, "none", "#fff") + bBoss(150, 150) + bT(150, 198, "bracelets", "#fff", 11) + bT(150, 212, "de lumière", "#fff", 11) + bOk(225, 150)),
  orb: () => baSvg(baArena + bC(78, 205, 34, "#e8ecf5", "#fff") + bT(78, 210, "clair", "#1a1408", 13) + bC(222, 205, 34, "#4a1622", "#ff8a80") + bT(222, 256, "sombre", "#fff", 14) + bOk(222, 205, "Toi") + bC(85, 85, 17, "#e8ecf5", "#fff") + bT(85, 90, "orbe", "#1a1408", 10) + `<path d="M100 97L206 192" stroke="#fff" stroke-width="3" stroke-dasharray="7 5"/>`),
  star: () => baSvg(baPlate + bC(150, 38, 150, "url(#h)") + `<path d="M95 185V285H205V185" fill="#26304a" fill-opacity="0" stroke="#5b6a92"/>` + baOzma("Étoile") + bT(150, 125, "DANGER") + bOk(150, 255) + bT(212, 260, "au fond", "#fff", 11)),
  cube: () => baSvg(baPlate + `<rect x="95" y="135" width="110" height="150" fill="url(#h)"/><rect x="20" y="180" width="260" height="34" fill="url(#h)"/>` + baOzma("Cube") + bT(150, 225, "DANGER") + bOk(118, 108, "Tous") + bOk(182, 108, "MT") + bT(50, 105, "groupe", "#fff", 13) + bT(50, 121, "à gauche", "#fff", 13) + bT(250, 105, "tank", "#fff", 13) + bT(250, 121, "à droite", "#fff", 13)),
  pyra: () => baSvg(baPlate + `<rect x="95" y="60" width="110" height="225" fill="url(#h)"/>` + baOzma("Pyramide") + bT(150, 145, "DANGER") + bOk(55, 197) + bOk(245, 197) + bT(55, 236, "sur l'anneau", "#fff", 11) + bT(245, 236, "sur l'anneau", "#fff", 11)),
  hole: () => baSvg(bC(150, 150, 100, "none", "#5b6a92") + bC(150, 150, 24, "#d9b25f") + bT(150, 154, "Sphère", "#1a1408", 11) + Array.from({ length: 6 }, (_, i) => bOk(150 + 100 * Math.sin(i * Math.PI / 3), 150 - 100 * Math.cos(i * Math.PI / 3), i + 1)).join("") + bT(150, 200, "6 dalles : au moins", "#fff", 12) + bT(150, 216, "1 joueur sur chacune", "#fff", 12)),
};
const baFig = (k, cap) => `<figure class="ba-fig"><div class="strat-img" role="button" tabindex="0" title="Cliquer pour agrandir"><img src="${BA_FIG[k]()}" alt="Schéma : ${esc(cap)}"><span class="zoom-hint">⤢</span></div><figcaption>${cap}</figcaption></figure>`;
const baFigs = (...f) => `<div class="ba-figs">${f.map(([k, c]) => baFig(k, c)).join("")}</div><p class="muted small">Schémas simplifiés, pas à l'échelle. Rouge = danger, vert = où aller. Clique pour agrandir.</p>`;
const baAtk = (rows) => `<div class="tbl-wrap"><table class="hs-table ba-atk"><thead><tr><th>Attaque</th><th>Quoi faire</th></tr></thead><tbody>${rows.map(([n, d, k]) => `<tr${k ? ' class="ba-kill"' : ""}><td><b>${n}</b>${k ? ` <span class="ba-tag">☠ mortel</span>` : ""}</td><td>${d}</td></tr>`).join("")}</tbody></table></div>`;
const baOrder = (l) => `<ol class="ba-order">${l.map((x) => `<li>${x}</li>`).join("")}</ol>`;

const BA_PAGES = {
  prep: () => `<h3>C'est quoi ?</h3>
    <p>L'Arsenal est le raid final d'Eurêka. Il se passe <b>dans Hydatos</b>, jusqu'à 56 joueurs, avec 4 combats de boss. Chacun a peu de choses à gérer, mais une mort peut mettre fin à ta sortie. C'est pour ça qu'on y va avec un groupe organisé, souvent sur Discord avec le vocal pour écouter.</p>
    <h3>Ce qu'il faut</h3>
    <ul><li>Un job de combat, le <b>niveau élémentaire 60</b> et l'histoire d'Eurêka terminée.</li>
      <li>Avoir parlé à la chercheuse de l'expédition, à Hydatos, pour débloquer l'Arsenal.</li>
      <li>Des actions Logos (tableau plus bas) et quelques <b>Potions d'Eurêka</b>.</li></ul>
    <h3>La règle à retenir : on ne ressuscite pas normalement</h3>
    <ul><li><b>Égide des héros vaillants</b> : 70 % de chances de te relever tout seul. Garde-la <b>toujours active</b> et prends-en une de secours.</li>
      <li><b>Sacrifice</b> : un joueur donne sa vie pour en relever un autre.</li>
      <li><b>La transcendance 3 d'un soigneur</b>, rarement prête avant le dernier boss.</li></ul>
    <p>Si tu meurs, <b>n'accepte pas le retour au camp</b> : ta sortie serait finie. Attends qu'on te relève.</p>
    <h3>Quelles actions Logos ?</h3>
    <p>Le chef du raid a le dernier mot. Pour une première fois, c'est l'Égide pour tout le monde, plus :</p>
    <div class="tbl-wrap"><table class="hs-table"><thead><tr><th>Rôle</th><th>Mémoire</th></tr></thead><tbody>
      <tr><td>Tank principal</td><td>Mémoire d'un gardien (ou d'un héros illustre)</td></tr><tr><td>Tank secondaire</td><td>Mémoire d'un protecteur intrépide</td></tr>
      <tr><td>Soigneur</td><td>Mémoire d'un prêtre ou d'un chevalier sacré</td></tr><tr><td>DPS</td><td>Mémoire d'un combattant</td></tr></tbody></table></div>
    <p>Quelques volontaires apportent en plus : <b>Vision radar</b> (voir les pièges), <b>Dissipation</b> et <b>Feinte</b> (enlever les bonus et l'esquive des boss), <b>Bouclier</b> et <b>Barrière</b> (protéger tout le monde).</p>
    <h3>La roue magia</h3>
    <p>La commande <code>/magiaauto</code> tourne la roue toute seule. Reste en <b>attaque</b>, sauf si tu es tank : là, passe en <b>défense</b>.</p>`,
  path: () => `<h3>1. Ovni, puis les portails</h3>
    <ol><li>Le groupe attend l'ALÉA <b>« Défi : La vérité est à Hydatos »</b> (le boss Ovni). Frappe-le pour avoir la médaille d'or et <b>reste dans la zone</b> quand il meurt. Sans ça, pas d'entrée.</li>
      <li>Si tu es mort juste avant la fin, n'accepte la résurrection qu'<b>après</b> les récompenses.</li>
      <li>Tu as alors 10 minutes pour entrer. Va à la place de portail donnée par ton chef.</li>
      <li>Après 3 minutes, des portails <b>bleus</b> apparaissent. <b>N'y touche pas</b> : en prendre un fait disparaître un portail rouge ailleurs.</li>
      <li>3 minutes plus tard, ils deviennent <b>rouges</b> : entre. Chaque portail ne prend qu'une personne.</li></ol>
    <details class="mkt-more"><summary>Les attaques d'Ovni</summary>${baAtk([
      ["Douche d'ions", "Marqué ? Éloigne-toi de tout le monde. Pas marqué ? Ne reste pas à côté du joueur qui l'est.", 1],
      ["Aspiration", "Il attire tout le monde vers lui, puis enchaîne avec Oscillation ou Méga-tempête."],
      ["Oscillation", "Grand cercle autour de lui : éloigne-toi."],
      ["Méga-tempête", "L'anneau autour de lui est touché : reste sous lui, ou pars très loin."],
      ["Fluorescence", "Il se renforce : un joueur l'enlève avec Dissipation."]])}</details>
    <h3>2. L'entrée</h3>
    <p>Active ton Égide et ta Mémoire, puis attends Bouclier et Barrière. Le raid se coupe en deux : <b>Art à l'ouest, Owain à l'est</b>. Une fois descendu, tu ne peux plus changer de côté.</p>
    <h3>3. Dans les couloirs</h3>
    <ul><li><b>Pièges invisibles</b> : reste derrière les joueurs qui ont Vision radar. Les gros te tuent d'un coup.</li>
      <li><b>Seul le tank attire les monstres.</b> Évite les grosses attaques de zone, elles en réveillent d'autres.</li></ul>
    <h3>4. Après Raiden : le portail et les 6 salles</h3>
    <ol><li>Vertu absolue est là, mais <b>invincible</b> : ne l'attaque pas. Les joueurs avec Vision radar cherchent un portail caché dans une des salles voisines.</li>
      <li>Derrière, il y a 6 salles : une équipe par salle. <b>Un piège mortel est caché à côté de la dalle</b> : n'approche pas tant que ton équipe ne l'a pas repéré, ou que le tank ne l'a pas fait sauter avec son invincibilité.</li>
      <li>Au signal du chef, un tank se met sur la dalle dans chaque salle.</li>
      <li>Les portes se ferment, 2 monstres apparaissent : tuez-les.</li>
      <li>Dehors, l'équipe de soutien fait l'ALÉA <b>« Eurêka et son arsenal »</b>. S'il est réussi, Vertu absolue perd son invincibilité et 8 joueurs de plus peuvent entrer.</li></ol>
    <details class="mkt-more"><summary>Tu es dans l'équipe de soutien ? (boss Tristitia)</summary>${baAtk([
      ["Bonus sur elle-même", "À enlever avec Dissipation, surtout celui qui rend ses coups critiques : sinon son Météore tue tout le monde. L'autre te renvoie tes dégâts.", 1],
      ["Tornade puis vent (ou l'inverse)", "L'une touche loin, l'autre touche près. Les deux partent à la suite : sous le boss puis dehors, ou l'inverse."],
      ["Coup devant elle", "Ne reste pas devant si tu n'es pas tank."]])}<p>Garde Feinte sur elle, elle esquive beaucoup.</p></details>
    <h3>5. La fin</h3>
    <p>Vertu absolue, un couloir avec deux gros oiseaux à étourdir (ils peuvent t'enlever ton Égide), puis Proto-Ozma.</p>`,
  twins: () => `<p>Deux boss <b>en même temps</b>, dans deux salles. Il faut les combattre ensemble : chacun reste bloqué à 1 PV tant que l'autre n'y est pas. Attends le signal pour attaquer : si un seul des deux est engagé, l'autre le rejoint et ils tuent tout le monde.</p>
    <h3>Art (à l'ouest) · élément terre</h3>
    ${baFigs(["out", "Taillade spectrale : éloigne-toi"], ["in", "Spirale spectrale : colle le boss"])}
    ${baAtk([["Triple perforation", "Gros coup sur le tank."], ["Spirale sépulcrale", "Dégâts sur tout le monde : soigneurs, préparez-vous."],
      ["Invitation fantasmagorique", "Des lances apparaissent et <b>refont la prochaine attaque d'Art juste après lui</b>. Taillade : éloigne-toi d'Art, puis des lances. Spirale : colle Art, puis cours coller une lance."],
      ["Tuerie spectrale", "Esquive le cercle, puis <b>ne bouge plus</b> quand le sol devient noir, sinon tu es ralenti. Esquive ensuite les lignes."],
      ["Embûche", "Art saute : éloigne-toi du point d'impact. Si une zone te suit, cours autour de la salle, loin des autres, sans t'arrêter."],
      ["Cercle sur toi", "Éloigne-toi des autres le temps qu'il explose."]])}
    <details class="mkt-more"><summary>Ordre des attaques</summary>${baOrder(["Triple perforation", "Taillade et Spirale, l'une après l'autre", "Spirale sépulcrale", "Invitation, puis Taillade ou Spirale (Art, puis les lances)", "Spirale sépulcrale", "Triple perforation", "Invitation, puis Taillade ou Spirale", "Ensuite ça tourne, avec Tuerie spectrale et Embûche en plus"])}</details>
    <h3>Owain (à l'est) · éléments feu et glace</h3>
    ${baFigs(["owain", "Owain en feu : va sur une lance de glace"])}
    ${baAtk([["Triple perforation", "Gros coup sur le tank."], ["Spirale sépulcrale", "Dégâts sur tout le monde."],
      ["Changement d'élément", "Regarde s'il devient feu ou glace, et repère les lances de l'autre élément."],
      ["Magie élémentaire", "Owain et les lances <b>du même élément</b> explosent ensemble. Va sur une lance de l'<b>élément opposé</b>."],
      ["Salve magique", "Triangle rouge sur toi : regroupe-toi avec les autres triangles. Cercle sur toi : éloigne-toi de tout le monde."],
      ["Les mains", "Reliée à toi ? <b>Regarde-la</b> pour la bloquer et approche-toi sans la toucher : elle perd sa protection. Les autres la tuent à ce moment-là."],
      ["Embûche", "Il saute : éloigne-toi du point d'impact. Si tu as un cercle sur toi, éloigne-toi aussi des autres."]])}
    <details class="mkt-more"><summary>Ordre des attaques</summary>${baOrder(["Triple perforation", "Spirale sépulcrale", "Invitation (les lances arrivent)", "Changement d'élément, puis Magie élémentaire", "Triple perforation", "Spirale sépulcrale", "Changement d'élément, puis Magie élémentaire", "Triple perforation", "Salve magique", "Ensuite ça tourne, avec les mains et Embûche en plus"])}</details>`,
  raiden: () => `<p>Élément foudre. Le plus simple si tu écoutes les annonces, mais <b>deux attaques tuent d'un coup</b>.</p>
    ${baFigs(["hen", "Hen Zantetsuken : fuis le côté de l'épée"], ["in", "Sen Zantetsuken : colle le boss"], ["exa", "Attaque fulminante : à côté (1), puis derrière (2)"])}
    ${baAtk([["Âme héroïque", "Dégâts sur tout le monde."], ["Impact oculaire", "Coup sur le tank."],
      ["Drain fulminant", "Le bord de la salle devient électrique jusqu'à la fin. Ne le touche plus."],
      ["Ama-no-sakahoko", "Énorme cercle autour de lui, puis il saute en arrière. Pars loin dès le début."],
      ["Sen Zantetsuken", "Il lève son épée : toute la salle est touchée <b>sauf sous lui</b>. Cours le coller."],
      ["Hen Zantetsuken", "Il disparaît et revient sur un bord. Tout le monde se groupe au centre, attend les cercles au sol, puis court du côté <b>opposé à son épée</b>.", 1],
      ["Lance fulminante", "6 joueurs marqués d'un grand cercle : posez-les au bord, sans les superposer. Des épées apparaissent."],
      ["Goku Zantetsuken", "Tuez toutes les épées avant la fin de l'incantation. Lâche le boss et tape-les.", 1],
      ["Tonnerre du regret", "Cercle au sol. Attends un peu avant d'y revenir, il explose avec du retard."],
      ["Attaque fulminante", "Des cercles avancent en ligne. Mets-toi à côté d'un cercle qui vient d'apparaître, puis passe derrière lui."],
      ["Ronce du péché", "Enchaîné à quelqu'un ? Éloignez-vous l'un de l'autre jusqu'à casser la chaîne. Des cercles apparaissent au sol en même temps : évite-les."],
      ["Carnage martial", "Il baisse son épée, puis frappe autour de lui <b>sans zone visible au sol</b> : éloigne-toi."],
      ["Vortex de foudre", "Très gros dégâts sur tout le monde : boucliers."]])}
    <details class="mkt-more"><summary>Ordre des attaques</summary>${baOrder(["Âme héroïque, Impact oculaire", "Drain fulminant", "Ama-no-sakahoko, puis Sen Zantetsuken", "Les mêmes en boucle, jusqu'à environ 70 % de ses PV ou un tour complet", "Hen Zantetsuken avec les cercles au sol", "Âme héroïque", "Lance fulminante, puis Goku Zantetsuken", "Âme héroïque, Tonnerre du regret", "Ensuite ça tourne, avec Attaque fulminante, Ronce du péché, Carnage martial et Vortex de foudre en plus"])}</details>`,
  av: () => `<p>Élément vent. Tout le combat tient en une phrase : <b>regarde la couleur de ses bracelets et va sur l'autre couleur</b>. Un joueur doit garder Feinte sur lui.</p>
    ${baFigs(["stream", "Courant d'impact : va sur l'autre couleur"], ["orb", "Orbe clair : va dans un cercle sombre"])}
    ${baAtk([["Météore", "Dégâts sur tout le monde."], ["Vent d'aurore", "Coup sur le tank, avec une petite zone : ne reste pas à côté de lui."],
      ["Sarva", "Il change ses bracelets : <b>lumière ou ténèbres</b>. Retiens la couleur."],
      ["Onde polarisée", "Des cercles au sol. Ceux <b>de la couleur des bracelets</b> grossissent beaucoup : éloigne-toi d'eux."],
      ["Courant d'impact", "La salle se coupe en deux couleurs. Va du côté <b>opposé</b> à ses bracelets. Même du bon côté, ça fait mal : sois bien soigné.", 1],
      ["Javelot de Méduse", "Grand cône sur un joueur au hasard. Reste près du boss pour l'esquiver facilement."],
      ["Turbulence éthérée", "Un orbe te suit ? Va dans un cercle de <b>l'autre couleur</b> et laisse-le te toucher. Esquive d'abord le Javelot. Trop tard pour y aller ? Prends l'orbe seul dans un coin."],
      ["Les 3 clones", "Il saute : éloigne-toi des impacts. Chaque clone fait ensuite un Courant d'impact, l'un après l'autre. La coupure au sol pointe vers celui qui attaque. Reste près du milieu pour changer vite de côté.", 1],
      ["Impulsion explosive", "Il retombe : cours le plus loin possible."],
      ["Appel de wyverne", "Deux monstres de foudre : tuez-les vite, sinon tout le raid perd des dégâts."]])}
    <details class="mkt-more"><summary>Ordre des attaques</summary>${baOrder(["Météore", "Sarva, puis Onde polarisée", "Javelot de Méduse", "Sarva, puis Courant d'impact", "Vent d'aurore", "Sarva, puis Onde polarisée (deux couleurs)", "Turbulence éthérée, avec le Javelot pendant les orbes", "Vent d'aurore, puis Météore deux fois", "Les 3 clones, puis Impulsion explosive", "Javelot de Méduse, Vent d'aurore", "Ensuite ça tourne, avec Appel de wyverne en plus"])}
      <p class="muted small">Limite de temps : environ 7 min 20 selon Materia Raiding.</p></details>`,
  ozma: () => `<p>Élément foudre. Le raid est réparti sur <b>3 plateformes</b> reliées par un anneau. Ozma change de forme, et <b>chaque forme veut dire un déplacement</b>. Attention au vide : tomber, c'est mourir. Si ton Égide te relève, tu repars de la plateforme de départ.</p>
    ${baFigs(["star", "Étoile : va au fond"], ["cube", "Cube : reste près d'Ozma"], ["pyra", "Pyramide : va sur les côtés"], ["hole", "Sphère : va sur ta dalle"])}
    <h3>Les 4 formes</h3>
    ${baAtk([["Sphère · Trou noir", "6 dalles s'allument. Il faut <b>au moins un joueur sur chacune</b>, et tous les autres sur une dalle aussi. Sinon tu es expulsé, et tu n'auras pas la monture. Va à celle qu'on t'a donnée, même si tu perds des dégâts.", 1],
      ["Étoile", "Grand cercle autour d'Ozma : va au fond. Ensuite, restez <b>tous groupés</b> pour partager ses coups."],
      ["Cube", "Tout est touché sauf près d'Ozma. Ensuite, le tank se met <b>à droite</b> et le groupe <b>à gauche</b>, pour éviter le laser qui le vise."],
      ["Pyramide", "Un rayon traverse la plateforme : va sur l'anneau, d'un côté ou de l'autre. Ensuite, un soigneur reste seul au fond pour prendre le saignement."]])}
    <h3>Ce qui s'ajoute</h3>
    ${baAtk([["Ombre d'Ozma", "Une copie apparaît <b>au fond</b> de ta plateforme et fait aussi une forme. Regarde les deux : l'ombre part en général la première, puis Ozma."],
      ["Météore posé (cercle violet sur toi)", "Va le poser à l'endroit donné par ton chef, puis tuez le monstre qui en sort. Mal posé, il peut tuer toute la plateforme. Les places changent selon les groupes : <b>demande avant le combat</b>.", 1],
      ["Bombe accélératrice", "Quand le compte à rebours arrive à 0, <b>ne fais plus rien</b> : ni bouger, ni attaquer, ni incanter. Éloigne-toi des autres avant, si tu as le temps."],
      ["Étoile filante", "Tu es repoussé depuis le milieu de la plateforme. Place-toi pour partir vers l'avant ou le fond, jamais vers le vide."],
      ["Miracle", "Petite poussée depuis Ozma : ne reste pas au bord."],
      ["Météore à partager", "Groupez-vous, <b>sauf le tank principal</b>, qui reste à l'écart."],
      ["Orbes (pendant le Cube)", "Les tanks secondaires foncent dedans, à droite de la plateforme, avec leurs protections. Les autres n'y touchent pas."]])}
    <p>Expulsé quand même ? <b>Ne quitte ni ton équipe ni Hydatos</b> : ça peut aider le raid à avoir la transcendance.</p>
    <h3>Dans quel ordre ?</h3>
    <p>La première forme est toujours l'<b>Étoile</b>. Ensuite, c'est au hasard, avec des retours en Sphère pour le Trou noir. Limite de temps : environ 10 min 30 selon Materia Raiding.</p>
    <h3>Et après ?</h3>
    <p>Va chercher ta monture dans les hauts faits : Combat, puis missions d'exploration.</p>`,
};
// Les guides de la page Guides : nom, onglets, pages, clé de l'onglet mémorisé, sources (DRS_* est dans drs.js, FT_* dans ft.js, FM_* dans ftm.js, CA_* dans car.js)
const raidGuides = () => ({
  ba: { name: "Arsenal de Baldesion (BA)", tabs: BA_TABS, pages: BA_PAGES, store: "baTab", conclave: "https://baguideconclave.crd.co/",
    src: `<a href="https://ffxiv.consolegameswiki.com/wiki/The_Baldesion_Arsenal" target="_blank" rel="noopener">Console Games Wiki ↗</a>, <a href="https://fexlazhed.github.io/BA-primer" target="_blank" rel="noopener">BA Primer ↗</a> et <a href="https://materiaraiding.pages.dev/fieldops/baldesionarsenal" target="_blank" rel="noopener">Materia Raiding ↗</a> (anglais)` },
  drs: { name: "Delubrum Reginae Sadique (DRS)", tabs: DRS_TABS, pages: DRS_PAGES, store: "drsTab", conclave: "https://drsguideconclave.crd.co/", more: ["https://drsmementosconclave.crd.co/", "Mémentos du Conclave"],
    src: `<a href="https://ffxiv.consolegameswiki.com/wiki/Delubrum_Reginae_(Savage)" target="_blank" rel="noopener">Console Games Wiki ↗</a> et <a href="https://materiaraiding.pages.dev/fieldops/drs" target="_blank" rel="noopener">Materia Raiding ↗</a> (anglais)` },
  ft: { name: "Tour fourchue de la Force (FTB)", tabs: FT_TABS, pages: FT_PAGES, store: "ftTab", conclave: "https://ftguideconclave.crd.co/",
    src: `<a href="https://ffxiv.consolegameswiki.com/wiki/The_Forked_Tower:_Blood" target="_blank" rel="noopener">Console Games Wiki ↗</a> et <a href="https://materiaraiding.pages.dev/fieldops/forkedtower" target="_blank" rel="noopener">Materia Raiding ↗</a> (anglais)` },
  ftm: { name: "Tour fourchue de la Magie extrême (FTM)", tabs: FM_TABS, pages: FM_PAGES, store: "ftmTab", conclave: "https://ftguideconclave.crd.co/",
    src: `Console Games Wiki (<a href="https://ffxiv.consolegameswiki.com/wiki/The_Forked_Tower:_Magic_(Extreme)" target="_blank" rel="noopener">extrême ↗</a>, <a href="https://ffxiv.consolegameswiki.com/wiki/The_Forked_Tower:_Magic" target="_blank" rel="noopener">normal ↗</a>) et <a href="https://ftmex.kaia.tools/" target="_blank" rel="noopener">Kaia Tools ↗</a> (anglais)` },
  car: { name: "Tour de Ténèbres chaotique (CAR)", tabs: CA_TABS, pages: CA_PAGES, store: "carTab", conclave: "https://carguideconclave.crd.co/",
    src: `Console Games Wiki (<a href="https://ffxiv.consolegameswiki.com/wiki/The_Cloud_of_Darkness_(Chaotic)" target="_blank" rel="noopener">page du raid ↗</a>), wtfdig (<a href="https://wtfdig.info/71/chaotic" target="_blank" rel="noopener">places ↗</a>)` },
});
const raidGuideKey = () => { const k = localStorage.getItem("raidGuide"); return Object.hasOwn(raidGuides(), k) ? k : "ba"; };
// Cartes du choix de l'instance : [abréviation, nom, où, joueurs, image du jeu]
const RAID_CARDS = {
  ba: ["BA", "Arsenal de Baldesion", "Eurêka Hydatos", "56 joueurs max", 112338],
  drs: ["DRS", "Delubrum Reginae sadique", "Bozja", "24 à 48 joueurs", 112418],
  ft: ["FTB", "Tour fourchue de la Force", "Lunule méridionale", "24 à 48 joueurs", 112593],
  ftm: ["FTM", "Tour fourchue de la Magie extrême", "Lunule septentrionale", "12 à 48 joueurs", 112662],
  car: ["CAR", "Tour de Ténèbres chaotique", "Raid en alliance", "24 joueurs", 112586],
};
const raidTabParts = (l) => { const i = l.indexOf(" "); return [l.slice(0, i), l.slice(i + 1)]; };
function raidGuidesHtml() {
  const all = raidGuides(), key = raidGuideKey(), g = all[key], saved = localStorage.getItem(g.store);
  const i = Math.max(0, g.tabs.findIndex(([k]) => k === saved)), t = g.tabs[i][0], pv = g.tabs[i - 1], nx = g.tabs[i + 1], card = RAID_CARDS[key];
  return `<div class="ba-guide gp">
    ${picCards(g.tabs.map(([k, l]) => [k, raidTabParts(l)[1], picRaid(g, key, k)]), "ba-tab", t, { label: "Parties du guide", cls: "rg-parts" })}
    <div class="panel su-guide"><p class="rg-crumb">Partie ${i + 1} sur ${g.tabs.length}</p><h2 class="ba-title">${raidTabParts(g.tabs[i][1])[1]}</h2>
      <p class="ba-warn">Personne n'a encore relu ce guide en jeu : <b>en raid, suis toujours les consignes de ton chef</b>. Les placements changent selon les groupes.</p>
      ${g.pages[t]()}
      <div class="rg-steps">${pv ? `<button class="ghost small" data-ba-tab="${pv[0]}">← ${raidTabParts(pv[1])[1]}</button>` : "<span></span>"}${nx ? `<button class="primary small" data-ba-tab="${nx[0]}">${raidTabParts(nx[1])[1]} →</button>` : ""}</div>
      <p class="muted small">Textes et schémas faits pour cette appli. Pour les détails et les placements : <a href="${g.conclave}" target="_blank" rel="noopener">guide du Conclave d'Exploration ↗</a>${g.more ? ` et <a href="${g.more[0]}" target="_blank" rel="noopener">${g.more[1]} ↗</a>` : ""} (français).
        Faits recoupés avec les données du jeu, ${g.src}.</p></div></div>`;
}
function bindRaidGuides($tab) {
  const go = (key, v, sel) => { localStorage.setItem(key, v); renderTab(); document.querySelector(sel)?.scrollIntoView({ block: "start" }); };
  const part = (v) => go(raidGuides()[raidGuideKey()].store, v, ".ba-guide .su-guide");
  $tab.querySelectorAll("[data-ba-tab]").forEach((b) => b.addEventListener("click", () => part(b.dataset.baTab)));
  // Petit écran : la rangée des parties défile, on garde la partie en cours visible
  const $p = $tab.querySelector(".rg-parts"), $on = $p?.querySelector(".active");
  if ($on) $p.scrollLeft = $on.offsetLeft - $p.offsetLeft - 12;
  $tab.querySelectorAll(".ba-fig .strat-img").forEach((f) => {
    f.addEventListener("click", () => openLightbox(f));
    f.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLightbox(f); } });
  });
}
