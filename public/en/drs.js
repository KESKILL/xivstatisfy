/* ---------- Guide de raid écrit pour l'appli : Delubrum Reginae Sadique (DRS) ----------
   Textes et schémas à nous, avec les outils de dessin de ba.js. Faits recoupés : données du jeu (noms français, formes
   des attaques), guide et mémentos du Conclave, Console Games Wiki, Materia Raiding. */
const DRS_TABS = [["prep", "🎒 Before you go"], ["memento", "📜 Mementos"], ["start", "🟢 Slimes and golems"], ["soudee", "⚔️ Trinity Seeker"], ["dahu", "🐲 Dahu and duel"], ["guards", "🛡️ Guards"], ["phantom", "👻 Phantom"], ["avowed", "🌡️ Trinity Avowed"], ["mino", "🐂 Stygimoloch"], ["queen", "👑 The Queen"]];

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
  dBehind: () => baSvg(bC(150, 150, 135, "url(#h)", "#5b6a92") + `<path d="M222 122L272 100V200L222 178Z" fill="${BA_FLOOR}"/><rect x="210" y="120" width="12" height="60" rx="3" fill="#8f9bb8"/>` + bBoss(150, 150) + bOk(243, 150) + bT(150, 75, "DANGER") + bT(205, 108, "barrier", "#fff", 12)),
  dFront: () => baSvg(bC(150, 150, 135, BA_FLOOR, "#ff8a80") + `<rect x="232" y="120" width="12" height="60" rx="3" fill="#8f9bb8"/>` + bBoss(150, 150) + bOk(212, 150) + drArrow(150, 122, 150, 70) + drArrow(122, 150, 70, 150) + drArrow(150, 178, 150, 230) + bT(225, 108, "barrier", "#fff", 12)),
  dRings: () => baSvg([[135, 1], [108, 0], [86, 1], [65, 0], [43, 1]].map(([r, s]) => bC(150, 150, r, s ? "url(#h)" : BA_FLOOR, "#5b6a92")).join("") + bBoss(150, 30) + bOk(150, 247) + bOk(96, 150) + bT(150, 155, "sand", "#fff", 13) + bT(205, 155, "rock", "#fff", 12)),
  dSlap: () => baSvg(baArena + drWedge(180, 360) + bBoss(150, 150) + bT(85, 90, "1st hit") + bT(215, 90, "2nd hit") + bOk(205, 150, "1") + bOk(95, 210, "2") + drArrow(190, 165, 115, 203, "#b6f5d0")),
  dClawIn: () => baSvg(bC(150, 150, 135, "url(#h)", "#5b6a92") + drWedge(-45, 45, 62, BA_FLOOR) + bBoss(150, 155) + bOk(150, 112) + bT(150, 60, "DANGER") + bT(150, 235, "claws")),
  dClawOut: () => baSvg(bC(150, 150, 135, "url(#h)", "#5b6a92") + drWedge(-45, 45, 134, BA_FLOOR) + bC(150, 150, 60) + bBoss(150, 150) + bOk(150, 55) + bT(150, 240, "claws")),
  dOpen: () => baSvg(`<rect x="12" y="12" width="276" height="276" rx="12" fill="${BA_FLOOR}"/>` + bBoss(150, 45, "Gunner") + bC(150, 190, 16, "#2f8f5b", "#b6f5d0") + bT(150, 195, "You", "#fff", 11) + `<path d="M${150 - 34} ${190 - 34}A48 48 0 1 0 ${150 + 34} ${190 - 34}" fill="none" stroke="#7fc4ff" stroke-width="8"/>` + drArrow(150, 72, 150, 165, "#ff8a80") + bT(222, 140, "opening", "#fff", 13) + bT(150, 268, "circle under your feet", "#fff", 12)),
  dShield: () => baSvg(`<rect x="12" y="12" width="276" height="276" rx="12" fill="${BA_FLOOR}"/><path d="M95 95V205M205 95V205" stroke="#ff8a80" stroke-width="12"/>` + bC(150, 150, 34, "#d9b25f") + bT(150, 155, "Guard", "#1a1408", 13) + bOk(150, 62) + bOk(150, 238) + bT(48, 155, "NON", "#ff8a80", 18) + bT(252, 155, "NON", "#ff8a80", 18)),
  dLanes: () => baSvg([0, 1, 2, 3].map((i) => `<rect x="${20 + i * 65}" y="20" width="65" height="260" fill="${i === 1 ? "url(#h)" : BA_FLOOR}" stroke="#5b6a92"/>`).join("") + `<circle cx="52" cy="75" r="22" fill="none" stroke="#e08a3c" stroke-width="14"/>` + bOk(52, 75) + drArrow(52, 115, 52, 175, "#b6f5d0") + bT(117, 145, "3", "#fff", 26) + bT(117, 165, "hits", "#fff", 13) + bC(182, 75, 29) + drArrow(182, 115, 182, 175) + bT(182, 80, "run", "#fff", 13) + bT(52, 262, "ring", "#fff", 12) + bT(117, 262, "square", "#fff", 12) + bT(182, 262, "circle", "#fff", 12) + bT(247, 262, "4 lanes", "#fff", 11)),
  dBow: () => baSvg(baArena + drWedge(-135, 135) + drArrow(150, 128, 150, 88) + bBoss(150, 150) + bOk(150, 215) + bT(150, 72, "it looks here", "#fff", 13)),
  dSword: () => baSvg(baArena + drWedge(45, 315) + drArrow(150, 128, 150, 102) + bBoss(150, 150) + bOk(150, 72) + bT(150, 235, "DANGER")),
  dTemp: () => baSvg(drTherm(45, 1, "Your temperature: +1") + drTherm(125, -2, "Your curse: −2") + bT(150, 188, "You must reach +2", "#fff", 15) + drTherm(222, 1, "So take a hit of:")),
  dArrows: () => baSvg([60, 120, 180, 240].map((x) => `<path d="M${x} 45V250" stroke="#5b6a92" stroke-width="7"/>`).join("") + `<path d="M60 90H120M120 130H180M180 175H240M60 210H120" stroke="#5b6a92" stroke-width="7"/><path d="M60 45V90H120V130H180V175H240" stroke="#d9b25f" stroke-width="4" fill="none"/>` + drArrow(240, 173, 240, 244, "#d9b25f") + bT(60, 34, "start", "#fff", 13) + bT(240, 272, "end", "#fff", 13)),
  dAlcove: () => baSvg(bC(150, 150, 140, "#4a2a6b") + bC(150, 150, 112, BA_FLOOR) + bC(150, 150, 72, "#4a2a6b") + `<rect x="134" y="18" width="32" height="30" fill="${BA_FLOOR}"/><rect x="134" y="72" width="32" height="32" fill="${BA_FLOOR}"/><rect x="134" y="252" width="32" height="30" fill="${BA_FLOOR}"/><rect x="134" y="196" width="32" height="32" fill="${BA_FLOOR}"/>` + bC(150, 150, 44, BA_FLOOR) + bC(150, 150, 20, "#d9b25f") + bT(150, 154, "Boss", "#1a1408", 11) + bOk(150, 91, "P") + bOk(150, 34, "A") + bT(212, 95, "lane", "#fff", 12) + bT(48, 210, "wall", "#fff", 11)),
  dWill: () => baSvg(drGrid((c, l) => c === 2 || l === 1 || c === 4 || l === 3) + bC(50, 100, 15, "#8f9bb8") + bC(150, 100, 17, "#d9b25f") + drArrow(66, 100, 130, 100) + bC(250, 250, 15, "#8f9bb8") + bC(250, 200, 17, "#d9b25f") + drArrow(250, 236, 250, 220) + [[0, 0], [1, 2], [3, 2], [0, 4], [3, 4]].map(([c, l]) => bOk(drAt(c), drAt(l))).join("")),
  dSteps: () => baSvg(drGrid() + `<path d="M100 150V100H150M150 100H250V68" stroke="#d9b25f" stroke-width="5" fill="none"/>` + bC(100, 150, 18, "#3d7fc4", "#fff") + bT(100, 155, "You", "#fff", 11) + bC(150, 100, 17, "#d9b25f") + bT(150, 105, "2", "#1a1408", 14) + bOk(250, 50, "End") + bT(150, 230, "2 squares, then 3 squares", "#fff", 15) + bT(150, 252, "= 5 in total", "#fff", 15)),
  dGlow: () => baSvg(baArena + bC(98, 135, 82) + `<path d="M40 85L160 190M55 205L145 60M232 60V240" stroke="#e08a3c" stroke-width="6"/>` + bT(98, 235, "cross each other", "#fff", 13) + bOk(262, 150) + bOk(200, 185) + bT(98, 128, "DANGER")),
});

