/* ---------- Guide de raid écrit pour l'appli : La Tour de Ténèbres (chaotique), raid chaotique (CAR) ----------
   Textes et schémas à nous, avec les outils de dessin de ba.js, drs.js et ft.js. Faits recoupés : données du jeu (noms français,
   formes et tailles des attaques), guide du Conclave, Console Games Wiki, wtfdig (places de la méthode HealerOut),
   et BossMod (code public, lu seulement) pour la forme exacte des salles, les distances et les durées. */
const CA_TABS = [["prep", "🎒 Before you go"], ["dark", "🌑 Phases 1 and 3"], ["big", "💥 Their big attacks"], ["tiles", "🟦 Phase 2: the tiles"], ["roles", "📍 Phase 2: your spot"], ["mechs", "⚡ Phase 2: the boss"], ["shadow", "👤 Phase 2: the shadows"], ["swap", "🔀 Looming Chaos and the end"], ["loot", "🎁 Rewards"]];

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
const caPlat = (under, over) => baSvg(`<circle cx="435" cy="150" r="370" fill="none" stroke="#333f5f" stroke-width="60"/>` + ftRect(45, 75, 200, 150, "#3a4560", "#8f9bb8") + ftRect(255, 0, 45, 300, "#24406b", "#7fa6e0") + under + bC(145, 150, 22, "#6b3fa0", "#c9a4ff") + bT(145, 154, "shadow", "#fff", 11) + bT(277, 154, "cases", "#fff", 12) + over);
Object.assign(BA_FIG, {
  kHand: () => baSvg(baArena + bC(150, 150, 134, "url(#h)", "none") + bC(85, 95, 42, BA_FLOOR, "#7fc4ff") + bBoss(150, 42) + `<path d="M130 50L95 82M170 50L215 42" stroke="#c9a4ff" stroke-width="8" stroke-linecap="round"/>` + bOk(85, 95) + bT(225, 70, "raised hand", "#fff", 13) + bT(85, 158, "under the lowered hand", "#fff", 13)),
  kArms: () => baSvg(baArena + `<clipPath id="a"><circle cx="150" cy="150" r="134"/></clipPath><g clip-path="url(#a)">` + bC(150, 42, 104) + `</g>` + bBoss(150, 42) + `<path d="M132 66L168 92M168 66L132 92" stroke="#c9a4ff" stroke-width="7" stroke-linecap="round"/>` + bOk(150, 235)),
  kGrip: () => baSvg(ftRect(8, 8, 138, 284, BA_FLOOR, "#5b6a92") + ftRect(154, 8, 138, 284, BA_FLOOR, "#5b6a92") + bT(77, 34, "Crystal IN FRONT", "#fff", 14) + bT(77, 52, "the hand", "#fff", 14) + bT(223, 34, "Crystal BEHIND", "#fff", 14) + bT(223, 52, "the hand", "#fff", 14)
    + ftRect(55, 158, 44, 88, "url(#h)", "#ff8a80") + bC(77, 174, 14, "#59647f", "#fff") + bT(77, 179, "You", "#fff", 10) + drArrow(77, 154, 77, 92, "#b6f5d0") + bT(77, 276, "FORWARD", "#b6f5d0", 16)
    + ftRect(201, 82, 44, 88, "url(#h)", "#ff8a80") + bC(223, 154, 14, "#59647f", "#fff") + bT(223, 159, "You", "#fff", 10) + drArrow(223, 174, 223, 236, "#b6f5d0") + bT(223, 276, "BACK", "#b6f5d0", 16)),
  kWind: () => caDia(bC(150, 165, 34, "url(#h)", "#ff8a80") + bOk(102, 165, "") + bOk(198, 165, "") + bOk(150, 213, "") + drArrow(86, 165, 48, 165, "#b6f5d0") + drArrow(214, 165, 252, 165, "#b6f5d0") + drArrow(150, 229, 150, 267, "#b6f5d0")),
  kDeath: () => caDia(bC(150, 165, 25, "url(#h)", "#ff8a80") + bOk(52, 165, "1") + bOk(248, 165, "1") + drArrow(72, 165, 108, 165, "#7fc4ff") + drArrow(228, 165, 192, 165, "#7fc4ff") + bT(150, 215, "2: go into the middle", "#fff", 13) + bT(150, 170, "2", "#fff", 15)),
  kFlare: () => caDia(caIn(bC(30, 165, 48) + bC(270, 165, 48) + bC(150, 285, 48)) + caP(50, 165, "A", caA) + caP(250, 165, "C", caC) + caP(150, 262, "B", caB) + bOk(150, 128, "") + bT(150, 160, "everyone else", "#fff", 14)),
  kMira: () => caDia([[95, "A", caA], [150, "B", caB], [205, "C", caC]].map(([x, t, c]) => bC(x, 137, 25, "#4d3a86", "#a07cff") + bC(x, 196, 25, "#4d3a86", "#a07cff") + caP(x, 137, t, c) + caP(x, 196, t, c)).join("") + bT(38, 122, "group 1", "#fff", 14) + bT(38, 222, "group 2", "#fff", 14)),
  kRafale: () => caDia(caIn([[68, 247, caA], [150, 290, caB], [232, 247, caC]].map(([x, y, c]) => `<path d="M${150 + (x - 150) * .35} ${50 + (y - 50) * .25}L${x} ${y}" stroke="${c}" stroke-width="30" opacity=".75"/>`).join("")) + [[112, 118, "T"], [150, 128, "T"], [188, 118, "T"], [84, 190, "A"], [150, 230, "B"], [216, 190, "C"]].map(([x, y, t]) => caP(x, y, t, t === "T" ? "#3d7fc4" : "#59647f")).join("")),
  kEyes: () => caDia([[258, 118], [86, 250]].map(([x, y]) => bC(x, y, 20, "#c0392b", "#fff") + bC(x, y, 7, "#fff")).join("") + bC(130, 150, 15, "#2f8f5b", "#b6f5d0") + drArrow(114, 146, 62, 130, "#b6f5d0") + bT(118, 188, "look where there", "#fff", 13) + bT(118, 205, "is nothing", "#fff", 13)),
  kMap: () => caFull("", [["A", -15, 21], ["A", -9, 15], ["A", -21, 15]].map(([t, x, y]) => caP(caU(x), caU(y), t, caA)).join("") + [[-15, -21], [-9, -15], [-21, -15], [15, -21], [9, -15], [21, -15]].map(([x, y]) => caP(caU(x), caU(y), "B", caB)).join("") + [[15, 21], [9, 15], [21, 15]].map(([x, y]) => caP(caU(x), caU(y), "C", caC)).join("") + caP(38, 137, "A", caA) + caP(38, 163, "A", caA) + caP(66, 150, "B", caB) + caP(262, 137, "C", caC) + caP(262, 163, "C", caC) + caP(234, 150, "B", caB)),
  kTile: () => baSvg([[120, 60], [60, 120], [120, 120], [180, 120], [240, 120], [120, 180], [120, 240]].map(([x, y]) => ftRect(x, y, 60, 60, "#24406b", "#7fa6e0")).join("") + ftRect(120, 120, 60, 60, "#4f79b8", "#fff") + caP(150, 90, "M", caA) + caP(90, 150, "D", caA) + caP(210, 150, "T", "#3d7fc4") + drArrow(194, 142, 166, 142, "#b6f5d0") + drArrow(166, 160, 194, 160, "#b6f5d0") + bT(236, 220, "out, then", "#fff", 14) + bT(236, 238, "back in", "#fff", 14) + bT(60, 220, "empty", "#fff", 13) + drArrow(74, 210, 128, 172, "#e8ecf5")),
  kCross: () => caFull(ftRect(caU(-15), 0, 101.25, 300, "url(#h)", "none") + ftRect(0, caU(-15), 300, 101.25, "url(#h)", "none"), [-1, 1].map((a) => [-1, 1].map((b) => bC(caU(21 * a), caU(16 * b), 9, "#2f8f5b", "#b6f5d0") + bC(caU(16 * a), caU(21 * b), 9, "#2f8f5b", "#b6f5d0")).join("")).join("")),
  kDonut: () => caFull(`<path fill-rule="evenodd" d="M15 150a135 135 0 1 0 270 0a135 135 0 1 0 -270 0ZM79.1 150a70.9 70.9 0 1 0 141.8 0a70.9 70.9 0 1 0 -141.8 0Z" fill="url(#h)"/>`, [[-15, -9], [-9, -15], [15, -9], [9, -15], [-15, 9], [-9, 15], [15, 9], [9, 15]].map(([x, y]) => bC(caU(x), caU(y), 9, "#2f8f5b", "#b6f5d0")).join("")),
  kSpin: () => caFull(ftRect(0, caU(-9), 300, 60.75, "url(#h)", "none") + `<g transform="rotate(45 150 150)" opacity=".6">` + ftRect(-50, caU(-9), 400, 60.75, "url(#h)", "none") + `</g><g opacity=".45">` + ftRect(caU(-9), 0, 60.75, 300, "url(#h)", "none") + `</g>`, `<path d="M176 98A58 58 0 0 1 208 150" fill="none" stroke="#e7c98a" stroke-width="5"/><path d="M200 146L216 146L208 160Z" fill="#e7c98a"/>` + bOk(caU(17), caU(-17)) + bOk(caU(-17), caU(17)) + bC(caU(33), caU(-16), 9, "#2f8f5b", "#b6f5d0") + bC(caU(-33), caU(16), 9, "#2f8f5b", "#b6f5d0") + [[-17, -17], [17, 17]].map(([x, y]) => bC(caU(x), caU(y), 13, "#8a2f2f", "#fff") + bT(caU(x), caU(y) + 4, "move", "#fff", 9)).join("")),
  kTurn: () => caFull(ftRect(caU(-9), 0, 60.75, 300, "url(#h)", "none"), [1, -1].map((k) => [[15, -3, "T", "#3d7fc4"], [15, -9, "T", "#3d7fc4"], [15, -15, "M", "#8a5a2f"], [10.6, -15, "D", "#8a5a2f"], [15, -21, "M", "#2f8f5b"], [21, -15, "D", "#2f8f5b"]].map(([x, y, t, c]) => bC(caU(x * k), caU(y * k), 9, c, "#fff") + bT(caU(x * k), caU(y * k) + 4, t, "#fff", 10)).join("")).join("") + bT(150, 30, "last line", "#fff", 13)),
  kPairs: () => caPlat([[199, 150], [100, 108], [100, 192]].map(([x, y]) => bC(x, y, 31, "#4d3a86", "#a07cff")).join(""), caP(187, 150, "T", caA) + caP(212, 150, "B", caB) + caP(109, 117, "D", caA) + caP(90, 100, "S1", caA) + caP(109, 183, "M", caA) + caP(90, 200, "S2", caA)),
  kSpread: () => caPlat([0, 90, 180, 270, 315, 225].map((d) => { const [x, y] = [145 + 220 * Math.sin(d * Math.PI / 180), 150 - 220 * Math.cos(d * Math.PI / 180)]; return `<path d="M145 150L${x} ${y}" stroke="#6a52b8" stroke-width="50" opacity=".55"/>`; }).join(""), caP(212, 150, "T", caA) + caP(145, 88, "B", caB) + caP(145, 212, "S2", caA) + caP(62, 150, "S1", caA) + caP(89, 94, "D", caA) + caP(89, 206, "M", caA)),
  kFront: () => baSvg(ftRect(45, 75, 200, 150, "#3a4560", "#8f9bb8") + `<path d="M45 150L255 29L255 271Z" fill="url(#h)"/>` + bC(45, 150, 20, "#6b3fa0", "#c9a4ff") + bOk(62, 98) + bOk(62, 202) + bT(150, 20, "front: go to the side", "#fff", 15)),
  kSides: () => baSvg(ftRect(45, 75, 200, 150, "#3a4560", "#8f9bb8") + `<path d="M45 150L255 29L255 0L45 0Z" fill="url(#h)"/><path d="M45 150L255 271L255 300L45 300Z" fill="url(#h)"/>` + bC(45, 150, 20, "#6b3fa0", "#c9a4ff") + bOk(125, 150) + bT(190, 146, "sides:", "#fff", 14) + bT(190, 164, "go in front", "#fff", 14)),
  kChase: () => caFull(`<path d="M99.4 99.4H200.6V200.6H99.4Z" fill="none" stroke="#ff9d5c" stroke-width="7"/>`, [[-15, 5], [-5, -15], [15, -5], [5, 15]].map(([x, y], i) => { const v = [[0, -1], [1, 0], [0, 1], [-1, 0]][i]; return drArrow(caU(x), caU(y), caU(x + v[0] * 7), caU(y + v[1] * 7), "#b6f5d0"); }).join("") + [[-15, -9], [9, -15], [15, 9], [-9, 15]].map(([x, y]) => bC(caU(x), caU(y), 9, "#3d7fc4", "#fff") + bT(caU(x), caU(y) + 4, "T", "#fff", 10)).join("") + bT(150, 42, "one full turn, clockwise", "#fff", 14)),
});

