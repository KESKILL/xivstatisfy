/* ---------- Guides de raid écrits pour l'appli : Arsenal de Baldesion ----------
   Textes et schémas à nous. Faits recoupés : données du jeu (noms français, formes des attaques), Console Games Wiki,
   BA Primer (Light), Materia Raiding. Le guide du Conclave est cité en lien. */
const BA_TABS = [["prep", "🎒 Before you go"], ["path", "🧭 The route"], ["twins", "🌍 Art and Owain"], ["raiden", "⚡ Raiden"], ["av", "🌪️ Absolute Virtue"], ["ozma", "🔮 Proto-Ozma"]];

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
    return baSvg(baArena + bC(150, 150, 46) + p.map(([x, y], i) => i % 2 ? "" : bC(x, y, 33)).join("") + p.map(([x, y], i) => i % 2 ? bC(x, y, 23, "#2f8f5b", "#b6f5d0") + bT(x, y - 1, "Ice", "#fff", 11) + bT(x, y + 12, "OK", "#fff", 11) : bT(x, y + 5, "Fire", "#fff", 13)).join("") + bC(150, 150, 22, "#d9b25f") + bT(150, 154, "Fire", "#1a1408", 12)); },
  hen: () => baSvg(`<clipPath id="a"><circle cx="150" cy="150" r="134"/></clipPath>` + baArena + `<rect x="0" y="0" width="300" height="150" fill="url(#h)" clip-path="url(#a)"/>` + bBoss(26, 150) + `<path d="M26 128V84" stroke="#fff" stroke-width="5"/>` + bT(56, 100, "sword", "#fff", 12) + `<path d="M52 150H262" stroke="#d9b25f" stroke-width="3" stroke-dasharray="8 6"/>` + bT(160, 85, "DANGER", "#fff", 18) + bOk(155, 215)),
  exa: () => baSvg(baArena + [90, 150].map((x) => [70, 120].map((y) => bC(x, y, 25)).join("")).join("") + `<path d="M90 160V205M81 194l9 12l9-12M150 160V205M141 194l9 12l9-12" stroke="#fff" stroke-width="4" fill="none"/>` + bOk(214, 95, "1") + bOk(150, 52, "2") + `<path d="M200 82L172 62M184 62l-13-1l4 12" stroke="#b6f5d0" stroke-width="3" fill="none"/>`),
  stream: () => baSvg(`<path d="M150 15A135 135 0 0 0 150 285Z" fill="url(#h)"/><path d="M150 15A135 135 0 0 1 150 285Z" fill="#26304a" stroke="#5b6a92"/>` + bT(80, 75, "LIGHT") + bT(215, 75, "Dark") + bC(150, 150, 27, "none", "#fff") + bBoss(150, 150) + bT(150, 198, "bracelets", "#fff", 11) + bT(150, 212, "of light", "#fff", 11) + bOk(225, 150)),
  orb: () => baSvg(baArena + bC(78, 205, 34, "#e8ecf5", "#fff") + bT(78, 210, "light", "#1a1408", 13) + bC(222, 205, 34, "#4a1622", "#ff8a80") + bT(222, 256, "dark", "#fff", 14) + bOk(222, 205, "You") + bC(85, 85, 17, "#e8ecf5", "#fff") + bT(85, 90, "orb", "#1a1408", 10) + `<path d="M100 97L206 192" stroke="#fff" stroke-width="3" stroke-dasharray="7 5"/>`),
  star: () => baSvg(baPlate + bC(150, 38, 150, "url(#h)") + `<path d="M95 185V285H205V185" fill="#26304a" fill-opacity="0" stroke="#5b6a92"/>` + baOzma("Star") + bT(150, 125, "DANGER") + bOk(150, 255) + bT(212, 260, "at the back", "#fff", 11)),
  cube: () => baSvg(baPlate + `<rect x="95" y="135" width="110" height="150" fill="url(#h)"/><rect x="20" y="180" width="260" height="34" fill="url(#h)"/>` + baOzma("Cube") + bT(150, 225, "DANGER") + bOk(118, 108, "All") + bOk(182, 108, "MT") + bT(50, 105, "group", "#fff", 13) + bT(50, 121, "on the left", "#fff", 13) + bT(250, 105, "tank", "#fff", 13) + bT(250, 121, "on the right", "#fff", 13)),
  pyra: () => baSvg(baPlate + `<rect x="95" y="60" width="110" height="225" fill="url(#h)"/>` + baOzma("Pyramid") + bT(150, 145, "DANGER") + bOk(55, 197) + bOk(245, 197) + bT(55, 236, "on the ring", "#fff", 11) + bT(245, 236, "on the ring", "#fff", 11)),
  hole: () => baSvg(bC(150, 150, 100, "none", "#5b6a92") + bC(150, 150, 24, "#d9b25f") + bT(150, 154, "Spheroid", "#1a1408", 11) + Array.from({ length: 6 }, (_, i) => bOk(150 + 100 * Math.sin(i * Math.PI / 3), 150 - 100 * Math.cos(i * Math.PI / 3), i + 1)).join("") + bT(150, 200, "6 pads: at least", "#fff", 12) + bT(150, 216, "1 player on each", "#fff", 12)),
};
const baFig = (k, cap) => `<figure class="ba-fig"><div class="strat-img" role="button" tabindex="0" title="Click to enlarge"><img src="${BA_FIG[k]()}" alt="Diagram: ${esc(cap)}"><span class="zoom-hint">⤢</span></div><figcaption>${cap}</figcaption></figure>`;
const baFigs = (...f) => `<div class="ba-figs">${f.map(([k, c]) => baFig(k, c)).join("")}</div><p class="muted small">Simplified diagrams, not to scale. Red = danger, green = where to go. Click to enlarge.</p>`;
const baAtk = (rows) => `<div class="tbl-wrap"><table class="hs-table ba-atk"><thead><tr><th>Attack</th><th>What to do</th></tr></thead><tbody>${rows.map(([n, d, k]) => `<tr${k ? ' class="ba-kill"' : ""}><td><b>${n}</b>${k ? ` <span class="ba-tag">☠ deadly</span>` : ""}</td><td>${d}</td></tr>`).join("")}</tbody></table></div>`;
const baOrder = (l) => `<ol class="ba-order">${l.map((x) => `<li>${x}</li>`).join("")}</ol>`;