const DRS_ROLE = (r, b, a) => `<tr><td><b>${r}</b></td><td>${b}</td><td>${a}</td></tr>`;
const DRS_PAGES = {
  prep: () => `<h3>What is it?</h3>
    <p>The Savage version of the Bozja raid. 24 to 48 players go in, with 3 hours at most. It is <b>much harder than the Baldesion Arsenal</b>: go with an organized group, which will give you your spot beforehand.</p>
    <h3>What you need</h3>
    <ul><li>A combat job at level 80.</li>
      <li><b>Resistance Rank 15</b> and <b>700,000 mettle</b> in hand. They are only used to unlock entry.</li>
      <li>Having finished the quest “Gods Save the Queen”, then “A Seaside Story”, in Gangos.</li>
      <li>The lost actions and essence for your role (Mementos page).</li></ul>
    <h3>Getting raised</h3>
    <p>Normal raises don't work. If nobody raises you in time, you are <b>thrown out of the raid</b>.</p>
    <ul><li><b>Resistance Reraiser</b>: 70% chance to get back up on your own. Keep it <b>active at all times</b>, and use another after each death.</li>
      <li><b>Lost Arise</b>, by a healer with Pure Essence of the Divine: about 10% chance on each try.</li>
      <li><b>Lost Sacrifice</b>: always raises, but can kill the one who uses it.</li>
      <li><b>A healer's level 3 limit break</b>.</li></ul>
    <h3>The mistake counter</h3>
    <p>Each avoidable attack that hits you can give you a <b>ruin mark</b>. It stays until the end of the fight.</p>
    <div class="tbl-wrap"><table class="hs-table ba-atk"><thead><tr><th>When</th><th>You die at</th></tr></thead><tbody><tr><td>Up to the Queen's Guard</td><td><b>3 errors</b></td></tr><tr><td>From the Bozjan Phantom on</td><td><b>2 errors</b></td></tr></tbody></table></div>
    <h3>The order of the raid</h3>
    ${baOrder(["Slimes and golems, the raid split in two", "<b>Trinity Seeker</b>, then traps", "Dahu (and the duel, for a single player)", "<b>The Queen's Guard</b>", "Bozjan Phantom, then traps", "<b>Trinity Avowed</b>, then traps", "Stygimoloch Lord, hidden", "<b>The Queen</b>"])}
    <p><b>Traps</b>: they are invisible. Stay behind the tanks who have Lost Perception, and only move on the signal.</p>`,
  memento: () => `<p>Your holster is your bag of lost actions. At the entrance, a chest lets you fill it. <b>Once you have jumped into the zone, you can't go back</b>: it must be complete for the whole raid.</p>
    <h3>By role</h3>
    <div class="tbl-wrap"><table class="hs-table dr-role"><thead><tr><th>Role</th><th>Pure Essence</th><th>Main actions</th></tr></thead><tbody>
      ${DRS_ROLE("Tank", "of the Indomitable", "Font of Power, Banner of Honored Sacrifice, Aethershield, Perception")}
      ${DRS_ROLE("Healer", "of the Divine", "Arise, Shell II, Dispel, Spellforge, Steelsting, Banish III")}
      ${DRS_ROLE("Melee", "of the Duelist", "Font of Power, Banner of Honored Sacrifice, Rend Armor")}
      ${DRS_ROLE("Ranged", "of the Fiendhunter", "Font of Power, Banner of Honored Sacrifice or Slash, Dervish")}
      ${DRS_ROLE("Caster", "of the Elder", "Font of Magic, Banner of Honored Sacrifice, Chainspell, Cure IV")}</tbody></table></div>
    <p>This is the Conclave's list; another group may ask for something else. Exact quantities are in <a href="https://drsmementosconclave.crd.co/" target="_blank" rel="noopener"><b>the Conclave's mementos ↗</b></a> (in French).</p>
    <h3>For everyone</h3>
    <ul><li>Several <b>Resistance Reraisers</b>.</li><li>Some <b>Light Curtains</b>: they reflect the orbs' explosions, which kills them. Very useful at the end.</li><li>A <b>Resistance Medikit</b> or antidotes, against poison traps. The Conclave mostly asks tanks for them.</li></ul>
    <h3>What are the support actions for?</h3>
    ${baAtk([["Lost Perception", "Shows the traps around you."], ["Lost Dispel", "Removes a buff from an enemy: Queen's Warrior, Stygimoloch and The Queen."],
      ["Spellforge / Steelsting", "Turns your damage into magic / physical damage. For the Queen's Guard only."], ["Lost Banish III", "The Phantom takes 25% more damage for 1 minute."],
      ["Lost Shell II", "Less magic damage taken. Apply before Trinity Avowed and The Queen."], ["Lost Aethershield", "Damage taken reduced by 30% for the party. Tanks keep it for those same two bosses."]])}
    <p>Bag too small? The quest “Let Me Holster That for You”, in Gangos, makes it bigger.</p>`,
  start: () => `<p>The raid splits into two groups of 24, who play <b>at the same time</b> and must <b>finish together</b>. Here, <b>no offensive lost actions</b> and no big area attacks.</p>
    <p>In both rooms, there are hidden traps: two in the rooms and one in the middle corridor. Even once visible, they stay dangerous.</p>
    <h3>Slime side</h3>
    <p>The goal: blow up a big green slime on each of the 4 green platforms, <b>within 15 seconds of each other</b>.</p>
    ${baAtk([["Green slimes (Viscous Clots)", "A tank holds a big slime on the platform. Small ones are brought to it: at 5 stacks, it explodes. It starts at 2, so it needs 3."],
      ["Red slimes (Sanguine Clots)", "<b>Never let them touch another slime</b>: interrupt their Fusion if needed. They follow the first player who hits them: take them out of the room, to the north or south, and kill them.", 1],
      ["The last small slime", "<b>Wait for the leader's signal</b> before bringing it."], ["Rupture", "All the green ones will explode: run to the gathering point.", 1]])}
    <p>Don't stay in the middle, that is where the slimes appear.</p>
    <h3>Golem side</h3>
    <p>The goal: kill each golem <b>on the platform of its color</b>, in the order <b>blue, green, white, red</b>.</p>
    ${baAtk([["Metamorphose", "The golem changes color. Blue and green: always interrupt it. White and red: let it through <b>just once</b>, then interrupt."],
      ["Blue golem", "It poisons its tank: healers use Esuna right away.", 1], ["Green golem", "It absorbs the small golems to hit harder: the tank keeps their mitigation for that moment."],
      ["White golem", "It is blue at first, and then poisons its tank like the blue one. Once white, it casts a blessing at about 30% HP: kill it before the cast ends."], ["Red golem", "It is green at first. Once red, it targets the first player who hits it, and its hits kill. <b>Stop everything and let the tank start</b>; a ranged player interrupts its casts. Keep it nearly dead until the slime side gives the signal, then the tank brings it onto its platform with their invulnerability.", 1],
      ["Obliterate", "At the end, stun the small golems casting it."]])}
    <p class="muted small">This page mostly comes from the Conclave's guide: the other sources don't explain these two rooms. Everyone's spots are drawn there.</p>`,
  soudee: () => `<p>She changes weapons, and <b>each weapon always starts with the same attack</b>. Stay close to her. The wall at the edge kills.</p>
    ${baFigs(["dSides", "Red aura: in front of or behind her"], ["dCross", "Blue aura: on the diagonals"], ["dBehind", "Normal knockback hit: behind a barrier"], ["dFront", "Same hit + Phantom Edge: in front of a barrier"], ["dRings", "Ground hit: go to the other kind of floor than hers"])}
    <h3>When she changes weapons</h3>
    ${baAtk([["Red aura (greatswords)", "Both her sides are hit. Stand in front of or behind her, well lined up."], ["Blue aura (swords)", "A cross comes out of her. Go to a diagonal."], ["Green aura (fists)", "A beam targets a player: everyone goes in to share it."]])}
    <h3>The rest</h3>
    ${baAtk([["Verdant Tempest", "Damage on everyone."], ["Merciful Arc", "Wide hit on the tank: don't stay in front of her."],
      ["Baleful Onslaught", "On the tank: with two tanks, or with an invulnerability. After Phantom Edge, a single tank takes it."],
      ["Baleful Blade", "Go <b>behind</b> a barrier.", 1], ["Phantom Edge, then the knockback hit", "The attack pushes you back instead: stand <b>in front of</b> a barrier, which holds you.", 1],
      ["Four blades, then Fourfold", "Four swords light up one after the other. Each will cut half the room, <b>in the same order</b>. Stay right next to her and take a small step at each hit. Sometimes it is a clone that strikes."],
      ["Seasons of Mercy", "In order: avoid the tiles on the ground, <b>look away from the orb</b>, avoid the next tiles, then move away from the growing flower."],
      ["Burning Chains", "Marked? Stack first, then move apart when the chain appears."],
      ["Iron Splitter", "She strikes sand or stone: <b>all the floor of that kind</b> explodes. Go to the other kind."],
      ["Dead Iron", "3 marked players: point your cone away from the group, without leaving the right floor."],
      ["Iron Rose", "The clones fire straight beams at players: step out of the line."],
      ["Baleful Firestorm", "Clones land one by one at the edges, then cross the room. Wait in the middle until they have landed, then avoid their lanes <b>in order of arrival</b>. Guides don't all give the same spot: listen to the call."]])}
    <details class="mkt-more"><summary>Order of attacks</summary>${baOrder(["<b>Blades</b>: raidwide, clone, four blades and Mercy Fourfold, Seasons of Mercy, raidwide, fan", "<b>Greatswords</b> (at about 80% HP): red aura, cleave twice, chains, knockback, flame rush, knockback, raidwide", "<b>Fists</b> (at about 61%): green aura, cannon, ground hit, ground hit with the wave twice, cannon, raidwide", "<b>Blades</b> (at about 41%): blue aura, rush, blades and Seasons of Mercy, chains, raidwide, then blades with the ground hit", "<b>Greatswords</b>, with everything mixed: blades, knockback, chains, ground hit"])}
      <p class="muted small">Phantom Edge may or may not come before each cleave and each Overwhelm-type hit. Time limit: about 9 min 15 according to Console Games Wiki.</p></details>
    <p>After the fight, <b>6 traps</b> must be revealed. Wait for the signal.</p>`,
  dahu: () => `<p>A small, fast boss. <b>Never stay in front of it</b>: it charges without warning.</p>
    ${baFigs(["dSlap", "Left-sided Shockwave: right (1), then left (2)"])}
    ${baAtk([["Reverberating Roar", "Circles fall under 3 players, three times in a row. Keep moving."], ["Hot Charge", "It charges straight ahead, with no cast."],
      ["Lava Breath", "A cone in front of it. It can turn: turn the same way, staying behind it."],
      ["Left-sided / Right-sided Shockwave", "It hits the side it announces, <b>then the other right after</b>. Change sides in between."],
      ["Head Down", "The monsters at the edge cross the room in a straight line."],
      ["Spit Flame", "A number from 1 to 4 on you? Go to the marker with the same number. The fire kills the monsters at the edge and <b>opens a safe spot</b> for what comes next."],
      ["Roar / Unfettered Ferocity", "It pushes everyone back. Position yourself to land in an open spot, not on a monster."],
      ["Predator Claws", "The monsters at the edge explode in a circle: stay far from them."],
      ["Combustion", "Two tanks marked: they go to one side (north with the Conclave), the group to the other."],
      ["Crowned Marchosias", "Monsters tethered to the tank hit harder and harder: kill them fast."]])}
    <details class="mkt-more"><summary>Order of attacks</summary>${baOrder(["Roar twice, Hot Charge twice, breath", "Charge, Spit, Charge twice", "Shockwave twice", "Roar, Gouge, breath turning 5 times", "Crowned Marchosias, Scream", "Head Down and Shockwave, twice", "Spit, Head Down, Unfettered Ferocity with Burn", "Breath turning 5 times, Shockwave twice, Hot Charge, breath"])}</details>
    <h3>The duel (a single player)</h3>
    <p>A volunteer can face the <b>Stygimoloch Warrior</b> alone. If they win, they get a big buff for the rest. They must take the golden platform <b>before the raid attacks Dahu</b>.</p>
    <p>It is not for a first run, so it isn't explained here. Everything is in <a href="https://drsguideconclave.crd.co/" target="_blank" rel="noopener">the Conclave's guide ↗</a> (in French).</p>`,
  guards: () => `<p>Four guards: the <b>Knight</b>, the <b>Warrior</b>, the <b>Gunner</b> and the <b>Soldier</b>. Everyone hits all of them down to 80%, then they come back <b>two by two</b>. Their attacks are used again against The Queen: <b>learn them well here</b>.</p>
    <p>In each pair, <b>both must die at the same time</b>. Keep them away from each other, or they grow stronger.</p>
    ${baAtk([["Rapid Sever / Shot in the Dark", "Big hit on the tank."], ["Blood and Bone / Queen's Shot", "Damage on everyone. Often two in a row: healers, get ready."]])}
    <h3>1. Knight and Warrior</h3>
    ${baFigs(["dClawIn", "Claws + shield: hug him, on the side without a claw"], ["dClawOut", "Claws + sword: far from him, on the side without a claw"])}
    ${baAtk([["The bond at the start", "The guards resist physical or magic damage. Healers give the right buff: <b>Spellforge</b> to physical jobs, or <b>Steelsting</b> to magic jobs, depending on the call. Wrong buff on you? Click it to remove it. Raised? You need it again."],
      ["Optimal Play", "Three claws show the sides being hit: go to the side <b>without a claw</b>. Shield: hug him. Sword: move away."],
      ["Optimal Offensive", "He lands in the center. Sword: go to the edge. Shield: you are pushed back from the center, and the central orb goes off to explode at an edge. Start close to the center, <b>on the side opposite the orb</b>.", 1],
      ["Reversal of Forces", "Tethered to the Warrior, you become <b>heavy</b>: you have a visible buff. Otherwise, you are <b>light</b>. Tethered bombs are reversed too."],
      ["Bombs and Above Board", "Everyone floats up. Stand near a bomb <b>of the other weight</b> than you. Light: big bomb, or tethered small one. Heavy: small bomb, or tethered big one.", 1],
      ["Winds of Weight", "Tethered: go into the <b>wind, green</b>. Not tethered: go into the <b>gravity, purple</b>. Come back to the middle quickly.", 1],
      ["Boost", "To remove from the Warrior with Dispel."]])}
    <h3>2. Gunner and Soldier</h3>
    ${baFigs(["dOpen", "Analysis: turn the opening towards the shooter"])}
    ${baAtk([["Reading", "A circle appears under you, <b>open on one side only</b>. Turn the opening towards the Gunner for Queen's Shot, then towards a turret.", 1],
      ["Fireballs and toads", "The balls become toads, jump elsewhere, then explode. Remember the big ones and follow them with your eyes."],
      ["Icy Portent", "Ice: <b>keep moving</b>."], ["Fiery Portent", "Fire: <b>do nothing at all</b>, no moving, attacking or casting."],
      ["Directed turrets", "A tank with their invulnerability takes each shot. Kill the turrets fast, or they kill everyone.", 1],
      ["Double Gambit", "Only the clones <b>tethered</b> to the Soldier really explode. Go to a clone that wasn't tethered."],
      ["Turret's Tour", "The shots go in a straight line, then bounce off the turrets."]])}
    <h3>3. The four shields</h3>
    ${baFigs(["dShield", "Only hit from a side without a shield"])}
    <p>The 4 magic barriers must be broken <b>within 1 minute</b>.</p>
    ${baAtk([["Coat of Arms", "Two sides glow: <b>don't hit from there</b>, or you are pushed back, stunned and take a mistake. The sides change: stop when they change."],
      ["Spiritual Spheres", "12 orbs. Healers stand in their circle with a Light Curtain to kill them. Otherwise everyone deals less damage."],
      ["Spiteful Spirits", "One to the north, one to the south. A tank takes each and <b>they are killed fast</b>, before their cast ends: otherwise they target random players. A red marker on you, tank? Invulnerability.", 1]])}
    <details class="mkt-more"><summary>Order of attacks</summary>${baOrder(["<b>Knight and Warrior</b>: bond, stance, bombs, Pole Reversal, Storm, Above Board, Boost", "Pole Reversal, Winds of Weight, stance, technique, Boost, hits on the tanks, then it loops", "<b>Gunner and Soldier</b>: fireballs and toads, turrets, Analysis, Queen's Shot", "Directed turrets, then Icy Portent or Fiery Portent", "Shadows and turrets, Analysis, Queen's Shot", "Turrets and ricochets, Icy Portent or Fiery Portent, then they kill everyone", "<b>Shields</b>: spheres and side changes, twice"])}</details>`,
  phantom: () => `<p>From here on, <b>2 mistakes and you die</b>. The north and south edges kill. Healers keep <b>Lost Banish III</b> active on it.</p>
    ${baFigs(["dLanes", "What each symbol sends down its lane"])}
    <h3>The lanes</h3>
    <p>The room has 4 lanes. To the north, each has <b>two symbols</b>, one at the bottom and one at the top. Each symbol launches an attack in its lane, and <b>the one that glows goes first</b>.</p>
    ${baAtk([["Orange ring", "The danger is around it: go <b>inside</b> in the north and move down with it."], ["Green circle", "The danger comes down: don't be in its lane."],
      ["Purple square", "The whole lane is hit <b>3 times</b>. After the third hit, it is safe."],
      ["Manipulate Miasma", "First the <b>bottom</b> symbols, then the top ones."], ["Invert Miasma", "First the <b>top</b> ones, then the bottom ones."]])}
    <p><b>The basic method</b>: start north in the ring, go down with it, then wait in the south and slide into a purple lane that has finished its 3 hits.</p>
    <h3>The rest</h3>
    ${baAtk([["Malediction of Agony", "Damage on everyone."], ["Vile Wave", "A large cone towards a random player: go behind it."], ["Excruciation", "Big hit on the tank."],
      ["Ice Spikes", "Stop hitting it until a player uses Dispel."],
      ["Summon (1st time)", "Kill the <b>Bloody Wraiths</b> and <b>heal the Misty Wraiths</b> to 100%. Then quickly interrupt its curse, or it kills everyone.", 1],
      ["Summon (the other times)", "A wraith to the north or south pushes everyone to the other edge. Knockback immunity <b>doesn't work</b>: position yourself to land in the ring."]])}
    <details class="mkt-more"><summary>Order of attacks</summary>${baOrder(["Malediction of Agony", "Weave Miasma, then Manipulate Miasma", "Weave Miasma, then Invert Miasma", "Summon and its three waves, curse to interrupt", "Weave Miasma with the wraith that pushes", "Vile Wave, Malediction of Agony, then it loops"])}<p class="muted small">A good group often kills it before the first Summon.</p></details>
    <p>After the fight, <b>6 traps</b> must be revealed.</p>`,
  avowed: () => `<p>The hardest fight to understand. Everything revolves around <b>your temperature</b>: it must go back to 0, or you die. <b>Shell II</b> before the fight, <b>Aethershield</b> on each Glory of Bozja.</p>
    <h3>Her three weapons</h3>
    ${baFigs(["dBow", "Bow: behind her"], ["dSword", "Sword: in front of her"], ["out", "Staff: far from her"])}
    <p>Nothing is shown on the ground: look at her weapon and stay at medium range. At the start she shows her 3 weapons, then plays <b>the 3rd, the 1st, the 2nd</b>, twice in a row.</p>
    <p class="muted small">Example: she shows staff, bow, sword. The fight will be sword, staff, bow, then sword, staff, bow again.</p>
    <h3>Temperature</h3>
    ${baFigs(["dTemp", "Example with a curse"])}
    <ul><li>You have a temperature from <b>−2 (cold) to +2 (hot)</b>. Take a hit of the opposite sign on purpose to go back to 0. Example: you have +1, take −1.</li>
      <li>Already at 0? Go to a tile that isn't hit.</li>
      <li><b>In the second round</b>, you also have a <b>curse</b>, added at the end. Reach the <b>opposite number</b>: curse −2, finish at +2.</li>
      <li>Going past 2 either way kills you.</li></ul>
    <h3>How to take the right hit?</h3>
    ${baAtk([["Staff", "Stand in the middle for the 4 impacts. They leave hot and cold meteors: go near the one you need. In the second round, clones also shoot: there is a safe tile near each meteor. <b>No spot is neutral</b>: don't raise anyone at that moment.", 1],
      ["Bow", "One side burns: go to the opposite side. Hot and cold arrows follow a maze and each lands on a tile. One tile stays empty: that is the neutral one. In the second round, wait until the clones have fired, then run to the right side.", 1],
      ["Sword", "She and her 3 clones each cut half the room, <b>twice</b>. Look at each sword's temperature. In the second round, you sometimes have to take two hits.", 1]])}
    ${baFigs(["dArrows", "Arrows: they turn at every crossing"])}
    <p>To find your arrow, start from the one you want and <b>turn at every crossing</b>. The path doesn't light up in Savage.</p>
    <h3>The rest</h3>
    ${baAtk([["Glory of Bozja", "Very heavy damage on everyone, with a bleed."], ["Wrath of Bozja", "A hit shared between 3 tanks. Everyone else stays far from the boss's front."],
      ["Quick March", "An arrow on you: at the end of the countdown, you walk <b>2 tiles</b> on your own in that direction. Prepare your starting point."],
      ["Unseen Eye", "Clones at the edge fire in a straight line. Find the tile none of them is aiming at."]])}
    <details class="mkt-more"><summary>Order of attacks, by weapon</summary>${baOrder(["<b>Staff 1</b>: temperature, Quick March, impacts, meteors, Glory", "<b>Staff 2</b>: temperature and curse, impacts, wraiths, meteors, Glory", "<b>Bow 1</b>: Quick March, Spite, flames, temperature, arrows, Glory", "<b>Bow 2</b>: wraiths, flames, temperature and curse, Quick March, arrows, Glory, Spite", "<b>Sword 1</b>: temperature, clones, two cuts, Glory", "<b>Sword 2</b>: temperature and curse, clones, two cuts, Glory"])}<p class="muted small">The order of weapons changes every time. After both rounds, she kills everyone.</p></details>`,
  mino: () => `<p>It must be beaten, or <b>The Queen stays invincible</b>. It is hidden before Trinity Avowed's room: a player steps on a <b>shrinking trap</b>, goes under a gate near a lion statue and opens the way for the others. There are traps behind.</p>
    <h3>The boss</h3>
    ${baAtk([["Foe Splitter", "Hit on the tank: don't stay in front."], ["Vicious Swipe", "It spins and pushes back, without warning. Keep a little distance and don't stand with your back to the edge. Guides disagree: knockback immunity works according to the Conclave, not according to Console Games Wiki."],
      ["Whack", "Three cones in a row towards random players: sidestep each time.", 1], ["1111-tonze Swing", "Huge circle: run to the edge.", 1],
      ["Rapid Bolts", "3 marked players: place your circle at the edge, then come back."], ["Crushing Hoof", "Move away from where it lands."], ["Thunderous Discharge", "Damage on everyone."]])}
    <h3>The 4 small Stygimolochs</h3>
    ${baFigs(["dAlcove", "P = Knockback, A = Draw-in"])}
    <p>At about 70% HP, it goes to the center. A deadly purple wall leaves only <b>two areas</b>: an inner circle and an outer corridor, with small <b>alcoves</b> to the north, east, south and west.</p>
    <ul><li><b>Outside</b>: tanks and melee. <b>Inside</b>: healers. Ranged and casters: where the leader says.</li></ul>
    ${baAtk([["The Stygimolochs", "One tank each. They <b>all turn the same way</b> so they never cross: each hit counts as a mistake, and two that are too close speed up. Kill them to bring the wall down.", 1],
      ["Traps", "They appear in the outer corridor, never in front of an alcove. Some kill, others poison. Tanks set them off with their invulnerability.", 1],
      ["Devastating Bolt", "The whole area is hit <b>except the alcoves</b>: go into an alcove."], ["Rending Bolt", "Circles under your feet: keep moving."],
      ["Knockback", "The boss will <b>push</b> you: start from the alcove on the boss's side.", 1], ["Draw-in", "The boss will <b>pull</b> you: start from the alcove furthest from the boss.", 1],
      ["Ball of Fire", "A player with a Light Curtain stands in its circle to kill it."], ["Ball of Earth", "Remove its buff with Dispel, then kill it fast. Otherwise everyone takes a mistake.", 1]])}
    <details class="mkt-more"><summary>Order of attacks</summary>${baOrder(["Cleave, spin, Whack, swing, Rapid Bolts", "<b>The Stygimolochs</b>: traps, Heave or Attractant, circle and Rending Bolt, twice", "Deflagration, Jet, swing, Jet twice, Crushing Hoof, Whack, cleave, spin, then it loops"])}</details>`,
  queen: () => `<p>Her own attacks, plus those of the Guard. <b>Shell II</b> before the fight, and tanks take turns with <b>Aethershield</b>. The edge kills.</p>
    <h3>Her attacks</h3>
    ${baFigs(["dGlow", "The North Star: away from the lines that cross"], ["hen", "Judgment Blade: get away from the sword side"])}
    ${baAtk([["Empyrean Iniquity", "Very heavy damage on everyone, with a bleed."],
      ["Cleansing Slash", "Two hits on the tank. Tanks alternate or use an invulnerability. If <b>Doom</b> appears, a healer uses Esuna right away.", 1],
      ["the North Star", "3 lines move across the ground. Where two of them cross, a huge explosion. Spot the ones that will meet and go to the side where they don't touch."],
      ["Judgment Blade", "She goes to the edge, then crosses. Go to the side opposite her sword, not on her line."],
      ["Divine Ruination", "A blue line pushes to both sides. Stand on the side where you have the most room, never on the line."],
      ["Fit for a Queen", "She gains 4 buffs: 4 Dispels. Lightning orbs arrive: reflect their hits with a <b>Light Curtain</b>."],
      ["Fulmination", "Stand in a <b>dome</b> left by a destroyed orb. Outside, you die.", 1]])}
    <h3>The chessboards</h3>
    ${baFigs(["dWill", "Queen's Will: move the guards, then trace their crosses"], ["dSteps", "Queen's Edict: count your two moves"])}
    ${baAtk([["Queen's Will (the easy one)", "Two guards have dots above their heads: they move <b>that many tiles</b>, then hit in a cross. It happens twice. Avoid the North Star too."],
      ["Queen's Edict (the hard one)", "You get <b>two moves</b>: 2, 3 or 4 tiles each, never the same number. <b>The one with the shortest time is done first.</b> Meanwhile, 4 guards move two by two, then fire in a straight line. Diagonal tiles count as 2. Too many or too few tiles: you die.", 1],
      ["Gunnhildr's Blades", "Everything explodes except <b>the blue tile</b>. You must reach it with your last move.", 1]])}
    <p><b>How to do Queen's Edict?</b></p>
    <ol><li>Add up your two numbers: <b>5, 6 or 7</b>.</li><li>Find the blue tile. It is to the north or south.</li><li>Stand on a tile that many steps away from it, and that the guards won't hit.</li>
      <li>Make your first move, safe from the lines.</li><li>Then the second, to the blue tile.</li></ol>
    <p>The leader often calls where to start. With the Conclave's method: a <b>black</b> tile for 5 or 7, a <b>white</b> tile for 6. Their guide has pictures and <b>two mini-games to practise</b>.</p>
    <h3>With the Guard</h3>
    ${baAtk([["1. Warrior and Gunner", "Avoid the North Star, go into the wind or the gravity, then turn your opening towards the Gunner, then towards a turret."],
      ["2. Knight and Soldier", "You are pushed back from the center: head for the side Judgment Blade doesn't hit. Then go to an untethered clone, on the right side of the second Blade."],
      ["3. Knight and Gunner", "Go to the side without a claw, near or far depending on the stance, then avoid the shots. The lightning orbs and the dome attack follow."],
      ["4. Warrior and Soldier", "Let the blue line push you (2 tiles) towards the right bomb. Ice: move. Fire: stop. Then float up near a bomb of the other weight."],
      ["5. All the guards", "A long series of heavy damage. Healers: <b>do nothing but heal</b>. Tanks: one Aethershield at the start, the other on the big hit that follows.", 1]])}
    <details class="mkt-more"><summary>Order of attacks</summary>${baOrder(["The big hit, Queen's Will and the North Star", "Cleansing Slash, Iniquity", "Queen's Edict, Gunnhildr's Blades", "Gods Save the Queen, orbs, the dome attack", "Guards 1, Cleansing Slash, Guards 2, Iniquity", "Queen's Edict, Gunnhildr's Blades", "Cleansing Slash, Guards 3, orbs, Fulmination", "Iniquity, Guards 4, Guards 5", "Then she kills everyone"])}</details>
    <h3>And then?</h3>
    <p>Claim your <b>Cerberus</b> mount in the achievements: Battle, then field operations. Even if you are down, you get it if you are still in the room.</p>`,
};
