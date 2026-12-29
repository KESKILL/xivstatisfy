/* ---------- Guide de raid écrit pour l'appli : Tour fourchue de la Force (FTB) ----------
   Textes et schémas à nous, avec les outils de dessin de ba.js et drs.js. Faits recoupés : données du jeu (noms français,
   formes des attaques), guide du Conclave, Console Games Wiki, Materia Raiding (jobs de soutien). */
const FT_TABS = [["prep", "🎒 Before you go"], ["jobs", "🎭 Phantom jobs"], ["wall", "🧱 Demon Tablet"], ["halls", "🚪 Hallways"], ["trio", "✨ Dead Stars"], ["bridge", "🌉 Bridge"], ["dragon", "🐉 Dragon"], ["lock", "🔒 Rooms and lock"], ["mag", "🐂 Magitaur"]];

// Point à l'angle d (0 = nord, sens horaire) et à la distance r du centre
const ftP = (d, r) => [150 + r * Math.sin(d * Math.PI / 180), 150 - r * Math.cos(d * Math.PI / 180)];
const ftRect = (x, y, w, h, f, s = "none") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" stroke="${s}" stroke-width="2"/>`;
const ftLine = (d, a, b, c, w = 5) => { const [x, y] = ftP(d, a), [u, v] = ftP(d, b); return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}L${u.toFixed(1)} ${v.toFixed(1)}" stroke="${c}" stroke-width="${w}"/>`; };
// Salle de la Muraille : deux carrés l'un au-dessus de l'autre, le mur au milieu
const FT_WALL = ftRect(85, 12, 130, 276, BA_FLOOR, "#5b6a92"), ftWallBoss = ftRect(85, 138, 130, 24, "#d9b25f") + bT(150, 155, "Demon Tablet", "#1a1408", 13);
// Salle du Magitaure : 3 carrés tournés de 120° (0 = sud, 120 = nord-ouest, 240 = nord-est)
const ftSq = (rot, f) => `<rect x="109" y="191" width="82" height="82" fill="${f}" stroke="#8fa0c8" stroke-width="2" transform="rotate(${rot} 150 150)"/>`;
const ftMag = (out, sq) => bC(150, 150, 140, out, "#5b6a92") + [0, 120, 240].map((r, i) => ftSq(r, Array.isArray(sq) ? sq[i] : sq)).join("");
// o = décalage vers la droite du joueur qui regarde le boss ; la place 2 est la même dans les deux cas
const ftDag = (lines, o) => baSvg(ftMag("#1a2135", BA_FLOOR) + lines.map((d) => ftLine(d, 0, 138, "url(#h)", 24)).join("") + bBoss(150, 150)
  + [180, 300, 60].map((a) => [[o, "1", "#2f8f5b"], [17, "2", "#3d7fc4"]].map(([w, n, c]) => { const [x, y] = ftP(a - Math.atan2(w, 80) * 180 / Math.PI, Math.hypot(w, 80)); return bC(x, y, 10, c, "#fff") + bT(x, y + 4, n, "#fff", 12); }).join("")).join(""));