const BA_PAGES = {
  prep: () => `<h3>What is it?</h3>
    <p>The Arsenal is Eureka's final raid. It takes place <b>in Hydatos</b>, with up to 56 players and 4 boss fights. Each boss has little to handle, but one death can end your run. That is why people go with an organized group, often on Discord with voice to listen in.</p>
    <h3>What you need</h3>
    <ul><li>A combat job, <b>elemental level 60</b> and the Eureka story finished.</li>
      <li>Having spoken to the expedition's scholar in Hydatos to unlock the Arsenal.</li>
      <li>Logos actions (table below) and a few <b>Eureka Potions</b>.</li></ul>
    <h3>The rule to remember: no normal raises</h3>
    <ul><li><b>Spirit of the Remembered</b>: 70% chance to get back up on your own. Keep it <b>active at all times</b> and bring a spare.</li>
      <li><b>Sacrifice</b>: a player gives their life to raise another.</li>
      <li><b>A healer's level 3 limit break</b>, rarely ready before the last boss.</li></ul>
    <p>If you die, <b>don't accept the return to camp</b>: your run would be over. Wait for someone to raise you.</p>
    <h3>Which Logos actions?</h3>
    <p>The raid leader has the final word. For a first time, everyone brings Spirit of the Remembered, plus:</p>
    <div class="tbl-wrap"><table class="hs-table"><thead><tr><th>Role</th><th>Wisdom</th></tr></thead><tbody>
      <tr><td>Main tank</td><td>Wisdom of the Guardian (or of the Elder)</td></tr><tr><td>Off tank</td><td>Wisdom of the Martialist</td></tr>
      <tr><td>Healer</td><td>Wisdom of the Ordained or of the Templar</td></tr><tr><td>DPS</td><td>Wisdom of the Skirmisher</td></tr></tbody></table></div>
    <p>A few volunteers also bring: <b>Perception L</b> (to see traps), <b>Dispel</b> and <b>Feint</b> (to remove the bosses' buffs and evasion), <b>Protect</b> and <b>Shell</b> (to protect everyone).</p>
    <h3>The magia board</h3>
    <p>The command <code>/magiaauto</code> turns the board on its own. Stay on <b>attack</b>, unless you are a tank: then switch to <b>defence</b>.</p>`,
  path: () => `<h3>1. Ovni, then the portals</h3>
    <ol><li>The group waits for the <b>“I Don't Want to Believe”</b> FATE (the boss Ovni). Hit it to get the gold medal and <b>stay in the zone</b> when it dies. Without that, no entry.</li>
      <li>If you are dead just before the end, only accept the raise <b>after</b> the rewards.</li>
      <li>You then have 10 minutes to enter. Go to the portal spot your leader gave you.</li>
      <li>After 3 minutes, <b>blue</b> portals appear. <b>Don't touch them</b>: taking one makes a red portal vanish somewhere else.</li>
      <li>3 minutes later they turn <b>red</b>: go in. Each portal only takes one person.</li></ol>
    <details class="mkt-more"><summary>Ovni's attacks</summary>${baAtk([
      ["Ion Shower", "Marked? Move away from everyone. Not marked? Don't stay next to the player who is.", 1],
      ["Intake", "It pulls everyone in, then follows with an oscillation or a mega-storm."],
      ["Concussive Oscillation", "Large circle around it: move away."],
      ["Mega-storm", "The ring around it is hit: stay under it, or go very far."],
      ["Fluorescence", "It buffs itself: a player removes it with Dispel."]])}</details>
    <h3>2. The entrance</h3>
    <p>Turn on Spirit of the Remembered and your Wisdom, then wait for Protect and Shell. The raid splits in two: <b>Art to the west, Owain to the east</b>. Once you are down, you can't change sides.</p>
    <h3>3. In the corridors</h3>
    <ul><li><b>Invisible traps</b>: stay behind the players who can see them. The big ones kill you in one hit.</li>
      <li><b>Only the tank pulls monsters.</b> Avoid big area attacks, they wake up more.</li></ul>
    <h3>4. After Raiden: the portal and the 6 rooms</h3>
    <ol><li>Absolute Virtue is there, but <b>invincible</b>: don't attack it. The players who can see traps look for a hidden portal in one of the nearby rooms.</li>
      <li>Behind it are 6 rooms: one team per room. <b>A deadly trap is hidden next to the pad</b>: stay away until your team has spotted it, or the tank has set it off with their invulnerability.</li>
      <li>On the leader's signal, a tank steps on the pad in each room.</li>
      <li>The doors close and 2 monsters appear: kill them.</li>
      <li>Outside, the support team does the <b>“The Baldesion Arsenal: Expedition Support”</b> FATE. If it succeeds, Absolute Virtue loses its invincibility and 8 more players can enter.</li></ol>
    <details class="mkt-more"><summary>Are you in the support team? (boss Tristitia)</summary>${baAtk([
      ["Buffs on herself", "Remove with Dispel, above all the one that makes her hits critical: otherwise her Meteor kills everyone. The other one reflects your damage.", 1],
      ["Tornado then wind (or the reverse)", "One hits far, the other hits close. Both go off in a row: under the boss then out, or the reverse."],
      ["Hit in front of her", "Don't stay in front unless you are a tank."]])}<p>Keep Feint on her, she evades a lot.</p></details>
    <h3>5. The end</h3>
    <p>Absolute Virtue, a corridor with two big birds to stun (they can strip your Spirit of the Remembered), then Proto Ozma.</p>`,
  twins: () => `<p>Two bosses <b>at the same time</b>, in two rooms. They must be fought together: each one stays stuck at 1 HP until the other gets there. Wait for the signal to attack: if only one is engaged, the other joins it and they kill everyone.</p>
    <h3>Art (to the west) · earth element</h3>
    ${baFigs(["out", "Legendcarver: move away"], ["in", "Legendspinner: hug the boss"])}
    ${baAtk([["Thricecull", "Big hit on the tank."], ["Acallam na Senorach", "Damage on everyone: healers, get ready."],
      ["Mythcall", "Spears appear and <b>repeat Art's next attack right after him</b>. Legendcarver: move away from Art, then from the spears. Legendspinner: hug Art, then run and hug a spear."],
      ["Legendary Geas", "Dodge the circle, then <b>stop moving</b> when the ground turns black, or you get slowed. Then dodge the lines."],
      ["Pitfall", "Art jumps: move away from where he lands. If an area follows you, run around the room, away from others, without stopping."],
      ["Circle on you", "Move away from others until it explodes."]])}
    <details class="mkt-more"><summary>Order of attacks</summary>${baOrder(["Thricecull", "Legendcarver and Legendspinner, one after the other", "Acallam na Senorach", "Spears, then Legendcarver or Legendspinner (Art, then the spears)", "Acallam na Senorach", "Thricecull", "Spears, then Legendcarver or Legendspinner", "Then it loops, with Legendary Geas and Pitfall added"])}</details>
    <h3>Owain (to the east) · fire and ice elements</h3>
    ${baFigs(["owain", "Owain on fire: go to an ice spear"])}
    ${baAtk([["Thricecull", "Big hit on the tank."], ["Acallam na Senorach", "Damage on everyone."],
      ["Elemental Shift", "Watch whether he turns to fire or ice, and find the spears of the other element."],
      ["Elemental Magicks", "Owain and the spears <b>of the same element</b> explode together. Go to a spear of the <b>opposite element</b>."],
      ["Spiritcull", "Red triangle on you: stack with the other triangles. Circle on you: move away from everyone."],
      ["The hands", "Tethered to you? <b>Look at it</b> to stop it and get close without touching it: it loses its protection. The others kill it then."],
      ["Pitfall", "He jumps: move away from where he lands. If you have a circle on you, move away from others too."]])}
    <details class="mkt-more"><summary>Order of attacks</summary>${baOrder(["Thricecull", "Acallam na Senorach", "Spears (they arrive)", "Elemental Shift, then Elemental Magicks", "Thricecull", "Acallam na Senorach", "Elemental Shift, then Elemental Magicks", "Thricecull", "Spiritcull", "Then it loops, with the hands and Pitfall added"])}</details>`,
  raiden: () => `<p>Lightning element. The easiest one if you listen to the calls, but <b>two attacks kill in one hit</b>.</p>
    ${baFigs(["hen", "Lateral Zantetsuken: get away from the sword side"], ["in", "Whirling Zantetsuken: hug the boss"], ["exa", "Cloud to Ground: beside it (1), then behind it (2)"])}
    ${baAtk([["Spirits of the Fallen", "Damage on everyone."], ["Shingan", "Hit on the tank."],
      ["Thundercall", "The edge of the room becomes electrified until the end. Don't touch it again."],
      ["Ame-no-Sakahoko", "Huge circle around him, then he jumps back. Go far right from the start."],
      ["Sen Zantetsuken", "He raises his sword: the whole room is hit <b>except under him</b>. Run to him."],
      ["Lateral Zantetsuken", "He vanishes and comes back at an edge. Everyone stacks in the middle, waits for the circles on the ground, then runs to the side <b>opposite his sword</b>.", 1],
      ["Lancing Bolt", "6 players marked with a big circle: place them at the edge, without overlapping. Swords appear."],
      ["Ultimate Zantetsuken", "Kill all the swords before the cast ends. Leave the boss and hit them.", 1],
      ["Booming Lament", "Circle on the ground. Wait a little before going back in, it explodes late."],
      ["Cloud to Ground", "Circles advance in a line. Stand next to a circle that just appeared, then step in behind it."],
      ["Bitter Barbs", "Chained to someone? Move apart until the chain breaks. Circles appear on the ground at the same time: avoid them."],
      ["For Honor", "He lowers his sword, then strikes around him <b>with no visible area on the ground</b>: move away."],
      ["Levinwhorl", "Very heavy damage on everyone: shields."]])}
    <details class="mkt-more"><summary>Order of attacks</summary>${baOrder(["Spirits of the Fallen, Shingan", "Thundercall", "Ame-no-Sakahoko, then Whirling Zantetsuken", "The same ones in a loop, until about 70% HP or one full cycle", "Lateral Zantetsuken with the circles on the ground", "Spirits of the Fallen", "Lancing Bolt, then Ultimate Zantetsuken", "Spirits of the Fallen, Booming Lament", "Then it loops, with Cloud to Ground, Bitter Barbs, For Honor and Levinwhorl added"])}</details>`,
  av: () => `<p>Wind element. The whole fight comes down to one sentence: <b>look at the color of its bracelets and go to the other color</b>. One player must keep Feint on it.</p>
    ${baFigs(["stream", "Impact Stream: go to the other color"], ["orb", "Light orb: go into a dark circle"])}
    ${baAtk([["Meteor", "Damage on everyone."], ["Auroral Wind", "Hit on the tank, with a small area: don't stay next to them."],
      ["Sarva", "It changes its bracelets: <b>light or dark</b>. Remember the color."],
      ["Hostile Aspect", "Circles on the ground. Those <b>in the color of the bracelets</b> grow a lot: move away from them."],
      ["Impact Stream", "The room splits into two colors. Go to the side <b>opposite</b> its bracelets. Even on the right side it hurts: be well healed.", 1],
      ["Medusa Javelin", "Large cone on a random player. Stay close to the boss to dodge it easily."],
      ["Turbulent Aether", "An orb is following you? Go into a circle of <b>the other color</b> and let it touch you. Dodge the Javelin first. Too late to get there? Take the orb alone in a corner."],
      ["The 3 clones", "It jumps: move away from the landing spots. Each clone then does an Impact Stream, one after the other. The split on the ground points to the one attacking. Stay near the middle to change sides fast.", 1],
      ["Explosive Impulse", "It lands again: run as far as you can."],
      ["Call Wyvern", "Two lightning monsters: kill them fast, or the whole raid loses damage."]])}
    <details class="mkt-more"><summary>Order of attacks</summary>${baOrder(["Meteor", "Raidwide, then Hostile Aspect", "Medusa Javelin", "Raidwide, then Impact Stream", "Auroral Wind", "Raidwide, then Hostile Aspect (two colors)", "Turbulent Aether, with the Javelin during the orbs", "Auroral Wind, then Meteor twice", "The 3 clones, then Explosive Impulse", "Medusa Javelin, Auroral Wind", "Then it loops, with Call Wyvern added"])}
      <p class="muted small">Time limit: about 7 min 20 according to Materia Raiding.</p></details>`,
  ozma: () => `<p>Lightning element. The raid is spread over <b>3 platforms</b> linked by a ring. Ozma changes shape, and <b>each shape means a move</b>. Watch the edge: falling means dying. If Spirit of the Remembered brings you back, you restart from the starting platform.</p>
    ${baFigs(["star", "Star: go to the back"], ["cube", "Cube: stay close to Ozma"], ["pyra", "Pyramid: go to the sides"], ["hole", "Sphere: go to your pad"])}
    <h3>The 4 shapes</h3>
    ${baAtk([["Sphere · Black Hole", "6 pads light up. There must be <b>at least one player on each</b>, and everyone else on a pad too. Otherwise you are thrown out, and you won't get the mount. Go to the one you were given, even if you lose damage.", 1],
      ["Star", "Large circle around Ozma: go to the back. Then stay <b>all stacked</b> to share its hits."],
      ["Cube", "Everything is hit except close to Ozma. Then the tank goes <b>right</b> and the group <b>left</b>, to avoid the laser aimed at the tank."],
      ["Pyramid", "A beam crosses the platform: go onto the ring, on one side or the other. Then one healer stays alone at the back to take the bleed."]])}
    <h3>What gets added</h3>
    ${baAtk([["Ozmashade", "A copy appears <b>at the back</b> of your platform and takes a shape too. Watch both: the shadow usually goes first, then Ozma."],
      ["Meteor to place (purple circle on you)", "Place it where your leader said, then kill the monster that comes out. Placed badly, it can kill the whole platform. Spots vary between groups: <b>ask before the fight</b>.", 1],
      ["Acceleration Bomb", "When the countdown reaches 0, <b>do nothing at all</b>: no moving, attacking or casting. Move away from others first if you have time."],
      ["Falling Star", "You are pushed back from the middle of the platform. Position yourself to slide towards the front or the back, never towards the edge."],
      ["Holy", "Small push from Ozma: don't stay at the edge."],
      ["Meteor to share", "Stack up, <b>except the main tank</b>, who stays apart."],
      ["Orbs (during Cube)", "Off tanks run into them, on the right of the platform, with their mitigation. Nobody else touches them."]])}
    <p>Thrown out anyway? <b>Don't leave your team or Hydatos</b>: it can help the raid get the limit break.</p>
    <h3>In what order?</h3>
    <p>The first shape is always the <b>Star</b>. After that it is random, going back to Sphere for Black Hole. Time limit: about 10 min 30 according to Materia Raiding.</p>
    <h3>And then?</h3>
    <p>Claim your mount in the achievements: Battle, then field operations.</p>`,
};
// Les guides de la page Guides : nom, onglets, pages, clé de l'onglet mémorisé, sources (DRS_* est dans drs.js, FT_* dans ft.js, FM_* dans ftm.js, CA_* dans car.js)
const raidGuides = () => ({
  ba: { name: "Baldesion Arsenal (BA)", tabs: BA_TABS, pages: BA_PAGES, store: "baTab", conclave: "https://baguideconclave.crd.co/",
    src: `<a href="https://ffxiv.consolegameswiki.com/wiki/The_Baldesion_Arsenal" target="_blank" rel="noopener">Console Games Wiki ↗</a>, <a href="https://fexlazhed.github.io/BA-primer" target="_blank" rel="noopener">BA Primer ↗</a> and <a href="https://materiaraiding.pages.dev/fieldops/baldesionarsenal" target="_blank" rel="noopener">Materia Raiding ↗</a>` },
  drs: { name: "Delubrum Reginae Savage (DRS)", tabs: DRS_TABS, pages: DRS_PAGES, store: "drsTab", conclave: "https://drsguideconclave.crd.co/", more: ["https://drsmementosconclave.crd.co/", "Conclave mementos"],
    src: `<a href="https://ffxiv.consolegameswiki.com/wiki/Delubrum_Reginae_(Savage)" target="_blank" rel="noopener">Console Games Wiki ↗</a> and <a href="https://materiaraiding.pages.dev/fieldops/drs" target="_blank" rel="noopener">Materia Raiding ↗</a>` },
  ft: { name: "Forked Tower: Blood (FTB)", tabs: FT_TABS, pages: FT_PAGES, store: "ftTab", conclave: "https://ftguideconclave.crd.co/",
    src: `<a href="https://ffxiv.consolegameswiki.com/wiki/The_Forked_Tower:_Blood" target="_blank" rel="noopener">Console Games Wiki ↗</a> and <a href="https://materiaraiding.pages.dev/fieldops/forkedtower" target="_blank" rel="noopener">Materia Raiding ↗</a>` },
  ftm: { name: "Forked Tower: Magic, Extreme (FTM)", tabs: FM_TABS, pages: FM_PAGES, store: "ftmTab", conclave: "https://ftguideconclave.crd.co/",
    src: `Console Games Wiki (<a href="https://ffxiv.consolegameswiki.com/wiki/The_Forked_Tower:_Magic_(Extreme)" target="_blank" rel="noopener">extreme ↗</a>, <a href="https://ffxiv.consolegameswiki.com/wiki/The_Forked_Tower:_Magic" target="_blank" rel="noopener">normal ↗</a>) and <a href="https://ftmex.kaia.tools/" target="_blank" rel="noopener">Kaia Tools ↗</a>` },
  car: { name: "The Cloud of Darkness, Chaotic (CAR)", tabs: CA_TABS, pages: CA_PAGES, store: "carTab", conclave: "https://carguideconclave.crd.co/",
    src: `Console Games Wiki (<a href="https://ffxiv.consolegameswiki.com/wiki/The_Cloud_of_Darkness_(Chaotic)" target="_blank" rel="noopener">raid page ↗</a>), wtfdig (<a href="https://wtfdig.info/71/chaotic" target="_blank" rel="noopener">positions ↗</a>)` },
});
const raidGuideKey = () => { const k = localStorage.getItem("raidGuide"); return Object.hasOwn(raidGuides(), k) ? k : "ba"; };
// Cartes du choix de l'instance : [abréviation, nom, où, joueurs, image du jeu]
const RAID_CARDS = {
  ba: ["BA", "Baldesion Arsenal", "Eureka Hydatos", "56 players max", 112338],
  drs: ["DRS", "Delubrum Reginae (Savage)", "Bozja", "24 to 48 players", 112418],
  ft: ["FTB", "The Forked Tower: Blood", "South Horn", "24 to 48 players", 112593],
  ftm: ["FTM", "Forked Tower: Magic, Extreme", "North Horn", "12 to 48 players", 112662],
  car: ["CAR", "The Cloud of Darkness (Chaotic)", "Alliance raid", "24 players", 112586],
};
const raidTabParts = (l) => { const i = l.indexOf(" "); return [l.slice(0, i), l.slice(i + 1)]; };
function raidGuidesHtml() {
  const all = raidGuides(), key = raidGuideKey(), g = all[key], saved = localStorage.getItem(g.store);
  const i = Math.max(0, g.tabs.findIndex(([k]) => k === saved)), t = g.tabs[i][0], pv = g.tabs[i - 1], nx = g.tabs[i + 1], card = RAID_CARDS[key];
  return `<div class="ba-guide gp">
    ${picCards(g.tabs.map(([k, l]) => [k, raidTabParts(l)[1], picRaid(g, key, k)]), "ba-tab", t, { label: "Parts of the guide", cls: "rg-parts" })}
    <div class="panel su-guide"><p class="rg-crumb">Part ${i + 1} of ${g.tabs.length}</p><h2 class="ba-title">${raidTabParts(g.tabs[i][1])[1]}</h2>
      <p class="ba-warn">Nobody has checked this guide in game yet: <b>in the raid, always follow your leader's calls</b>. Positions change between groups.</p>
      ${g.pages[t]()}
      <div class="rg-steps">${pv ? `<button class="ghost small" data-ba-tab="${pv[0]}">← ${raidTabParts(pv[1])[1]}</button>` : "<span></span>"}${nx ? `<button class="primary small" data-ba-tab="${nx[0]}">${raidTabParts(nx[1])[1]} →</button>` : ""}</div>
      <p class="muted small">Text and diagrams made for this app. For details and positions: <a href="${g.conclave}" target="_blank" rel="noopener">Conclave d'Exploration guide ↗</a>${g.more ? ` and <a href="${g.more[0]}" target="_blank" rel="noopener">${g.more[1]} ↗</a>` : ""} (in French). Facts cross-checked with game data, ${g.src}.</p></div></div>`;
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
