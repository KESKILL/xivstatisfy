/* ---------- Guide de raid écrit pour l'appli : Tour fourchue de la Magie extrême (FTM) ----------
   Textes et schémas à nous, avec les outils de dessin de ba.js, drs.js et ft.js. Faits recoupés : données du jeu (noms français,
   formes des attaques), guide du Conclave, Console Games Wiki (entrée, jobs, boss du mode normal), Kaia Tools (Nécrophobie). */
const FM_TABS = [["prep", "🎒 Before you go"], ["jobs", "🎭 Phantom jobs"], ["aevis", "🐍 Two-headed Aevis"], ["halls", "🌉 Bridges"], ["dancer", "⚔️ Sword Dancer"], ["storm", "⚡ Bridges and generators"], ["necro", "💀 Necrophobia"], ["clock", "🕰️ Clock"], ["index", "📚 Index"]];

const fmBlue = "#3d7fc4", fmGreen = "#3f9a5a", fmPink = "#c45a9a";
// Salle de l'Eibis : carré de 4 colonnes, les deux têtes au nord
const fmHeads = bC(105, 30, 19, fmBlue, "#fff") + bT(105, 35, "Blue", "#fff", 11) + bC(195, 30, 19, fmGreen, "#fff") + bT(195, 35, "Green", "#fff", 11);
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
  mTerror: () => baSvg(fmCols([0, 1, 3]) + fmHeads + `<circle cx="105" cy="30" r="24" fill="none" stroke="#fff" stroke-width="4"/>` + bOk(180, 180) + bT(90, 180, "2 columns") + bT(240, 180, "1") + bT(48, 26, "it", "#fff", 12) + bT(48, 41, "glows", "#fff", 12)),
  mPush: () => baSvg(fmCols([2]) + fmHeads + bC(180, 180, 16, "#2f8f5b", "#b6f5d0") + bT(180, 185, "You", "#fff", 11) + drArrow(162, 180, 108, 180, "#7fc4ff") + bOk(92, 180) + bT(150, 235, "pushed one column", "#fff", 13)),
  mOrbs: () => baSvg(ftRect(20, 55, 260, 230, BA_FLOOR, "#5b6a92") + fmHeads + [130, 170].map((x) => bC(x, 80, 14, "#cfe9ff", "#fff")).join("") + bT(150, 112, "ice balls to the north", "#fff", 12) + [["4", 75, 240], ["1", 75, 145], ["2", 225, 145]].map(([n, x, y]) => bC(x, y, 15, "#59647f", "#fff") + bT(x, y + 5, n, "#fff", 14)).join("") + bOk(225, 240, "3") + bT(225, 272, "start", "#fff", 13) + drArrow(225, 220, 225, 166, "#b6f5d0") + drArrow(205, 240, 96, 240, "#e7c98a") + bT(150, 200, "3, then 2 or 4", "#fff", 13)),
  mSwOut: () => baSvg(bC(150, 150, 135, "url(#h)", "#5b6a92") + bC(150, 150, 60, BA_FLOOR, "#7fc4ff") + [0, 60, 120, 180, 240, 300].map((d) => { const [a, b] = ftP(d, 68), [x, y] = ftP(d, 108); return drArrow(a, b, x, y, "#e8ecf5"); }).join("") + bOk(150, 150)),
  mSwIn: () => baSvg(baArena + bC(150, 150, 85, "url(#h)", "#7fc4ff") + [0, 60, 120, 180, 240, 300].map((d) => { const [a, b] = ftP(d, 78), [x, y] = ftP(d, 38); return drArrow(a, b, x, y, "#e8ecf5"); }).join("") + bOk(150, 260) + bOk(150, 40)),
  mMyst: () => baSvg(`<clipPath id="m"><circle cx="150" cy="150" r="134"/></clipPath>` + baArena + `<g clip-path="url(#m)">` + ftRect(150, 0, 150, 300, "url(#h)") + [0, 2].map((i) => ftRect(45 + i * 32, 150, 32, 150, "url(#h)")).join("") + ftRect(77, 0, 32, 150, "url(#h)") + `</g>` + [0, 1, 2].map((i) => drArrow(61 + i * 32, i % 2 ? 162 : 138, 61 + i * 32, i % 2 ? 128 : 172, "#fff")).join("") + bBoss(150, 40) + drArrow(172, 48, 212, 70, "#7fc4ff") + bC(224, 78, 11, "#7fc4ff", "#fff") + bOk(93, 200) + bT(215, 165, "sword side", "#fff", 12) + bT(215, 180, "tethered", "#fff", 12)),
  mDance: () => baSvg(baArena + [[0, "1"], [90, "2"], [45, "3"], [135, "4"]].map(([d, n]) => ftLine(d, -134, 134, "#2b5f94", 26)).join("") + [[0, "1"], [90, "2"], [45, "3"]].map(([d, n]) => { const [x, y] = ftP(d, 108); return bC(x, y, 13, "#1a2135", "#7fc4ff") + bT(x, y + 5, n, "#fff", 13); }).join("") + bOk(...ftP(315, 116), "4") + drArrow(ftP(322, 98)[0], ftP(322, 98)[1], ftP(350, 88)[0], ftP(350, 88)[1], "#b6f5d0") + bT(150, 205, "start on the 4th,", "#fff", 13) + bT(150, 222, "go to the 1st", "#fff", 13)),
  mN1i: () => fmNec("ice", ["S", "NE"], 1, [-.667, .385]), mN1t: () => fmNec("thu", ["N", "SW"], 1, [0, .5]), mN1f: () => fmNec("fire", ["SE", "NW"], 1, [0, .88]),
  mN2i: () => fmNec("ice", ["S", "NE"], 0, [-.6, 0, "D"], 1), mN2t: () => fmNec("thu", ["N", "SW"], 0, [.373, .55, "3"], 1), mN2f: () => fmNec("fire", ["SE", "NW"], 0, [-.373, .55, "4"], 1),
  mFert: () => baSvg(ftRect(20, 20, 130, 260, "#24517f") + ftRect(150, 20, 130, 260, "#7f3563") + bC(150, 42, 18, "#8f9bb8") + bT(150, 47, "head", "#1a1408", 11) + bT(85, 85, "blue", "#fff", 18) + bT(215, 85, "rose", "#fff", 18) + bC(85, 175, 17, fmPink, "#fff") + bT(85, 180, "You", "#fff", 11) + bT(85, 215, "you are pink:", "#fff", 13) + bT(85, 232, "go into the blue", "#fff", 13) + bC(215, 175, 17, fmBlue, "#fff") + bT(215, 180, "You", "#fff", 11) + bT(215, 215, "you are blue:", "#fff", 13) + bT(215, 232, "go into the pink", "#fff", 13)),
  mBell: () => fmIndex((d) => d % 120 ? "url(#h)" : BA_FLOOR, BA_FLOOR, bBoss(150, 150) + bOk(150, 245)),
  mSabre: () => fmIndex((d) => d % 120 ? BA_FLOOR : "url(#h)", "url(#h)", bBoss(150, 150) + [240, 0, 120].map((d) => bOk(...ftP(d, 52), "")).join("")),
  mBow: () => fmIndex(() => BA_FLOOR, BA_FLOOR, [180, 300, 60].map((d) => bC(...ftP(d, 95), 38)).join("") + bBoss(150, 150) + [180, 300, 60].map((d) => bOk(...ftP(d, 40), "")).join("")),
  mHarp: () => fmIndex(() => BA_FLOOR, BA_FLOOR, bC(150, 150, 92) + bBoss(150, 150) + [180, 300, 60].map((d) => bOk(...ftP(d, 112))).join("")),
  mSix: () => { const c = { 0: ["#8a4a1f", "Fire"], 180: ["#8a4a1f", "Fire"], 60: ["#24517f", "Ice"], 240: ["#24517f", "Ice"], 120: ["#77681f", "Lightning"], 300: ["#77681f", "Lightning"] };
    return baSvg(Object.keys(c).map((d) => fmSect(+d, c[d][0]) + fmPlat(d, c[d][0])).join("") + bBoss(150, 150) + Object.keys(c).map((d) => { const [x, y] = ftP(180 + +d, 97); return bT(x, y + 5, c[d][1], "#fff", 13); }).join("")); },
  mTurn: () => fmIndex(() => BA_FLOOR, BA_FLOOR, bBoss(150, 150) + [180, 240, 300, 0, 60, 120].map((d, i) => { const [x, y] = ftP(d, 52); return bC(x, y, 13, fmBlue, "#fff") + (i < 4 ? bT(x, y + 5, i ? i : "A", "#fff", 13) : ""); }).join("") + bT(150, 245, "start: A", "#fff", 13) + drArrow(116, 222, 88, 205, "#b6f5d0")),
});