Object.assign(BA_FIG, {
  fNear: () => baSvg(FT_WALL + ftRect(85, 12, 130, 126, "url(#h)") + ftRect(85, 162, 130, 62, "url(#h)") + ftWallBoss + bT(150, 60, "beams") + bT(150, 198, "DANGER") + bOk(150, 258) + drArrow(232, 90, 232, 250) + bT(262, 170, "traverse", "#fff", 13)),
  fFar: () => baSvg(FT_WALL + ftRect(85, 12, 130, 126, "url(#h)") + ftWallBoss + bT(150, 60, "beams") + bOk(150, 182) + drArrow(110, 180, 110, 270) + drArrow(190, 180, 190, 270) + bT(150, 235, "pushes", "#fff", 13)),
  fTurn: () => baSvg(FT_WALL + ftRect(150, 12, 65, 126, "url(#h)") + ftRect(85, 162, 65, 126, "url(#h)") + ftWallBoss + bOk(182, 215) + bOk(118, 85) + `<path d="M252 185A60 60 0 0 0 252 115M244 126L252 113L262 124" stroke="#d9b25f" stroke-width="4" fill="none"/>` + bT(42, 90, "on your right", "#fff", 12) + bT(42, 106, "facing the wall", "#fff", 12) + bT(252, 218, "on your right", "#fff", 12)),
  fComet: () => baSvg(FT_WALL + bC(150, 32, 17, "#e08a3c") + bT(150, 36, "big", "#1a1408", 11) + bOk(107, 32, "M") + bOk(193, 32, "M") + ftWallBoss + bC(107, 116, 13, "#3d7fc4", "#fff") + bT(107, 121, "P", "#fff", 13) + drArrow(107, 131, 107, 215, "#7fc4ff") + bC(193, 270, 13, "#3d7fc4", "#fff") + bT(193, 275, "P", "#fff", 13) + drArrow(193, 255, 193, 205, "#7fc4ff") + bOk(135, 255) + bT(42, 28, "M: meteor,", "#fff", 12) + bT(42, 44, "right at the edge", "#fff", 12) + bT(42, 112, "P: stack,", "#fff", 12) + bT(42, 128, "near the wall", "#fff", 12) + bT(257, 262, "P: stack,", "#fff", 12) + bT(257, 278, "at the edge", "#fff", 12)),
  fCones: () => { const [a, b] = ftP(-60, 72), [c, d] = ftP(60, 72); return baSvg(`<clipPath id="c"><circle cx="150" cy="150" r="134"/></clipPath>` + baArena + `<g clip-path="url(#c)">` + drWedge(60, 180, 300, "url(#h)", a, b) + drWedge(180, 300, 300, "url(#h)", c, d) + `</g>` + bBoss(a, b, "1") + bBoss(c, d, "2") + bC(150, 150, 19, "#8f9bb8") + bT(150, 155, "3", "#1a1408", 12) + bOk(150, 45) + bT(150, 230, "DANGER")); },
  fSnow: () => baSvg(baArena + bBoss(150, 150) + bC(150, 38, 22, "#e8ecf5", "#fff") + bT(150, 42, "orb", "#1a1408", 11) + `<path d="M150 60V262" stroke="#7fc4ff" stroke-width="4" stroke-dasharray="8 6"/>` + bBoss(150, 150) + bOk(150, 268, "Tethered") + bC(120, 272, 9, "#3d7fc4", "#fff") + bC(180, 272, 9, "#3d7fc4", "#fff") + drArrow(175, 170, 210, 235) + drArrow(125, 170, 90, 235) + bT(228, 175, "the tether goes", "#fff", 11) + bT(228, 190, "through the boss", "#fff", 11)),
  fTower: () => baSvg(bC(150, 20, 250, BA_FLOOR, "#ff8a80") + bBoss(150, 45) + drWedge(194, 220, 118, "url(#h)", 150, 160) + drWedge(140, 166, 118, "url(#h)", 150, 160) + bC(150, 160, 30, "#5b2a2f", "#ff8a80") + bOk(150, 160, "Tank") + bOk(101, 232, "DPS") + bOk(199, 232, "Healer") + bT(212, 158, "the tower", "#fff", 13) + bT(150, 100, "the other tanks", "#fff", 13)),
  fPizza: () => baSvg(baArena + [0, 120, 240].map((a) => drWedge(a, a + 60)).join("") + [0, 60, 120].map((a) => ftLine(a, -135, 135, "#5b6a92", 2)).join("") + bC(150, 150, 52) + bBoss(150, 150) + [90, 210, 330].map((a) => bOk(...ftP(a, 98), "1")).join("") + [30, 150, 270].map((a) => { const [x, y] = ftP(a, 98); return bC(x, y, 14, "#3d7fc4", "#fff") + bT(x, y + 5, "2", "#fff", 12); }).join("")),
  fWater: () => baSvg(bT(150, 32, "Once frozen:", "#fff", 15) + bC(80, 100, 48) + bC(80, 100, 17, "#3d7fc4", "#cfe9ff") + bT(80, 172, "single: circle", "#fff", 13) + `<path d="M208 52H232V88H268V112H232V148H208V112H172V88H208Z" fill="url(#h)"/>` + bC(220, 100, 17, "#3d7fc4", "#cfe9ff") + `<path d="M220 88V112M208 100H232" stroke="#fff" stroke-width="4"/>` + bT(220, 172, "spiked: cross", "#fff", 13) + bC(150, 230, 30, "#1f4a3a", "#b6f5d0") + bT(150, 236, "4", "#fff", 18) + bT(150, 282, "geyser: tower for 4 players", "#fff", 13)),
  fIce: () => baSvg(baArena + [105, 195].map((y) => [60, 120, 180, 240].map((x) => bC(x, y, 21, "#2b5f94", "#7fc4ff")).join("")).join("") + bC(180, 105, 21, "#e8ecf5", "#fff") + bT(180, 109, "ice", "#1a1408", 11) + bC(240, 195, 21, "#e8ecf5", "#fff") + bT(240, 199, "ice", "#1a1408", 11) + bBoss(150, 150) + bOk(268, 142, "1") + drArrow(266, 160, 254, 178, "#b6f5d0") + bC(228, 224, 12, "#2f8f5b", "#b6f5d0") + bT(228, 229, "2", "#fff", 12) + bT(120, 245, "the ice near the edge", "#fff", 11) + bT(120, 259, "shows the side", "#fff", 11)),
  fRooms: () => baSvg(ftRect(105, 105, 90, 90, "#1f2840", "#d9b25f") + bT(150, 155, "Lock") + [[52, 50, "Earthen Brickman", "heavy poison"], [248, 50, "Knight", "invulnerable"], [45, 150, "Berserker", "knell"], [255, 150, "3 bats", "dodge"], [52, 250, "Wraith", "start here"], [248, 250, "Weapon", "thief"]].map(([x, y, n, t]) => ftRect(x - 46 + (x === 45 ? 3 : x === 255 ? -3 : 0), y - 30, 92, 60, BA_FLOOR, "#5b6a92") + bT(x + (x === 45 ? 3 : x === 255 ? -3 : 0), y - 3, n, "#fff", n.length > 12 ? 10.5 : 14) + bT(x + (x === 45 ? 3 : x === 255 ? -3 : 0), y + 15, t, "#d9b25f", 11)).join("") + bT(150, 24, "North", "#8f9bb8", 12)),
  fAxe: () => baSvg(ftMag("url(#h)", BA_FLOOR) + bC(150, 150, 82) + bBoss(150, 150) + [180, 300, 60].map((a) => bOk(...ftP(a, 106))).join("") + bT(150, 118, "DANGER")),
  fLance: () => baSvg(bC(150, 150, 140, BA_FLOOR, "#5b6a92") + `<path fill-rule="evenodd" d="M150 10A140 140 0 1 1 149.9 10ZM150 98A52 52 0 1 0 150.1 98Z" fill="url(#h)"/>` + [0, 120, 240].map((r) => ftSq(r, "url(#h)")).join("") + bBoss(150, 150) + [0, 120, 240].map((a) => bOk(...ftP(a, 36), "")).join("") + bT(...ftP(0, 100), "DANGER") + bT(150, 240, "DANGER")),
  fZones: () => baSvg(ftMag("#3a2f1f", BA_FLOOR) + bBoss(150, 150) + bT(150, 240, "zone 1", "#fff", 14) + bT(ftP(300, 82)[0], ftP(300, 82)[1] + 5, "zone 2", "#fff", 14) + bT(ftP(60, 82)[0], ftP(60, 82)[1] + 5, "zone 3", "#fff", 14) + bT(150, 50, "zone 4:", "#e7c98a", 14) + bT(150, 67, "everything else", "#e7c98a", 13)),
  fRune: () => { const [x, y] = ftP(0, 118); return baSvg(ftMag("url(#h)", BA_FLOOR) + bC(x, y, 26, "#7b4fc4", "#fff") + bT(x, y + 5, "Big one", "#fff", 11) + bBoss(150, 150) + [180, 300, 60].map((a) => bOk(...ftP(a, 82))).join("") + bT(222, 45, "the outside", "#fff", 12) + bT(222, 59, "explodes", "#fff", 12)); },
  fHoly: () => baSvg(ftMag("#1a2135", BA_FLOOR) + bBoss(150, 150) + [[60, 1], [180, 2], [300, 3]].map(([a, n]) => { const [x, y] = ftP(a, 78); return bC(x, y, 17, "#3d7fc4", "#fff") + bT(x, y + 6, n, "#fff", 17); }).join("") + [60, 180, 300].map((a) => bOk(...ftP(a, 131), "")).join("") + bT(150, 60, "go out from behind", "#fff", 13)),
  fDagA: () => ftDag([0, 120, 240], 38),
  fDagB: () => ftDag([60, 180, 300], -29),
});