const CA_ROLES = (rows) => `<div class="tbl-wrap"><table class="hs-table ba-atk"><thead><tr><th>Role</th><th>Your spot</th></tr></thead><tbody>${rows.map(([a, b]) => `<tr><td><b>${a}</b></td><td>${b}</td></tr>`).join("")}</tbody></table></div>`;
const CA_PAGES = {
  prep: () => `<h3>What is it?</h3>
    <p><b>The Cloud of Darkness (Chaotic)</b>: a single boss, the <b>Cloud of Darkness</b>, with <b>24 players</b>. It is hard, because losing just one person can bring others down. To date, it is the only chaotic raid explained by the Conclave.</p>
    <h3>What you need</h3>
    <ul><li>A combat job at level <b>100</b> that you know well.</li><li>Gear of item level <b>710</b> at least. Above 735, it is synced down to 735: that is what the Conclave asks for.</li>
      <li>Having finished the Dawntrail main story, then spoken to the <b>wandering minstrel in Tuliyollal</b>.</li><li>Raid food.</li></ul>
    <p>Since patch 7.5, you can also go in unrestricted, with stronger gear. This guide explains the normal fight.</p>
    <h3>The teams</h3>
    <p>Three teams of 8: <b>A, B and C</b>. In each: 2 tanks, 2 healers, 2 melee and 2 ranged. A melee spot can be taken by another DPS. Ask for your <b>team</b> and your <b>number</b> (1 or 2) before starting: your spot in phase 2 depends on it.</p>
    <h3>How it goes</h3>
    ${baOrder(["<b>Phase 1</b>: a diamond-shaped room, one of the two series of attacks.", "<b>Phase 2</b>: fragile tiles and two platforms. The order of attacks never changes.", "<b>Phase 3</b>: like phase 1, with <b>the other series</b>. The boss kills everyone at about 11 min 07 s."])}
    <h3>To prepare on your hotbars</h3>
    ${baAtk([["Knockback immunity", "Arm's Length or Surecast. Useful in phases 1 and 3."], ["Tanks and physical ranged DPS", "Interject or Head Graze, to <b>interrupt</b> Flood of Darkness in phase 2."], ["Healers", "<b>Esuna</b>, against Doom: it kills in <b>5 seconds</b>. A bard can help their team.", 1]])}
    <p>Also show other players' <b>job icons</b>, in Character Configuration, Display Name Settings, General.</p>
    <h3>If you get hit or raised</h3>
    <ul><li>An avoidable attack lowers your damage. This penalty stacks.</li><li>After a raise, you are protected from almost everything for <b>5 seconds, as long as you use no action</b>. Just walk, and wait to be healed.</li><li>Healers: raise players from <b>other teams</b> too.</li></ul>`,
  dark: () => `<p>The fight starts in a large round room, with Blade of Darkness twice. Then a Deluge of Darkness turns it into a <b>diamond</b>, with the boss to the north. Phase 3 works the same way.</p>
    <h3>Blade of Darkness</h3>
    ${baFigs(["kHand", "A lowered hand: go under it"], ["kArms", "Arms crossed, purple blades: move away"])}
    <p>It uses it often. Getting hit gives damage over time. Melee and tanks often stay in the large circle <b>on purpose</b> to keep hitting: healers should know this.</p>
    <h3>The basic attacks</h3>
    ${baAtk([["Deluge of Darkness", "Very heavy damage on everyone, then a bleed. Mitigation. <b>It also changes the room.</b>"], ["The hits on the tank", "Each hit makes them take more. Swap at about <b>6 stacks</b>, and use mitigation from 2 or 3 stacks."]])}
    <h3>Grim Embrace</h3>
    ${baFigs(["kGrip", "A hand will go through you: change sides"])}
    ${baOrder(["It casts the attack <b>twice</b> and tethers 12 players each time. When it is your turn, look at the <b>crystal</b>.", "Crystal <b>in front of</b> the hand: you will have to <b>move forward</b>. Crystal <b>behind</b>: you will have to <b>move back</b>. Write it in your chat to remember.", "You have a countdown, different for each player. Before it ends, go <b>to the edge of the room</b>, away from others.", "You are slowed, then the hand appears: move forward or back right away."])}
    <p>If the hand touches someone, they get a <b>5-second Doom</b>. A healer can remove it.</p>
    <h3>The lasers</h3>
    <p>Four waves of small orbs appear at the edge of the room, and each fires a line. They go off <b>in the order they appear</b>. Find a spot the <b>first 2 waves</b> don't hit. Then step in where wave 1 just exploded, then where wave 2 exploded.</p>
    <p>During the lasers, it also casts <b>Aero IV, Death IV or Flare</b> (next page).</p>
    <h3>The two series</h3>
    ${baAtk([["Flare first", "Lasers and Flare, Unholy Darkness, Blade of Darkness, Endeath IV or Enaero IV, Break IV, Blade of Darkness with the stored attack, lasers, then Aero IV or Death IV."], ["Aero or Death first", "Lasers and Aero IV or Death IV, Endeath IV or Enaero IV, Rapid-sequence Particle Beam, lasers and Blade of Darkness with the stored attack, then Flare <b>without</b> Unholy Darkness."]])}
    <p>You get one series in phase 1 and the other in phase 3. The Grim Embrace countdowns keep running through all of it.</p>`,
  big: () => `<h3>Aero IV</h3>
    ${baFigs(["kWind", "Just behind the circle, facing a corner"])}
    <p>Aero IV: it pushes you away from the center, across half the room. Stand <b>just behind the central circle</b>, facing a <b>corner: west, south or east</b>.</p>
    <p><b>Inside the circle, you die.</b> Too far from the circle, or facing a flat side, <b>you fall</b>. Knockback immunity works too.</p>
    <h3>Death IV</h3>
    ${baFigs(["kDeath", "Start from a corner, then go into the middle"])}
    ${baOrder(["Death IV: go <b>to the end of a corner</b>, west, south or east: it pulls you towards the center.", "A circle explodes in the center. Touching it gives a 5-second Doom, and the closer you are, the more it hurts.", "Wait until you <b>take this damage</b>, then go into the middle: a ring hits everything else."])}
    <h3>Endeath IV and Enaero IV: the attack stored for later</h3>
    <p>If it casts <b>Enaero IV</b> or <b>Endeath IV</b>, nothing happens right away. The attack goes off <b>right after the next Blade of Darkness</b>. It is the best time for your knockback immunity.</p>
    <h3>Flare, then Unholy Darkness</h3>
    ${baFigs(["kFlare", "Flare: each in their team's corner"], ["kMira", "Holy: 6 small groups"])}
    ${baAtk([["Flare", "3 players are marked, one per team. <b>A to the west, B to the south, C to the east</b>, right at the end of the corner. Everyone else goes under the boss, to the north. Mitigation. If you can't reach your corner in time, jump off the edge: you die alone.", 1], ["Unholy Darkness", "Right after, each healer is marked: stack in groups of 4 on them. Group 1 to the north, group 2 to the south. <b>Never overlap two groups.</b> First heal the one who was alone for Flare.", 1]])}
    <p>Can't see your marker well? Jump on the spot when the Flares appear, to check whether it is you.</p>
    <h3>Rapid-sequence Particle Beam</h3>
    ${baFigs(["kRafale", "Three lines, tanks in front (T)"])}
    <p>Each team forms a line: <b>A to the south-west, B to the south, C to the south-east</b>. Four hits in a row. The <b>first 2 in the line</b> take much more: they are the tanks, with their mitigation. Healers: mitigation too. If a team has only one tank left, they stand in front with their <b>invulnerability</b>.</p>
    <h3>Break IV</h3>
    ${baFigs(["kEyes", "Look at neither the boss nor the two eyes"])}
    <p>Two eyes appear at the edge. Turn towards a side with <b>neither the boss nor an eye</b>. Otherwise you are petrified.</p>`,
  tiles: () => `<p>After another Deluge of Darkness, the floor disappears. What remains is <b>tiles</b> in the middle, one <b>platform</b> to the west and one to the east. Go to your spot <b>early</b>: be late, and you fall.</p>
    ${baFigs(["kMap", "At the start: 12 players on the tiles, 12 on the platforms"])}
    <p>On the tiles, you hit the <b>boss</b>. On a platform, you hit its <b>shadow</b> (Stygian Shadow): about 80% of that damage goes to the boss at the end of the phase. Tanks: <b>provoke right away</b>, the boss on the tiles, the shadow on a platform.</p>
    <h3>The rule of the tiles</h3>
    ${baFigs(["kTile", "A corner: melee, ranged, tank, and the middle tile empty"])}
    ${baAtk([["Only one player per tile", "With two, the tile breaks and <b>you both fall</b>.", 1], ["A tile wears out", "After a little over <b>40 seconds</b> with someone on it, it disappears. It warns you about 6 seconds before: that is enough. <b>Step off, then come back</b>.", 1], ["Never move backwards", "There may be someone behind you."]])}
    <h3>Who moves first?</h3>
    ${baOrder(["The <b>tank</b>", "The <b>melee</b>, or the DPS in melee spot 2", "The <b>caster</b>", "The <b>ranged</b>", "A healer lost on the tiles moves last"])}
    <h3>The atomos</h3>
    <p>Four atomos appear on the ring, on the diagonals. <b>Kill them fast</b> from range: they tether to a player, drain their HP and heal the boss. When dead, they leave a <b>purple circle</b>.</p>
    <h3>Did you die on the tiles?</h3>
    ${baOrder(["You are raised on a platform, at random to the west or east.", "Go around the ring to the purple circle <b>of your corner</b>.", "Walk into it, then <b>turn to aim</b> at an empty tile: you are teleported there."])}
    <p><b>Careful</b>: the ring becomes deadly after Dark Dominion, twice in the phase. See the page “Phase 2: the boss”.</p>
    <p>If someone is missing in a corner, a tank or DPS from a platform can take their spot the same way.</p>`,
  roles: () => `<p>These spots are from the <b>HealerOut</b> method used by the Conclave: all healers start on the platforms. <b>Other groups use other spots</b>: ask for the method before going in.</p>
    <h3>At the start</h3>
    ${CA_ROLES([["Team A, number 1s", "<b>West</b> platform"], ["Team A, number 2s", "<b>South-west</b> tiles (healer 2: west platform)"], ["Team B, number 1s", "<b>North-west</b> tiles (healer 1: west platform)"], ["Team B, number 2s", "<b>North-east</b> tiles (healer 2: east platform)"], ["Team C, number 1s", "<b>East</b> platform"], ["Team C, number 2s", "<b>South-east</b> tiles (healer 2: east platform)"]])}
    <h3>In a corner of tiles</h3>
    ${CA_ROLES([["Tank", "The tile leading to the middle of the side"], ["Melee", "The small tile sticking out to the north, or south"], ["Ranged", "The small tile sticking out to the west, or east"]])}
    <p>Leave the <b>middle tile of the corner</b> empty: it is used to refresh yours.</p>
    <h3>On a platform</h3>
    ${baFigs(["kPairs", "Pairs (west platform)"], ["kSpread", "Spread (west platform)"])}
    <p>T: tank, M: melee, D: ranged, S1 and S2: your healers, B: team B's healer. The tank keeps the shadow <b>in the middle, facing the boss</b>.</p>
    <p><b>East platform</b>: north and south don't change. Only west and east are swapped, because the shadow faces the other way.</p>
    <p>For pairs, the tank and DPS stand at the <b>edge of the shadow's circle</b>, and healers are right behind them.</p>
    ${baAtk([["Towers, 3 players each", "Tank, melee and ranged: <b>north</b> tower, or the <b>outer</b> one. The 3 healers: <b>south</b> tower, or the <b>inner</b> one."],
      ["Thorns to stretch", "Healer 1: tile side, north. Ranged: tile side, south. Healer 2: ring side, north. Healer B: ring side, south."],
      ["Diffusive-force Particle Beam", "On the platform: tank on the tile side to the north, melee on the tile side to the south, ranged on the ring side to the north, healer 1 on the ring side to the south. On the ring: healer B to the north, healer 2 to the south."]])}
    <p>The site <a href="https://wtfdig.info/71/chaotic" target="_blank" rel="noopener">wtfdig ↗</a> shows your exact spot: choose HealerOut, your team, your role and your number.</p>`,
  mechs: () => `<h3>Dark Dominion</h3>
    <p>Heavy damage and a bleed on everyone. <b>The outer ring becomes deadly</b> one second later: get back on your platform.</p>
    <p>The first time, it becomes safe again <b>about 3 seconds after the towers</b>. The second time, about 3 seconds after the end of <b>the Third Art of Darkness</b>. Don't go there before. The rest of the time, you can walk on it.</p>
    <h3>Particle Concentration: the towers</h3>
    ${baAtk([["On a platform", "2 towers of <b>3 players</b>."], ["On the tiles", "8 towers, for <b>1 or 2</b> players: count the small purple circles. Anyone can take a tower."], ["An empty tower", "It can <b>kill the whole raid</b>. 1 player is better than none.", 1]])}
    <p>If a tower is already on the tank's or melee's tile, the <b>ranged DPS</b> moves to the other tower.</p>
    <h3>Ghastly Gloom</h3>
    ${baFigs(["kCross", "Cross: in the small corner tiles"], ["kDonut", "Ring: close to the boss"])}
    <p>Look at the clouds around the boss: in a <b>cross</b> or a <b>circle</b>. The second time, it is always <b>the other shape</b>. It does it a <b>third time</b> after the chase: look closely at the clouds. On a platform: go onto the ring, near a diagonal, for the cross, and <b>right at the edge</b> on the tile side for the ring.</p>
    <h3>Wave Cannon</h3>
    ${baAtk([["Purple light", "<b>Spread out</b>, each at their spot. If people are dead, some get hit twice: a tank can use their invulnerability."], ["Yellow light", "<b>Stack</b> by corner and by platform, in a line, the <b>tank in front</b> with mitigation. On the tiles: the tank on the middle tile of the corner, DPS tight against it, <b>without stepping on it</b>."]])}
    <p>It does both during the phase, one at the start and the other at the end.</p>
    <h3>Swivel Cannon</h3>
    ${baFigs(["kSpin", "Clockwise: north-west and south-east move"], ["kTurn", "Clockwise: the spots at the end"])}
    <p>A very wide line goes <b>west and east</b>, then turns bit by bit, a quarter turn in all.</p>
    ${baAtk([["Clockwise (orange)", "The <b>north-west</b> corner goes north-east. The <b>south-east</b> corner goes south-west."], ["Counterclockwise (blue)", "The <b>north-east</b> corner goes north-west. The <b>south-west</b> corner goes south-east."]])}
    <p>Where everyone arrives, the <b>2 tanks</b> stand on the west or east side, once the line has moved away. The arriving <b>melee</b> goes to the middle of the corner, and the <b>ranged</b> right behind them. Don't stop before that: the last line, north to south, hits the 2 middle tiles and <b>half of the tiles next to them</b>.</p>
    <p>The <b>tanks on the tiles always move</b>. DPS in the other two corners stay <b>on their tile</b>, even if it wears out: moving would make those arriving fall.</p>
    <p><b>On a platform</b>, the first line covers it entirely: step out onto the <b>ring</b>, on the side the line is moving away from. Clockwise: to the <b>south</b> if you are west, to the <b>north</b> if you are east. Counter-clockwise: the reverse. Go back on the platform once the line has passed. Dodge the shadow's Beams first.</p>`,
  shadow: () => `<p>Each platform's shadow attacks while the boss does its own attacks. The two shadows don't always do the same thing: <b>watch yours</b>.</p>
    <h3>the Third Art of Darkness</h3>
    <p>It shows <b>3 signs</b>, then does the 3 attacks in that order. There are always 2 half-platform hits, and one pairs or spread.</p>
    ${baAtk([["An orb in one hand", "It hits <b>that side</b> of the platform. Go to the other side."], ["An orb in each hand", "<b>Pairs</b>: two by two, at your spots."], ["Its body glows", "<b>Spread</b>: each at their spot, a line goes towards every player."]])}
    <h3>Curse of Darkness</h3>
    <p>Each platform player gets a countdown, <b>different for everyone</b>. At zero, a long cone goes off <b>in front of you</b>. Turn in time so you hit <b>nobody</b>, on your platform or on the tiles. The poison it leaves is very strong.</p>
    <h3>Evil Seed, then the thorns</h3>
    ${baOrder(["8 players have a seed above their head: 2 per platform, 4 on the tiles, on the west and east sides. <b>Place it on the marker</b> closest to you, at the edge.", "On the tiles, a placed seed <b>counts as a player</b>: don't step on its tile. Don't walk into the thorns either.", "The thorns grab people. On a platform, the player <b>closest</b> to each seed is tethered. Go near yours.", "Once tethered, <b>move away fast</b> to break the tether. Only leave once the tether is there. Go <b>to the opposite side</b>: north to south, or south to north, <b>going around the thorns</b>."])}
    <p><b>On the tiles</b>, two corners are hit: 2 players of the same corner are tied together. Stay close before, then the <b>tank</b> moves away, or the melee if the tank is not tied. Tanks: start on the <b>middle tile of the corner</b>, as close to the DPS as possible. If you are not tied, make room: go to the tile <b>next to</b> the seed's, never on it. Sprint helps.</p>
    <h3>Flood of Darkness</h3>
    <p><b>To interrupt</b>, otherwise heavy damage on the whole raid. Platform tank or ranged: decide who does it.</p>
    <h3>The Beams</h3>
    ${baFigs(["kFront", "Front: go to the side"], ["kSides", "Sides: stay in front of it"])}
    <p>The shadow moves to the outer edge and does two attacks. <b>The name gives the order.</b></p>
    ${baAtk([["Core-lateral Phaser", "Front first, then the sides. Start <b>at a side</b>, then come back in front of it."], ["Lateral-core Phaser", "Sides first, then the front. Start <b>in front of it</b>, then go to a side."]])}
    <p class="muted small">When this raid came out, the two names were swapped in the game. It has been fixed since: beware of old guides.</p>
    <h3>Excruciate</h3>
    <p>Big circular hit on the platform's <b>tank</b>. Mitigation, and everyone else moves away.</p>`,
  swap: () => `<h3>The order of phase 2</h3>
    <p>It is always the same.</p>
    ${baOrder(["Dark Dominion", "The Third Art of Darkness, then the towers", "Ghastly Gloom: cross or ring", "Curse of Darkness: the first ones go off almost right away", "Seeds, Ghastly Gloom (the other shape), then thorns", "Flood of Darkness, <b>to interrupt</b>", "Wave Cannon: spread or stack", "Beams, then rotating Wave Cannon", "Excruciate", "<b>Looming Chaos: everyone changes places</b>", "Curse of Darkness", "Beams, then the towers", "Dark Dominion", "Feint Particle Beam, with the Third Art of Darkness: <b>always pairs</b>", "Ghastly Gloom", "Beams", "Wave Cannon: the other version", "Flood of Darkness, <b>to interrupt</b>", "Back to the starting room, then phase 3"])}
    <h3>Looming Chaos</h3>
    <p>Players are linked in pairs, and <b>swap places</b>. Before it, on a platform: tank and DPS on the <b>outer</b> side, healers on the <b>tile</b> side. On the tiles: stay in your corner, no need to line up.</p>
    ${baAtk([["Healers", "You land on <b>the other platform</b>, with the same spots mirrored."], ["Platform tank and DPS", "You land on a <b>tile</b>. Apply the rule of the tiles at once."], ["Tile tank and DPS", "You land on a tile <b>or</b> on a platform."], ["All tanks", "<b>Provoke right away</b>: enmity is reset."]])}
    <p>If people are dead, the swaps are unpredictable: look where you are, then go to a free spot.</p>
    <h3>Feint Particle Beam: the chase</h3>
    ${baFigs(["kChase", "T: the tanks at the start. The 4 targeted players go around the tiles"])}
    ${baOrder(["In each corner, one player is targeted: a circle with an arrow will follow them.", "<b>Is it you?</b> Leave <b>right away</b> and do <b>one full turn, clockwise</b>. No need to sprint: it is even advised against.", "<b>Is it a DPS from your corner, and you are the tank?</b> Take their tile once they have left, to clear the way.", "Before the chase, the <b>north-west tank</b> moves to the west side, and the <b>south-east tank</b> to the east side, right next to the corner. The other two tanks are already well placed."])}
    <p><b>Don't die on the way</b>: the chase then moves to another player.</p>
    <h3>Getting to phase 3</h3>
    <p>The boss should be at about <b>27% HP or less</b> to have a chance of winning. The room goes back to how it was at the start. Read “Phases 1 and 3” again: you will get the series of attacks you haven't seen yet.</p>`,
  loot: () => `<h3>Each win</h3>
    <ul><li>2 <b>Clouddark Demimateria I</b> and 1 <b>Clouddark Demimateria II</b>.</li><li>2 extra Clouddark Demimateria II for <b>each player winning for the first time</b>.</li>
      <li>One chest per team, with <b>2 gear coffers</b>. There is no weekly limit.</li></ul>
    <h3>Rare items</h3>
    <div class="tbl-wrap"><table class="hs-table ba-atk"><thead><tr><th>Item</th><th>Price at Uah'shepya</th></tr></thead><tbody>
      <tr><td><b>Shroud of Darkness</b> (mount)</td><td>99 Clouddark Demimateria I</td></tr><tr><td><b>Dais of Darkness</b> (mount)</td><td>75 Clouddark Demimateria II</td></tr><tr><td><b>A Half Times Two</b> (hairstyle)</td><td>49 Clouddark Demimateria II</td></tr><tr><td><b>Wisp of Darkness</b> (minion)</td><td>Only in the chest</td></tr>
      <tr><td>Gear: head, hands, feet</td><td>2 Clouddark Demimateria I</td></tr><tr><td>Gear: body, legs</td><td>3 Clouddark Demimateria I</td></tr></tbody></table></div>
    <p>Uah'shepya is in <b>Solution Nine</b>, near the Nexus Arcade. For 5 Clouddark Demimateria I, you can also get 1 Clouddark Demimateria II.</p>
    <h3>The temporary bonus</h3>
    <p>It appears <b>at random</b> on a data center and lasts a few hours, 12 at most. Rare items drop more often, and each team shares 8 extra Clouddark Demimateria I.</p>
    <h3>The challenge: minimum item level</h3>
    <p>With this option, all gear is synced down to item level <b>710</b>. It is much harder, but both mounts, the minion and the hairstyle are <b>guaranteed in every chest</b>. Best kept for a group that already knows the fight well.</p>
    <h3>The achievement</h3>
    <p>Winning gives <b>Cloud Strife</b>.</p>`,
};