const FM_PAGES = {
  prep: () => `<h3>What is it?</h3>
    <p>The <b>extreme</b> version of the Forked Tower: Magic, in North Horn, in the Occult Crescent: 4 bosses, for <b>12 to 48 players</b>. Attacks that hit everyone deal <b>enormous</b> damage: mitigation must be planned ahead.</p>
    <p><b>Do the normal version first.</b> It shows the same bosses, in simpler form. This guide only covers the extreme.</p>
    <p class="muted small">This extreme is recent. For the Aevis, the Dancer, the generators, the clock and Index, the timeline mostly comes from the Conclave's guide. We compared it with the normal mode and the game data, but there are fewer sources than for our other guides.</p>
    <h3>What you need</h3>
    <ul><li>A combat job at level 100 that you know well, and <b>knowledge level 40</b>.</li><li>Having finished the quest “In the Shadow of the Tower”.</li>
      <li>A phantom job at maximum level. The Conclave asks for at least <b>15</b> mastered.</li><li>Occult Crescent gear is recommended, as well as raid food.</li><li><b>No cipher</b> to offer, unlike the Forked Tower: Blood.</li></ul>
    <h3>Entering the tower</h3>
    ${baOrder(["Form an alliance of at least <b>12 players in 3 parties</b>. Everyone goes to <b>Phantom Village</b>.", "The leader talks to <b>Jeffroy</b> and opens an extreme island, closed to other players.", "After 5 minutes, the <b>Auroral Mirages</b> weather arrives. Go to the <b>Solitary Pavilion</b>, in the south-west of the map.", "Stay on the platform: you enter about 5 minutes later.", "In the first room, choose your job and your phantom job. <b>Once you leave, you can't change them.</b>"])}
    <p>You have <b>35 minutes</b> when you enter, and 20 more after each boss.</p>
    <h3>Getting raised</h3>
    <p>Only through <b>Reanimate</b> (Phantom Chemist), <b>Occult Raise</b> (Phantom White Mage) or <b>a healer's level 3 limit break</b>. You can be raised <b>3 times in the whole raid</b>.</p>
    <p>Everyone is dead? <b>Don't accept the return to camp</b>: a player kept in reserve can sometimes raise the group.</p>
    <h3>Too many buffs</h3>
    <p>The number of effects on your character is limited. Click off the useless ones, or an important mitigation may fail to apply.</p>
    <h3>The mistake counter</h3>
    <p>Each avoidable attack gives <b>Thrice-come Ruin</b>, until the end of the fight. <b>On the 3rd, you die.</b></p>
    <h3>The traps</h3>
    <p>As in the Forked Tower: Blood: invisible, between bosses. A <b>thick red line</b> on the ground marks the start of a trapped area. The thief walks in front, the ranger blows them up from afar. An invulnerability doesn't protect you.</p>
    ${baAtk([["Normal trap", "Kills whoever is on it or very close.", 1], ["Mega trap", "Massive explosion, which can kill the whole raid. Go very far before it is triggered.", 1]])}
    <h3>The order of the raid</h3>
    ${baOrder(["<b>Two-headed Aevis</b>", "Trapped bridges, the raid split in two", "<b>Sword Dancer</b>", "More bridges, then the generators", "<b>Necrophobia</b>", "The clock room and trapped corridors", "<b>Index</b>"])}
    <p>With the Conclave, teams are called <b>A, B, C</b> and <b>1, 2, 3</b>. Elsewhere, it is sometimes A to F.</p>`,
  jobs: () => `<h3>Required</h3>
    ${FT_JOBS([["Time Mage (or Necromancer)", "2", "One per side. Removes the protection of the <b>barmuus</b> on the bridges (Occult Dispel for the first). Their Occult Mage Masher also reduces the bosses' magic damage."], ["Ranger", "2", "One per side. Occult Falcon against traps, Occult Unicorn to protect the party."],
      ["Bard", "1, or 1 per team", "Romeo's Ballad, to freeze the slimes at the generators. Mighty March to protect."], ["Dancer", "2 or more", "<b>Limbs of Lead</b>: the boss hits 40% softer for 4 seconds, then 10% softer for 100 seconds. Use it just before the biggest hits."]])}
    <h3>Very useful</h3>
    ${FT_JOBS([["White Mage", "3 or more", "Occult Raise to revive, and Occult Blink against one big magic hit."], ["Thief", "2", "One per side. Reveal traps and chests, open doors. Pilfer Weapon reduces physical damage, such as the Sword Dancer's."],
      ["Summoner or Blue Mage", "1 per team", "Earthen Wall or Occult Mighty Guard, to protect the party."], ["Samurai", "As many as possible", "A lot of damage, and simple to play."], ["Mystic Knight", "1", "Blazing Spellblade: the boss takes more damage."], ["Black Mage", "2", "Occult Toad on the monsters, <b>except the slimes</b> at the generators."]])}
    <p>Dancers: Limbs of Lead takes a moment to apply. Practise the timing, and share out the big hits.</p>
    <p class="muted small">The Conclave refuses Phantom Monks, Necromancers and Freelancers. It also publishes mitigation tables by role: they are in its guide.</p>`,
  aevis: () => `<p>A two-headed serpent: the <b>blue</b> one on the left, the <b>green</b> one on the right. The room has <b>4 columns</b>, and you can fall off the edge.</p>
    <p>With the Conclave, <b>only party leaders go in first</b>, to place the markers. Wait for the leader's go-ahead.</p>
    <p class="muted small">Weaknesses: fire for the blue one, wind for the green one.</p>
    ${baAtk([["the Decisive Battle", "You are tethered to the <b>closest</b> head, the only one you can hit. With the Conclave: 1, 2, 3 on the left and A, B, C on the right."], ["Archaeofury", "Very big circular hit on the <b>2 tanks</b>, one per head. Phantom Guard or mitigation required, far from the group."], ["Thunderfrost Tempest", "Very heavy damage on everyone. Mitigation."]])}
    <h3>Both heads attack together</h3>
    ${baAtk([["Poison Breath + Fulgurous Fugue", "Large circle in the center of the room, and a ring. <b>Hug the green head</b>, outside the circle."], ["Storm's Breath + Freezing Fugue", "You are pushed back from the center, and a large circle falls. Get pushed <b>away from the blue head</b>, without falling off.", 1],
      ["Blazeloop", "Small circle, then <b>ring</b>: dodge, then go in where the circle exploded."], ["Crossblaze", "Small circle, then <b>cross</b>: dodge, then go diagonally."]])}
    <p class="muted small">For the first two rows, the spot relative to the boss is worked out from the size of the attacks. Confirm it with your group.</p>
    <p>Loop and Cross come <b>4 times in a row</b>, 2 per head. The name tells you the order: “Loop and Repeat” makes two rings, “loop, cross” makes a ring then a cross.</p>
    <h3>Arcane Revelation</h3>
    ${baFigs(["mTerror", "Two-headed terror: only one safe column"])}
    <p>Blue and green circles appear. <b>Only those of the active color</b> fire a line.</p>
    ${baAtk([["With the two-headed terror", "One head glows: its circles fire. On top of that, each head hits the columns in front of it: <b>2 columns for the glowing one</b>, 1 for the other."],
      ["With Freezing Fugue", "The blue one: large circle, and the <b>blue</b> circles fire. Go far from it."], ["With Fulgurous Fugue", "The green one: ring, and the <b>green</b> circles fire. Go near it."]])}
    <p>The two Fugues always follow each other: get ready to do the opposite right after.</p>
    <h3>Breathy Duet: the balls</h3>
    ${baFigs(["mOrbs", "Example: ice to the north, first attack to the north"])}
    <p>There are two balls on each side of the room, ice or lightning. The heads first show the order, then the balls fire cones: the blue one triggers ice, the green one lightning.</p>
    ${baOrder(["Look at the <b>north</b> balls. Ice: start <b>east</b>. Lightning: start <b>west</b>.", "The first attack shown is to the north? Start <b>south</b>. To the south? Start <b>north</b>. You have your corner.", "Look at the second one. It <b>comes towards your corner</b>: your first move will be forward or back. It <b>stays far</b>: it will be to the other side, east or west.", "Then carry on from corner to corner, <b>always the same way round</b>, without stopping."])}
    <p>With the Conclave's markers, starting from 3 (south-east): 3, 2, 1, 4 if it comes towards you, or 3, 4, 1, 2 if it stays far.</p>
    <h3>Hissing Resonance</h3>
    ${baFigs(["mPush", "The arrow pushes you one column"])}
    <p>Everyone gets a blue or green arrow, and will be pushed <b>twice, by one column</b>. The arrow keeps its direction: turning around changes nothing. At the same time come the 4 Loops and Crosses.</p>
    ${baAtk([["Your arrow has the color of the head that starts", "You are pushed on attacks <b>1 and 3</b>."], ["Your arrow has the other color", "You are pushed on attacks <b>2 and 4</b>."]])}
    <p>Position yourself so the push takes you to the right place. Knockback immunity can cancel one of the two.</p>`,
  halls: () => `<p>The raid splits in two. With the Conclave: 1, 2, 3 on the left and A, B, C on the right. Both paths are the same.</p>
    ${baAtk([["The monsters", "They hit the tank <b>very hard</b>: mitigation. Wait until the tank has them before attacking."], ["Blue electric lines", "They switch on and off. Only cross when they are off.", 1], ["Barmuu", "The time mage removes its protection. <b>As it dies, it explodes</b> and hurts everyone: mitigation, and kill them <b>one by one</b>."], ["The traps", "<b>Never</b> move forward before the leader's call.", 1]])}
    <h3>The path</h3>
    ${baOrder(["Cross the first lines, then kill a barmuu.", "The tank picks up the next monsters, but <b>wait before killing them</b>: a mega trap is very close. Once it is revealed or destroyed, move on while avoiding it.", "Kill these monsters <b>on the pedestal</b> on the ground. The pedestal lights up: it is used to open a secret later.", "After the second staircase, kill the monsters and wait until the mega trap is revealed or destroyed.", "Cross the two other sets of lines.", "Three barmuus: the Conclave kills them from left to right.", "<b>Stop.</b> A trap can hide before the teleporter. In front of the boss room, there is always one mega trap and one normal trap."])}
    <p>A chest is hidden on one of the small platforms on each side. Only the thief can reveal it.</p>`,
  dancer: () => `<p>A round room, with an edge that kills. There is <b>no big hit on the tank</b>, but its group attacks are strong. Its weakness: lightning.</p>
    ${baAtk([["Sword Storm", "Very heavy damage on everyone. Mitigation."], ["Sword Dance", "Four hits in a row on everyone: non-stop healing. Each hit leaves a blue line."]])}
    <h3>The rule of the small swords</h3>
    <p>Often, a row of swords appears in the middle. Each one rushes <b>straight ahead</b>. Always stand <b>behind a sword</b>, on the hilt side.</p>
    <h3>Martial Mystique</h3>
    ${baFigs(["mMyst", "Dodge the tethered sword's half, then stand behind a small sword"])}
    ${baOrder(["<b>Throwing Swords</b> places 4 swords: 2 at the edge, which fire lines, and 2 inside, which turn a quarter circle each time. Remember where they go.", "The boss goes to an edge: A the first time in the fight, 4 or B the second. <b>While it moves, the 4 swords attack</b>: dodge them. Then it tethers itself to one of the inner swords.", "It strikes <b>the whole half of the room on that sword's side</b>. The sword then disappears.", "It does it twice more. The following times, the sword is in front of or behind it: it strikes that side."])}
    <p>The row of small swords comes with the <b>1st and 3rd</b> hits.</p>
    <h3>Sword Dance: the 4 lines</h3>
    ${baFigs(["mDance", "The 1st and 4th are neighbours: move right away"])}
    <p>The lines explode in the order they appeared. <b>Always start on the 4th</b>, at the edge.</p>
    ${baAtk([["The 1st is right next to the 4th", "Go to the 1st as soon as it has exploded."], ["The 1st is further away", "Wait for <b>2 explosions</b>, then go to the 2nd."]])}
    <h3>Cycloswords Unsheathed</h3>
    ${baFigs(["mSwOut", "Swords pointing outwards: in"], ["mSwIn", "Swords pointing inwards: out"])}
    <p>After the first attack, the swords <b>turn around</b> and do the opposite.</p>
    ${baAtk([["1st time: one circle", "Go in then out, or the reverse. A row of small swords comes with the 2nd attack."], ["2nd time: three circles together", "Look at all of them before moving. One safe spot is often in the center, the other at the edge."],
      ["3rd time: three circles one after the other", "They go off in the order they appeared. When a circle does its 2nd attack, <b>the next one does its 1st at the same time</b>."]])}
    <h3>Leaping Lift</h3>
    ${baOrder(["The boss places 5 swords, then jumps from one to the next: <b>remember the order</b>.", "Each sword pushes you back in that order. Get pushed from one towards the next, never towards the edge.", "Two swords have <b>purple orbs</b>: they explode in a large circle before pushing. Stay to the side, then come back into position.", "After the 5th, a row of small swords arrives. Keep your knockback immunity for this last push."])}`,
  storm: () => `<h3>The bridges</h3>
    ${baOrder(["Again, kill the monsters <b>on the pedestal</b>.", "Two <b>mega traps</b>: wait until they are revealed or destroyed, then pass far from them.", "A <b>Lockward</b> is surrounded by traps. Only the thief moves forward, with a ranged player who <b>interrupts</b> Entrap.", "Once all the traps are gone, let it cast Entrap <b>once</b>: that is what opens the way to the hidden area. Then kill it.", "Traps are back, also further west, before the chests: wait for the thief again."])}
    <p><b>The hidden area</b> is optional. The passage is behind one of the three chest locations, to the west. Don't advance too fast: everyone must be able to take it. Inside, kill the monsters on the pedestal, then come back through the north teleporter.</p>
    <p>There are <b>4 pedestals</b> in all, counting both sides of the first bridges. Activating them all makes the Hermetic Recluse appear (Clock page).</p>
    <h3>The generators</h3>
    <p>Three teleporters lead to three platforms. With the Conclave: <b>1 and A in the middle, 2 and B on the left, 3 and C on the right</b>. Each platform has a Storm Generator and 4 slimes.</p>
    ${baAtk([["The generators must die together", "If one dies too early, the others kill everyone. Stop attacking if you are ahead.", 1], ["The generator", "Interrupt its casts."],
      ["The First Song (in the middle)", "To stop <b>every time</b>: that is the job of the bards from 1 and A, with <b>Romeo's Ballad</b>."], ["Invisible monsters (on the left and right)", "They make huge circles. They can <b>only be seen on the middle screen</b>: listen to the leader, who says where to go."]])}
    <p><b>No Occult Toad on the slimes.</b></p>`,
  necro: () => `<p>A square room, with an edge that kills. It is mostly about memory. Its weakness: ice.</p>
    ${baAtk([["Hail of Hellflares", "Several very strong hits on everyone. Mitigation."], ["Corpse Mangler", "Big hit on the tank."]])}
    <h3>The three elements</h3>
    ${baAtk([["Ice", "A wide <b>cross</b>."], ["Lightning", "4 cones towards the <b>diagonals</b>. The sides are safe."], ["Fire", "A <b>large circle</b>."]])}
    <h3>Magic Infusion, 1st time</h3>
    ${baFigs(["mN1i", "Ice: on the grey head in your corner"], ["mN1t", "Lightning: between the boss and the south head"], ["mN1f", "Fire: behind the south head"])}
    <p>Six heads take an element, two per element, and settle around it in the order <b>ice, lightning, fire</b>. Then it picks an element at random: the two heads concerned <b>and itself</b> do the attack. Then the other two elements.</p>
    <p><b>The trick: find your corner.</b> One of the ice heads is on a diagonal. Your corner is <b>opposite</b>. Go there right away and stay around it.</p>
    ${baAtk([["Ice", "On the <b>head in your corner</b>."], ["Lightning", "Is a lightning head north or south? Go to the opposite side, <b>between the boss and the head facing it</b>. Not against the edge: a cone from another head passes there. None? Go east or west, on your corner's side."], ["Fire", "<b>Behind</b> the north or south head, whichever is closest to your corner, against the edge."]])}
    <p>Sprint just before the first attack: it goes very fast. On the drawings, ice is south and north-east, so your corner is the south-west.</p>
    <h3>Dark Current, then Vacuum Wave</h3>
    ${baAtk([["Dark Current", "It fires a line at a random player, then the line <b>spreads to the sides</b> in waves. Stand right next to it, then go in where the first one exploded. A row of heads also fires: stay <b>behind a head</b>."],
      ["Vacuum Wave", "It turns to a random player and strikes <b>the whole half</b> of the room in front of it. Get behind it, still behind a head."]])}
    <h3>Magic Infusion, 2nd time</h3>
    ${baFigs(["mN2i", "Ice: marker D"], ["mN2t", "Lightning: marker 3"], ["mN2f", "Fire: marker 4"])}
    <p>Same start, but it <b>announces the order beforehand</b>, and no longer copies the element: it does a Dark Current each time. At the end, Vacuum Wave.</p>
    <p>Markers: 1 north-west, 2 north-east, 3 south-east, 4 south-west, B east, D west.</p>
    ${baOrder(["<b>Ice</b>: find the ice head on a diagonal. Go to B or D, <b>on the opposite side</b>.", "<b>Lightning</b>: find the lightning head that is <b>next to the other ice head</b>, the north or south one. Go to the number opposite, left or right: 1 and 2 go together, so do 3 and 4.", "<b>Fire</b>: go to the other number of the pair. Lightning on 3? Fire on 4.", "Play the three spots <b>in the announced order</b>. If the Dark Current line goes over you, shift just a tiny bit."])}
    <p class="muted small">We checked by calculation that the spots of these two methods are safe for the 8 possible layouts, with the positions and sizes given by Kaia Tools.</p>
    <h3>Fertile Ground</h3>
    ${baFigs(["mFert", "Go into the color you don't have"])}
    ${baOrder(["Heavy damage on everyone.", "8 heads settle one by one, on 4 corners then 4 sides, or the reverse. They turn one way, which can change between corners and sides. <b>Remember the order.</b> Each has a blue side and a pink side.", "You get a color. At each head, get hit by <b>the other color</b>. Yours then changes: <b>alternate 8 times</b>.", "On the <b>3rd, 5th and 7th heads</b>, it adds a random element, once each. Dodge it while taking the right color."])}
    <h3>Practise</h3>
    <p><a href="https://ftmex.kaia.tools/necrophobia-simulator/" target="_blank" rel="noopener">A free simulator ↗</a>, recommended by the Conclave, lets you practise Death Shroud and Dark Current. You need a keyboard or a controller. Turn on the “Show waymarks” option.</p>`,
  clock: () => `<h3>The Hermetic Recluse</h3>
    <p>Only if all <b>4 pedestals</b> were activated. In the room before the clock, activate the old control panel. It shows its place on the island, <b>outside</b>. The island is closed to other players: only those who had no lives left and went back to camp can go and kill it. Give them the place in the <b>/shout</b> channel: a beam of light shows it on the map.</p>
    <p>If it dies, each player <b>still in the tower</b> gets one raise back, up to 3. Those on the ground with no lives left don't get one.</p>
    ${baAtk([["Shiko, then Supercell", "Shiko stuns you and can't be avoided. The next attack hits everything <b>in front of it</b>: get behind it <b>during</b> Shiko."], ["Great Whirlwind", "Damage on everyone."], ["Lightning Strike", "A line towards a random player."], ["Ringscross Strikes", "A ring, then a <b>cross</b> right after: close to it, then diagonally."]])}
    <h3>The clock room</h3>
    <p>A clock shows a time. The clock on the floor must be set <b>to the same time within 3 minutes</b>, or the whole group is <b>thrown out of the tower</b>. Don't touch the panel: the leader starts it when everyone is <b>in the middle</b>.</p>
    <p>Curseclocks are all around. Killing one <b>moves the clock forward</b>, depending on its size:</p>
    <div class="tbl-wrap"><table class="hs-table ba-atk"><thead><tr><th>Size</th><th>Moves it by</th></tr></thead><tbody><tr><td>Big one</td><td><b>3 o'clock</b></td></tr><tr><td>Medium</td><td><b>1 hour</b></td></tr><tr><td>Small</td><td><b>15 minutes</b></td></tr><tr><td>Mini</td><td><b>5 minutes</b></td></tr></tbody></table></div>
    <p>Example: you need to move forward by 4 h 20. Kill one big, one medium, one small and one tiny.</p>
    ${baAtk([["No area attacks", "No dances, stars or placed areas: hitting the wrong ghost can ruin everything. No Romeo's Ballad either. Wait until the leader picks the target and it is <b>in the middle</b>.", 1], ["Auto-targeting", "Turn your camera to the ground so you don't target another ghost by mistake."],
      ["The main tank", "The ghosts hit very hard: mitigation."], ["Lockward", "It arrives with the first ghost. A tank holds it. Its <b>Bolting Hammer</b> hurts everyone very badly, several times."]])}
    <h3>The last corridors</h3>
    <p>Four traps: 2 in the second room, 2 in the third. Two chests are behind doors only a thief can open.</p>`,
  index: () => `<p>The boss floats above a hole, surrounded by <b>3 platforms</b>. You need <b>3 tanks</b>, one per platform. You can fall at the edge and in the middle. Its weaknesses: fire and wind.</p>
    <p><b>A setting to change first</b>: in System Configuration, Graphics Settings, untick the option that uses low-detail models on distant objects (LOD). According to the Conclave, that option can make Omni-elements bug out.</p>
    <p><b>The markers</b>: often, each platform has its own. Here, <b>A is in front of your platform</b> and 1 is right next to it, clockwise. Check with your party leader.</p>
    ${baAtk([["Dualcast, then Flare", "Two very big hits in a row on everyone. Mitigation."], ["All-knowing Flames", "First go to your platform. The tank takes a <b>huge hit</b> there: invulnerability, Phantom Guard or Pledge. 3 marked players place their circle on the platform, <b>without overlapping</b>. The others go elsewhere: <b>marker 1</b> with the Conclave. The big hit targets whoever has the most enmity: if it is a DPS, Occult Blink can save them.", 1]])}
    <h3>Its four weapons</h3>
    ${baFigs(["mBell", "Bell: stay on your platform"], ["mSabre", "Blade: go between the platforms"], ["mBow", "Bow: near the boss"], ["mHarp", "Harp: at the back of your platform"])}
    <p>They glow one after the other, then attack <b>in the same order</b>. Nothing is shown on the ground. Remember the four spots, then chain them.</p>
    <p>The 1st and 3rd times, it also <b>pushes</b> you back from the center of your platform, just before the first weapon. Knockback immunity works the 1st time, not the 3rd.</p>
    <h3>Omni-elements, 1st time</h3>
    ${baFigs(["mSix", "Six platforms, two per element (example)"])}
    <p>Heavy damage, then 3 more platforms. Each has an element: fire, ice or lightning.</p>
    ${baOrder(["<b>Colored rings</b> leave the boss: 6 in a row, very fast. Each blows up <b>both platforms of its color</b> and the floor in front of them. As soon as an area next to you has exploded, <b>step into it</b>, then do it again without waiting.", "It then does 2 circles and 1 ring. At the same time, some players have <b>two element circles</b> around them: go to the element <b>you are missing</b> before the countdown ends.", "A weapon glows: dodge it. Other players have their two circles to sort out.", "6 more rings, a weapon, and the last circles."])}
    <p>Your circles <b>don't appear in your list of effects</b>: look at your character. Example: fire and ice around you, so go to the lightning.</p>
    <h3>Elementary Chemistry</h3>
    ${baFigs(["mTurn", "Turn to the left, looking at the boss"])}
    <p>This is the most violent moment of the raid. You have <b>3 stacks</b> to remove. If a single one is left at the end, you die.</p>
    ${baOrder(["Stand on the blue circle in front of your platform (A) and <b>look behind you</b>.", "An element is coming to A? Don't move. It is coming to the next circle (1), on your left <b>when you look at the boss</b>? Go there.", "Taking it inside a blue circle removes 1 stack, but hurts a lot. Healers: <b>non-stop</b> healing.", "Go to the next circle, <b>always clockwise</b> (A, 1, 2, 3), until you have 0 stacks.", "Just before the end: <b>tank limit break</b>, dancers' <b>Limbs of Lead</b>, and every mitigation."])}
    <p>Dead with stacks? <b>Wait until they disappear</b> before accepting a raise.</p>
    <h3>Summon</h3>
    ${baAtk([["6 bombs", "They move towards the boss and explode when they reach it: very heavy damage on everyone. First kill the one <b>between the platforms</b> (marker 1), then the one on your platform. In normal mode, they are weak to ice."], ["Moving circles", "They start from the left or right of each platform. Let the first one pass, then go <b>to the side it came from</b>. If the circles come from marker 1's side and its bomb is still alive, melee step back and ranged finish it."],
      ["3 birds", "One per platform. A tank provokes it and <b>turns it outwards</b>: it breathes a giant cone."], ["Lines on the ground", "To the left or right of each platform, and on the middle ring. They explode in the order they appeared."]])}
    <h3>Omni-elements, 2nd time</h3>
    <p>Like the 1st time, but <b>lines of elements also turn</b> around the room, always clockwise. They blow up the platforms of their color.</p>
    ${baOrder(["Find the <b>only platform that won't explode</b>.", "As soon as the one next to it has exploded, step onto it, <b>to the right</b> looking at the boss (counterclockwise).", "After 2 moves, a weapon glows and you are pushed back. Start from the closest platform to dodge the weapon <b>and</b> land on the element you are missing. Knockback immunity works here.", "Second series of rings and lines, then 2 circles and 1 ring, with new circles to sort out.", "One last weapon, with the last circles."])}
    <p><b>After each Omni-elements, Elementary Chemistry comes back.</b></p>
    <h3>And then?</h3>
    <p>You earn the achievement <b>Tour de Fork I</b> and the title “Of the Two Towers”, even if you are dead at the end. The <b>Duck-billed Porter</b> mount can drop in the chests of Necrophobia and Index, and in the Recluse's.</p>`,
};