const FT_JOB = (j, n, q) => `<tr><td><b>${j}</b></td><td>${n}</td><td>${q}</td></tr>`;
const FT_JOBS = (rows) => `<div class="tbl-wrap"><table class="hs-table dr-role"><thead><tr><th>Phantom job</th><th>How many</th><th>What it does here</th></tr></thead><tbody>${rows.map((r) => FT_JOB(...r)).join("")}</tbody></table></div>`;
const FT_PAGES = {
  prep: () => `<h3>What is it?</h3>
    <p>The hard raid of South Horn, in Occult Crescent: four bosses, with trapped corridors in between. <b>24 to 48 players</b> go in, and a run can last up to 4 hours. This is <b>Savage</b>-level content: go with an organized group.</p>
    <p class="muted small">This guide only covers the Forked Tower: <b>Blood</b>. The Forked Tower: <b>Magic</b>, in North Horn, is another raid: its extreme version has its own guide.</p>
    <h3>What you need</h3>
    <ul><li>A combat job at level 100 and <b>knowledge level 20</b>.</li><li>Having finished the quest “Past and Crescent”.</li>
      <li>Some <b>Sanguine Ciphers</b>, sold by the expedition's antiquarian on the island. One is enough to enter; the Conclave advises having 4 per evening.</li>
      <li>A phantom job useful to the raid, at maximum level (next page). The Conclave asks for at least 4 mastered.</li><li>Raid food.</li></ul>
    <h3>Entering the tower</h3>
    ${baOrder(["Wait for the <b>Auroral Mirages</b> weather. On a brand new island, it comes after about 5 minutes, and only lasts 5 minutes.", "Go to the <b>Solitary Pavilion</b>, in the center of the map.", "Touch a <b>Cipher Reliquary</b> and offer a cipher. You must have the <b>Right of Entry: The Forked Tower</b> buff: without it, you stay outside.", "Stay on the platform. <b>24 players</b> must have offered a cipher. More than 48 candidates? It is drawn at random, and offering several ciphers helps. Not picked? You get them back.", "In the first room, choose your job and your phantom job. <b>Once you leave this room, you can't change them.</b>"])}
    <h3>Getting raised</h3>
    <p>Normal raises don't work. What remains: <b>Reanimate</b> (Phantom Chemist), <b>Occult Raise</b> (Phantom White Mage) and <b>a healer's level 3 limit break</b>.</p>
    <p>You can be raised <b>3 times in the whole raid</b>. After that, if you die, it is over for you.</p>
    <p>Everyone is dead? <b>Don't accept the return to camp</b>: often, a player kept in reserve can raise the group. Wait for instructions.</p>
    <h3>The mistake counter</h3>
    <p>Each avoidable attack gives <b>Thrice-come Ruin</b>. It stays until the end of the fight. <b>On the 3rd, you die.</b></p>
    <h3>The traps</h3>
    <p>They are invisible, in the areas <b>between bosses</b>. Only the thief walks in front. The ranger blows them up from afar, on command.</p>
    ${baAtk([["Normal trap", "Kills whoever steps on it and those very close.", 1], ["Mega trap", "Massive explosion: it can kill the whole raid. Move far away before it is triggered.", 1]])}
    <p class="muted small">The Conclave sometimes lets a tank trigger a trap with their invulnerability. Console Games Wiki says this no longer protects since patch 7.55.</p>
    <h3>The order of the raid</h3>
    ${baOrder(["<b>Demon Tablet</b>", "Trapped corridors, the raid split in two", "<b>Dead Stars</b>", "Bridge, the raid split in two", "<b>Marble Dragon</b>", "Six rooms, then the lock", "<b>Magitaur</b>"])}
    <p>There are 6 teams of 8: <b>A, B, C</b> and <b>1, 2, 3</b>. Remember yours well: it decides your spot everywhere.</p>`,
  jobs: () => `<p>Without certain phantom jobs, the raid is <b>impossible</b>. Your leader hands out roles before entry: tell them what you have.</p>
    <h3>Required</h3>
    ${FT_JOBS([["Thief", "2", "Trap Detection, locked doors, and Pilfer Weapon on the Guardian Weapon."], ["Geomancer", "2", "Suspend, to walk on the electrified floor and open the way."],
      ["Time Mage", "2", "Occult Dispel: Arch Demon, Arabesque, Scarab Beetles and Guardian Knight. Occult Slowga on the monsters."], ["Bard", "2, or 1 per team", "Romeo's Ballad, to freeze the bridge idols."], ["Berserker", "at least 1", "Rage, against the Magitaur's control unit."]])}
    <p>Groups of two means one for each half of the raid (A/B/C and 1/2/3).</p>
    <h3>Very useful</h3>
    ${FT_JOBS([["Chemist or White Mage", "1 per team", "Raising the dead."], ["Paladin", "1 per team", "Phantom Guard and Pledge, against the biggest hits. Pray at each knowledge crystal."], ["Ranger", "2", "Occult Falcon, to blow up traps from afar."],
      ["Samurai, Cannoneer, Oracle", "1 of each", "Iainuki, the cannon shot and Ordained Punishment can kill outright: you need them for the Guardian Berserker."], ["Cannoneer or Dancer", "1", "Silver Cannon or Limbs of Lead: the boss hits softer and takes more damage. The two don't stack."], ["Mystic Knight", "1", "Blazing Spellblade: the boss takes more damage."]])}
    <p>No specific role? <b>Samurai</b> is simple and deals a lot of damage. Its Shirahadori action also protects from one big physical hit.</p>
    <h3>Never do this</h3>
    <ul><li><b>Occult Toad on the bridge idols</b>: the whole raid dies.</li><li>Blowing up a trap without the leader's go-ahead.</li><li>A big area attack near a bridge barrier: you wake up the monsters behind it.</li></ul>
    <p class="muted small">Each group has its rules. The Conclave, for example, refuses Phantom Monks, Necromancers and Freelancers.</p>`,
  wall: () => `<p>A wall that cuts the room in two. When it flies up, you can pass under it. <b>You can fall off the edge</b>, and <b>staying under the wall when it lands kills</b>.</p>
    <p class="muted small">Its weakness: lightning.</p>
    <h3>The two words to remember</h3>
    ${baFigs(["fNear", "Dangers Near: cross, then go far from the wall"], ["fFar", "Expulsion: cross, then stay near the wall"], ["fTurn", "Rotate Left: go right, facing the wall"])}
    <p><b>Dangers Near</b>: it hits around itself, so go <b>far</b>. <b>Expulsion</b>: it pushes you back, so stay <b>close to it, but not under it</b>. These two words come back in almost all its attacks. Knockback immunity works on “expulsion”.</p>
    ${baAtk([["Demonic Dark II", "Very heavy damage on everyone. Mitigation and healing."], ["Occult Chisel", "Big hit on the first 3 tanks. Stay away from the group."],
      ["Ray of Dangers Near / Expulsion Afar", "Rays will hit a whole half of the room. Pass under the wall, then apply “near” or “expulsion”. It does it again right away: go back to the other side.", 1],
      ["Demonograph of Dangers Near / Expulsion Afar", "Same, with 3 towers on each side. <b>Half the raid passes under the wall</b> while it is in the air (A, B and C with the Conclave). When the wall has landed, step into your team's tower: <b>at least 4 players</b> per tower."],
      ["Rotate Left / Right", "Go to the side <b>opposite</b> the one announced, looking at the wall. There are two in a row: after the first, go <b>behind</b> it for the second. It always ends up facing <b>north</b> and hits everything in front: so everyone finishes in the <b>south</b>.", 1],
      ["Summon (demons)", "Three monsters on each side: each team kills its own. The time mage removes the <b>Arch Demon</b>'s protection right away with Occult Dispel. Too slow, and they slaughter the group."],
      ["Magi Apocalypse", "Time is up: everyone dies.", 1]])}
    <h3>Portentous Cometeor</h3>
    ${baFigs(["fComet", "Meteors at the edge, on the big meteor's side"])}
    <p>First, dodge “near” or “expulsion” as usual. <b>Only hug the wall once it has landed.</b></p>
    <ul><li><b>Meteor on you</b> (8 players): go to the big meteor's side and stand <b>right at the edge</b>. If it is “expulsion”, let it push you to the edge: no knockback immunity. Once your meteor is placed, sprint to a stack player to get back to the other side.</li>
      <li><b>Stack marker</b> (4 players): it has arrows and makes <b>the whole group fly</b> in their direction. Point them at the wall. On the meteor side, stand near the wall <b>after it lands</b>. On the safe side, stand at the edge.</li>
      <li><b>Nothing on you</b>: go to the side <b>without</b> a big meteor and share. Split between the two markers.</li></ul>
    <h3>Erase Gravity</h3>
    <p>Statues and 6 towers appear on one side only: 3 on the ground and <b>3 in the air</b>.</p>
    ${baOrder(["Go to the tower side and dodge “near” or “expulsion”.", "Half the raid stands against a statue to fly up. With the Conclave, it is A, B and C.", "Step into your team's tower, on the ground or in the air.", "The statues fall back in big circles: rush to the <b>corner without a statue</b>."])}
    <details class="mkt-more"><summary>Order of attacks</summary>${baOrder(["Dark II, Ray twice", "Occult Chisel, Demonograph and its towers", "Rotation twice, Cometeor", "Rotation twice, Summon of the demons", "Statues and Erase Gravity", "Rotation twice, Cometeor, Ray, Occult Chisel, Dark II", "End of History: everyone dies"])}</details>`,
  halls: () => `<p>The raid splits in two: A/B/C on one side, 1/2/3 on the other. Both paths are the same. <b>The side changes between groups</b>: wait for the call before leaving.</p>
    <h3>How to move forward</h3>
    ${baOrder(["The <b>thief</b> goes first and reveals the traps. Everyone stays behind them.", "The <b>tank</b> hits first. Give them time.", "The <b>time mage</b> slows the monsters: you have more time to dodge.", "The <b>geomancer</b> uses Suspend to cross the two electrified floors and open the way.", "The <b>thief</b> crosses a timed room alone, then opens the treasure door.", "At the exit teleporter, <b>don't touch it</b> before the call: it is a one-way trip."])}
    <h3>The monsters</h3>
    <p>Their ground attacks <b>kill in one hit</b>. Dodge first, hit after.</p>
    ${baAtk([["Manticore: Right / Left Hammer", "It hits the half it announces, <b>then the other half right after</b>. Change sides in between. The tank turns it facing the group, or with its back to the group.", 1],
      ["Scarab Beetle: Rhino Guard", "It dodges almost everything: the time mage uses Occult Dispel."], ["Green orbs", "They wander around. Entering their circle means 1 minute of <b>silence</b> that can't be removed."]])}
    <p>Actions that kill outright work on these monsters (Iainuki, cannon shot, Ordained Punishment). The Conclave forbids <b>Rage</b> to berserkers here and on the bridge.</p>
    <p class="muted small">There are hidden chests. Some groups skip them to save time.</p>`,
  trio: () => `<p>Three bosses: <b>Phobos</b>, <b>Nereid</b> and <b>Triton</b>. In turn, one goes to the center while the other two transform. The edge kills.</p>
    <p class="muted small">Weaknesses according to the Conclave: lightning for Phobos (green), ice for Triton (red), fire for Nereid (purple). Console Games Wiki instead suggests holy attacks on all three.</p>
    <h3>What comes back all the time</h3>
    ${baFigs(["fCones", "End-of-phase cones: behind, between the two bosses"])}
    ${baAtk([["the Decisive Battle", "Three huge circles: <b>only take one</b>, or you die. You are then tethered to a boss, the <b>only one you can hit</b>. Look at your tether: it isn't always the boss you expected.", 1],
      ["Slice 'n' Dice", "Large cone on the tank: don't stay next to them."], ["Firestrike", "A line on a player: everyone goes in to share it."],
      ["Slice 'n' Strike", "Both together. Looking at the center, the <b>tank on the left, the group on the right</b>."], ["Delta Attack", "Three very strong hits on everyone. Stack to be healed."],
      ["Fire III, Blizzard or Bio", "At the end of each phase, two bosses fire a very large cone towards the center. Go <b>between the two, towards the edge</b>. Caught in both: 2 mistakes."]])}
    <p><b>Tanks</b>: pick your boss up again at each phase end, when the tethers come back.</p>
    <h3>1. Phobos and the slimes</h3>
    <p>Primordial Chaos gives you <b>1 to 3 stacks</b>, red or blue. You must remove them before the end.</p>
    ${baOrder(["Look at your color and your number.", "Watch where the slimes will jump: 4 jumps each, in the 4 diagonals. The order is shown beforehand.", "Get hit by the slime <b>of the other color</b>, as many times as you have stacks. Example: 2 blue, so 2 jumps from the <b>red</b> slime.", "At zero? Don't touch any more. On the last jump, half the room is always safe."])}
    ${baAtk([["Both slimes at once", "Never get hit by both at the same time.", 1], ["Noxious Nova", "If you have a single stack left, you die, even when invulnerable.", 1]])}
    <p>Dead at that moment? Only accept a raise <b>after the cones</b>.</p>
    <h3>2. Nereid and the snowballs</h3>
    ${baFigs(["fSnow", "Tethered: get pushed to the side facing your ball"])}
    ${baAtk([["Snowball Flight", "Each ball rolls 3 times in a line. A, B and C take the north ball; 1, 2 and 3 the south one. One team per line, <b>at least 4 players, a tank in front</b>. A and 1 take the first line, B and 2 the second, C and 3 the third. <b>Only take one</b>: the next would kill you.", 1],
      ["Chilling Collision", "Everyone is pushed back from the center. <b>Tethered</b>: position yourself to go to the side opposite your ball, the tether must pass through the boss. The others split between the two tethered players. Stand <b>right at the edge</b>: a little too far in, and it is death.", 1],
      ["Breaking the balls", "They are invincible until then. After that, kill <b>both</b> before their cast ends. One failed line makes this impossible.", 1]])}
    <h3>3. Triton and the fireballs</h3>
    ${baFigs(["fTower", "Around the tower, looking at the center"])}
    <p>Arrows on the ground turn, then stop: the tower is there. There is one for A/B/C and one for 1/2/3.</p>
    ${baOrder(["A tank in the tower takes <b>3 huge hits</b>: mitigation on the first, invulnerability or Pledge for the next ones.", "At each hit, one cone goes to a DPS and another to a healer. DPS on the left, healers on the right. The other tanks stay towards the center.", "Everyone stacks on the DPS and <b>turns clockwise</b>: 3 circles fall under your feet. Stay stacked to share a line.", "Back in place for 3 new hits, with another tank if needed.", "Kill both fireballs before their cast ends. Yours died first? Don't get too close to the other, its cones would target you."])}
    <p class="muted small">This is the Conclave's setup. Some American groups put healers on each side of the tower.</p>
    <h3>4. All three together</h3>
    ${baFigs(["fPizza", "Collateral Damage: 3 slices, then the 3 others"])}
    <p><b>Six-handed Fistfight</b>: they merge in the center with a big hit on everyone. Don't step into the middle ring any more. One team per slice: dodge the 2 waves of cones, then <b>spread inside your slice</b>, because everyone gets a small circle. With the Conclave: DPS on the left, tanks and healers on the right. It happens once more, then Fusion Burst kills everyone.</p>
    <details class="mkt-more"><summary>Order of attacks</summary>${baOrder(["Decisive Battle, Slice 'n' Dice", "<b>Phobos</b>: stacks, slimes, Noxious Nova, cones", "Delta Attack, Firestrike", "<b>Nereid</b>: snowballs, Chilling Collision, cones", "Delta Attack, Slice 'n' Strike", "<b>Triton</b>: towers, circles, towers, cones", "<b>Fusion</b>: Collateral Damage twice, then Fusion Burst"])}</details>`,
  bridge: () => `<p>Two bridges side by side, half the raid on each. Each side needs a <b>bard</b>, a <b>geomancer</b> and if possible a <b>time mage</b>.</p>
    <h3>All the way along</h3>
    ${baAtk([["The fire behind you", "It burns but doesn't kill right away. <b>Don't run ahead of the group</b> to escape it: the traps do kill."],
      ["Magi Lance", "Lines to share, in parts 1, 2 and 4. Everyone <b>on the same line, a tank in front</b>. The one in front must make way for the next tank: order A/1, B/2, C/3.", 1]])}
    <h3>Part 1</h3>
    <p>A bhoot and two bogies. Interrupt the bhoot's <b>Paralyze III</b>. Then break the barrier, <b>with no big area attack</b>: an Arabesque waits right behind. Move at the same pace as the other bridge.</p>
    <h3>Part 2</h3>
    ${baAtk([["Dense Darkness, then Diffuse Darkness", "The Arabesque buffs itself. The time mage removes that buff with Occult Dispel <b>right away</b>, or the next hit kills the whole bridge.", 1]])}
    <p>There is a normal trap right in front of the barrier.</p>
    <h3>Part 3</h3>
    ${baOrder(["Six <b>idols</b> appear. Wait until they have <b>all</b> started Ancient Aero III. At that moment, and not before, the bard casts <b>Romeo's Ballad</b>, from the outer edge of the bridge.", "Two normal traps right behind them.", "The geomancer on the <b>right</b> bridge uses Suspend and activates the terminal: the left bridge completes itself.", "A bhoot and two bogies, with a <b>mega trap in the middle</b> and a normal trap on one side.", "The geomancer on the <b>left</b> bridge does the same for the right bridge."])}
    <p><b>Never Occult Toad on the idols</b>: when it ends, they launch their attack and the whole raid dies.</p>
    <h3>Part 4: Progenitrix and Progenitor</h3>
    <p>The path splits in two: one side hides a normal trap, the other a <b>mega trap</b>. Wait for the leader to say where to go. Another mega trap hides in the fight's room.</p>
    ${baAtk([["Close Call to Detonate (blue tether)", "<b>Pull</b> the two bosses apart until the tether disappears."], ["Far Cry to Detonate (green tether)", "<b>Bring them closer</b> until the tether disappears."],
      ["Bombshell Drop", "Two bombs per boss move towards it. The tank moves the boss away, the group stays and kills the bombs."], ["Punishing Pounce", "Big hit to share: stack up."],
      ["The end", "Both must die <b>within 12 seconds</b> of each other, or everyone dies.", 1]])}`,
  dragon: () => `<p>A large round room, with an edge that kills. Everything revolves around <b>freezing water</b>. You need <b>6 tanks</b> ready, one per team. Its weakness: fire.</p>
    ${baFigs(["fWater", "What each puddle becomes"], ["fIce", "Imitation Icicle: 1, then 2"])}
    <p>A puddle of water is <b>harmless</b> until it is frozen. When ice touches it, it freezes, then explodes, and can freeze the next ones.</p>
    ${baAtk([["Imitation Star", "Heavy damage on everyone, with a bleed. Mitigation and healing."], ["Dread Deluge", "Big hit on the <b>6 tanks</b>, with damage over time. Mitigation, even with an invulnerability."],
      ["Draconiform Motion", "It turns to a random player, then breathes a cone <b>in front and behind</b>. Everyone south (or north), tanks opposite, then get out <b>to the side as soon as the cast starts</b>.", 1]])}
    <h3>Imitation Icicle</h3>
    <p>8 puddles on two lines and 2 ice blocks: one near the middle, <b>one near the edge</b>. First dodge Draconiform Motion, going out on the side of the ice at the edge. Stand a little away from it. As soon as its circle has exploded, <b>sprint to that spot</b>: the other explosions pass beside it.</p>
    <h3>Frigid Twister</h3>
    <p>6 puddles north and south, one spiked in the center, and two tornadoes that turn. Draconiform Motion comes first again. Then look at <b>the first puddle</b> the tornadoes will touch:</p>
    <ul><li><b>Spiked (cross)</b>: wait east or west, then go where the cross just exploded.</li><li><b>Plain (circle)</b>: wait in a corner, on a spiked puddle, then follow the edge to the east or west.</li></ul>
    <p>Both sides work. Take yours, or the one the leader calls.</p>
    <h3>The golems</h3>
    ${baOrder(["6 golems: <b>each team keeps its own in place</b>. Too close to each other, they take almost no damage.", "7 puddles: one spiked in the center and 6 geysers.", "The dragon dives in a line and freezes the center and <b>2 towers</b>. Wait next to one, then step in: <b>4 players per tower</b>.", "The central cross then freezes the <b>4 other towers</b>. Take the closest one.", "It happens once more, with other spots. According to the Conclave, only if the golems didn't die fast enough."])}
    <p>Only step into a tower <b>after the freeze</b>, or you take a mistake. A golem still alive at the end hits enormously harder: tank invulnerability.</p>
    <h3>The sprites</h3>
    <p>Six sprites walk towards the dragon, one per team. Kill them <b>before they reach it</b>: a single one is enough for Lifeless Legacy to kill everyone. The bard can freeze them with Romeo's Ballad when they are close.</p>
    <h3>Icicle with bubbles</h3>
    ${baAtk([["Wicked Water", "12 players get a bubble that <b>slows</b> them. Dodge as usual, sprinting. Then <b>get hit on purpose by the last ice circle</b>: it puts you in a gaol and saves you. Without it, you suffocate.", 1], ["No bubble", "Dodge everything, then <b>quickly break the gaols</b> to free the others."]])}
    <h3>Tornadoes with towers</h3>
    ${baOrder(["Dodge Draconiform Motion.", "Move away from the puddles the tornadoes will touch first.", "After the first circles, each team takes <b>its tower</b>.", "Get out on the side opposite the tornadoes, all together, for the next Motion.", "A second wave follows <b>right away</b>, with the towers turned a quarter. Teams B and 2 must then shift: often B to the east and 2 to the west."])}
    <details class="mkt-more"><summary>Order of attacks</summary>${baOrder(["Imitation Star, Draconiform Motion", "Icicle with Motion, Dread Deluge", "Tornadoes with Motion, Dread Deluge", "Golems and towers twice", "Sprites, Lifeless Legacy", "Icicle with bubbles, Imitation Star", "Tornadoes with towers, twice", "Imitation Star, Dread Deluge", "Lifeless Legacy: everyone dies"])}</details>`,
  lock: () => `<p>A small group of monsters, then six rooms around the lock. In that group, actions that kill outright don't work on the <b>petroglyph</b>. There are <b>many traps</b>: stay behind the thief, even after opening.</p>
    ${baFigs(["fRooms", "Who goes in which room"])}
    <h3>The six rooms</h3>
    ${baAtk([["Southwest: Guardian Wraith", "<b>Scream</b>: huge circle around it, move away. If hit, you can't move any more, and <b>Lingering Resentment</b> targets you: a healer has to pull you out.", 1],
      ["West: Guardian Berserker", "It takes almost no damage. A tank holds it, and it is killed with <b>Iainuki, the cannon shot or Ordained Punishment</b>. Its line goes <b>through walls</b>.", 1],
      ["Northwest: Guardian Golem", "<b>A single tank</b> goes first. Its poison becomes a deadly Doom: a healer removes it with Esuna. The others come after. <b>Obliterate</b>: always interrupt.", 1],
      ["Northeast: Guardian Knight", "The time mage removes its invulnerability, and does it again when it returns. <b>Buster Knuckles</b>: far from it, <b>then very close</b>. It then fires two lines, without warning, through walls."],
      ["East: three bats", "They dodge almost everything. A caster's limit break, or the ranger's Aim. Their Aero III hits everyone around."],
      ["Southeast: Guardian Weapon", "<b>Don't go near</b> until the thief has used <b>Pilfer Weapon</b>: until then, every hit kills. A tank draws it with their invulnerability while the thief gets close. Then dodge the circle, then the line.", 1]])}
    <h3>Setting the lock</h3>
    <p>Each room has a red pedestal. On the lock, six cylinders each have a glowing line. It takes <b>1, 2 or 3 players</b> on each pedestal to bring it down to floor level: the leader calls the numbers. 12 players in all.</p>
    <h3>The lock guardians</h3>
    <p>When a player activates the lock, guardians arrive <b>in threes</b>, faster and faster. Interrupt <b>every Cunning Keywork</b>, or it all has to be done again. With the Conclave, teams rotate: 1 and A, 2 and B, 3 and C, then start over.</p>
    <ul><li><b>Short version</b>: after one minute, during the 4th wave, a player touches the lock. It is open.</li>
      <li><b>Long version</b>, for more rewards: don't touch anything. The <b>Master Lockward</b> arrives with the 8th wave. <b>Don't interrupt</b> that one. It changes the numbers: set the lock a second time, then do the short version.</li></ul>
    <h3>The Sanguine Recluse</h3>
    <p>Only after the long version. A hidden room holds a map: activating it makes the Recluse appear <b>outside, on the island</b>. Give its position with /shout so players outside can kill it. Meanwhile, take the hidden chests.</p>
    <p>If you are outside: it does a <b>ring</b> (go near it), then a <b>circle</b> (move away), then a very fast <b>cone in front of it</b>. So for the circle, get out to the side or behind. Doom on you? You need Esuna within 7 seconds.</p>`,
  mag: () => `<p>A round room with <b>3 large squares</b>. Each holds two teams: A and 1, B and 2, C and 3. <b>Stay in your square</b>, except when an attack forces you out: elsewhere, you can get others killed. Its weakness: lightning.</p>
    <h3>Axeblow or Lanceblow?</h3>
    ${baFigs(["fAxe", "Critical Axeblow: at the back of your square"], ["fLance", "Critical Lanceblow: close to it, between the squares"])}
    <p>These two attacks come back all fight long. Remember: <b>Axeblow = out, Lanceblow = in</b>.</p>
    ${baAtk([["Unsealed Aura", "Very heavy damage on everyone. Mitigation and healing."], ["Unseal", "A weapon glows, and it strikes 2 players per square. <b>Yellow axe: the 2 closest</b>. <b>Blue lance: the 2 furthest</b>. These spots are for the tanks."],
      ["Forked Fury", "Huge hit on the <b>closest</b> and the <b>furthest</b> player of each square. One tank in front, one tank behind, everyone else between them.", 1]])}
    <h3>Assassin's Dagger</h3>
    ${baFigs(["fDagA", "Daggers between the squares: right (1), then (2)"], ["fDagB", "Daggers in the squares: left (1), then (2)"])}
    <p>Three lines of daggers leave the boss, come back, then turn a little. Six round trips. Left and right are <b>as you look at the boss</b>.</p>
    ${baOrder(["Look at the first lines. <b>Between the squares</b>: spot 1, on the right. <b>Right through the middle of the squares</b>: spot 1, on the left. Don't move any more.", "It announces Axeblow or Lanceblow: dodge it, going in <b>on the same side</b> as your spot if it is Lanceblow. Let the daggers return to it first.", "Go back into your square, at spot 2, and don't move any more.", "After the daggers' last return, dodge the other attack."])}
    <p class="muted small">This is the “BAP” method. Spots must be precise: use your team's markers, not this drawing.</p>
    <h3>The conduits</h3>
    <p>Seven machines come out of the edge. Each square destroys the one <b>matching the weapon's color</b>: yellow for the axe, blue for the lance. Too slow, and everyone dies.</p>
    ${baAtk([["Arcane Recoil", "As it dies, the machine kills the <b>2 closest players</b>. Two tanks stand right on it with Pledge, Phantom Guard or their invulnerability, used when it has 30 to 40% HP left. <b>Everyone else stays far away.</b>", 1],
      ["Universal Empowerment Conduit", "A <b>lone berserker</b> destroys it. They stand between it and the edge, and use <b>Rage</b> just before. Everyone else: no big area attack nearby."]])}
    <h3>Sage's Staff</h3>
    <p>First dodge Axeblow or Lanceblow. Then three staves each fire a line to share. With the Conclave, <b>the whole raid stacks in the center</b>, with mitigation. Then the same a second time, with the staves on the opposite side.</p>
    <h3>The rule of the 4 zones</h3>
    ${baFigs(["fZones", "The 3 squares, plus everything else"], ["fRune", "1st hit: the big one at the edge, the others in their square"], ["fHoly", "Holy Lance: who goes out, and when"])}
    <p>For the next two attacks, a circle that touches a zone, even slightly, <b>makes the whole zone explode</b>. Those inside take a mistake. Be in your square <b>before the cast ends</b>, and check whether you are marked.</p>
    <h3>Rune Axe</h3>
    ${baOrder(["<b>1 big marker</b>, after 10 seconds. The player runs <b>right to the edge</b>, behind the nearest purple machine, without touching a square, then comes back. The others stay in their square.", "<b>One small marker per square</b>. Each marked player stays <b>in the middle of theirs</b> until the explosion. The others go near the boss, because Lanceblow is coming. <b>As soon as their marker has exploded, the marked player runs to join them</b>, or Lanceblow hits them.", "<b>Carving Rune</b>: heavy damage on random players, 4 times. Healers, keep everyone at full HP.", "<b>1 big and 2 small ones</b> together. The big one at the edge, the small ones in the middle of their square. Everyone else goes to <b>the square without a small marker</b>."])}
    <p>The square the big markers come from is always the same: the <b>north-west</b> one. Its name changes between groups.</p>
    <h3>Holy Lance</h3>
    <p>In each square, 3 players will get a <b>stack</b>, one after the other. Twelve lances also explode, clockwise from the north.</p>
    ${baOrder(["Dodge Lanceblow, then go back to the <b>middle</b> of your square.", "The squares explode in this order: <b>north-east, south, north-west</b>. Is yours next? Look at the ground: after the outside explodes, <b>go out from behind</b>, all together.", "Take your stack outside, <b>far from the squares</b>, then go back in as soon as its 3 lances have exploded.", "At the end, Axeblow: at the back of the square."])}
    ${baAtk([["Stack marker on you", "Inside the square, stay <b>right in the middle</b>. Outside, stay well behind. Your circle must touch only one zone.", 1], ["Not marked", "<b>Always be in a stack</b>, or you take a mistake."]])}
    <details class="mkt-more"><summary>Order of attacks</summary>${baOrder(["Unsealed Aura, Unseal (random weapon)", "Assassin's Dagger, Forked Fury", "Conduits", "Sage's Staff twice, Unsealed Aura", "Unseal: <b>always the axe</b>", "Rune Axe, Forked Fury, yellow conduits", "Assassin's Dagger", "Unseal: <b>always the lance</b>", "Holy Lance, Unsealed Aura, Forked Fury, blue conduits", "Assassin's Dagger, then an Unsealed Aura that kills everyone"])}</details>
    <h3>Practise</h3>
    <p>A player made a <a href="https://mathranger101.itch.io/magitaur-sim" target="_blank" rel="noopener">simulator of this fight ↗</a>, recommended by the Conclave.</p>
    <h3>And then?</h3>
    <p>Claim your <b>Demon Tablet</b> mount in the achievements: Battle, then field operations. The achievement is called <b>A Fork to Be Reckoned With I</b>. Even if you are dead at the end, it counts.</p>`,
};
