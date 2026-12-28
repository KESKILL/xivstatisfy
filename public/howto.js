/* ---------- « Comment l'obtenir » : un mode d'emploi pas à pas pour chaque objet des collections.
   Les faits viennent de /data/howto.json (quêtes, missions, vendeurs, recettes…), les phrases sont composées ici. ---------- */
let howData = null, howWait = null;
const loadHow = () => howWait ||= getJson("/data/howto.json").then((d) => { howData = d; }, (e) => { howWait = null; throw e; });
const hwNum = (n) => String(n).replace(".", ",");
const hwPos = (x, y) => x ? ` (X : ${hwNum(x)} Y : ${hwNum(y)})` : "";
const hwLow = (s) => String(s || "").toLowerCase().replace(/\u00ad/g, "").replace(/[’`]/g, "'").replace(/\s+/g, " ").trim();
const hwQ = (s) => `« ${s} »`;
const hwDe = (s) => /^[aeiouyàâéèêëîïôûh]/i.test(s) ? `d'${s}` : `de ${s}`;
const hwAmount = (n) => Number(n).toLocaleString("fr-FR");
const hwPlural = (name, n) => n < 2 || /[sxz]$/.test(name.split(" ")[0]) ? name : name.replace(/^(\S+?)(al|eau|\S)(?= |$)/, (m, a, b) => b === "eau" ? a + "eaux" : b === "al" ? a + "aux" : m + "s").replace(/^(assignats) (mauve|blanc|orange|pourpre|jaune)(?= )/, (m, a, b) => b === "orange" ? m : `${m}s`);
const hwCost = (c) => c.map(([n, q]) => [/^[A-ZÉ]{2}/.test(n) ? n : n[0].toLowerCase() + n.slice(1), q]).map(([n, q]) => `${hwAmount(q)} ${n === "gils" ? "gils" : hwPlural(n, q)}`).join(" + ");

// Une quête : où la prendre, et la série à faire avant
function hwQuest(id, verb = "Prends la quête") {
  const Q = howData.quest, q = Q[id];
  if (!q) return [];
  const lv = (x) => x.l > 1 ? `niveau ${x.l}` : "sans niveau minimum", at = (x) => x.w ? ` : parle à ${x.w}${x.p ? `, ${x.p}${hwPos(x.x, x.y)}` : ""}` : x.p ? ` : ${x.p}${hwPos(x.x, x.y)}` : "";
  const who = `${lv(q)}${q.j ? `, ${q.j}` : ""}`;
  if (q.m) return [`C'est une quête de l'épopée, ${hwQ(q.n)} (${who})${at(q)}. Tu la feras forcément en avançant dans l'histoire principale.`];
  const chain = [], seen = new Set([+id]); let msq = null, cur = q;
  while (cur?.r && chain.length < 80) { const n = cur.r.find((r) => !seen.has(r) && Q[r]); if (!n) break; seen.add(n); if (Q[n].m) { msq = Q[n]; break; } chain.unshift(Q[n]); cur = Q[n]; }
  const out = [];
  if (msq) out.push(`Avance dans l'épopée jusqu'à avoir fini ${hwQ(msq.n)} (niveau ${msq.l}).`);
  if (chain.length) {
    out.push(`Commence la série par ${hwQ(chain[0].n)} (niveau ${chain[0].l})${at(chain[0])}.`);
    const mid = chain.slice(1);
    if (mid.length) out.push(mid.length <= 6 ? `Enchaîne avec ${mid.map((x) => hwQ(x.n)).join(", puis ")}.` : `Suis les ${mid.length} quêtes suivantes, jusqu'à ${hwQ(mid[mid.length - 1].n)}. Le journal te mène de l'une à l'autre.`);
  }
  out.push(`${verb} ${hwQ(q.n)} (${who})${at(q)}.`);
  return out;
}
// Une mission : la débloquer, y entrer, la finir vite
const HW_KIND = { 2: "le donjon", 4: "le défi", 5: "le raid", 9: "le donjon au trésor", 21: "le donjon sans fond", 28: "le raid fatal", 29: "le raid", 30: "le donjon", 37: "le raid chaotique" };
function hwOpen(id) {
  const m = howData.inst[id], out = [];
  if (!m) return out;
  if (m.q && !m.b) { const q = howData.quest[m.q]; out.push(...(q?.m ? [`Débloque-le en suivant l'épopée : il s'ouvre avec ${hwQ(q.n)} (niveau ${q.l}).`] : hwQuest(m.q, "Débloque la mission avec la quête"))); }
  else if (m.b || /\((extrême|fatal|irréel)\)/.test(m.n) || m.t === 28) {
    const q = howData.quest[m.q];
    out.push(q ? `Termine d'abord ${q.m ? "l'épopée jusqu'à" : "la quête"} ${hwQ(q.n)} (niveau ${q.l}${q.m || !q.w ? "" : `, ${q.w}, ${q.p}${hwPos(q.x, q.y)}`}).` : m.t === 28 ? "Bats d'abord le dernier combat sadique demandé, de la même extension." : "Termine d'abord la version normale du combat et l'épopée de son extension.");
    out.push(`Parle ensuite au Ménestrel errant${m.b && m.b !== "?" ? ` (${m.b})` : " de l'extension"} : c'est lui qui ouvre ce combat.`);
  } else if (/alternatif/i.test(m.n)) out.push("Termine d'abord tous les boss de la version à embranchements, puis parle à Osmon, à Vieille Sharlayan.");
  return out;
}
function hwEnter(id) {
  const m = howData.inst[id];
  if (!m) return "";
  const old = m.u && m.l < 100;
  const req = [`niveau ${m.l}`, m.i ? `équipement ${m.i}` : "", m.s ? `${m.s} joueurs` : ""].filter(Boolean).join(", ");
  return `Inscris-toi à ${hwQ(m.n)} dans l'outil de mission (${req}).` + (m.t === 28 ? " Il faut un groupe complet déjà formé." :
    old ? ` Pour aller vite, forme un groupe avec l'option ${hwQ("Sans restriction")} : ton niveau n'est plus réduit${m.l <= 60 && m.t !== 28 ? ", et un personnage de niveau 100 bien équipé le finit souvent seul" : m.l <= 80 && m.t !== 28 ? ", et quelques personnages de niveau 100 bien équipés suffisent" : ""}.`
      : /extrême|sadique|chaotique/.test(m.n) ? " Passe par la recherche d'équipe : demande un groupe de farm une fois que tu connais le combat." : "");
}
const hwLoot = (w, m) => !w ? "" : w.b ? `Il peut tomber sur ${w.b.join(" ou ")}${w.c ? ", ou dans un coffre du parcours" : ""}.` : `Il se trouve dans ${w.c.length > 1 ? `l'un des ${w.c.length} coffres du parcours :` : "le coffre du parcours"}${w.c.slice(0, 4).map(([x, y]) => hwPos(x, y)).join(" ;")}. Fouille-les tous : un coffre oublié ne se rattrape pas.`;
const hwRoll = (m) => m?.s === 24 ? "À 24, chaque butin se tire aux dés dans ton alliance." : "Le butin se tire aux dés entre tous ceux qui le veulent. Seul ou entre amis, il est pour toi.";

// Monnaies : comment les gagner, et le bouton utile
const HW_CUR = [
  [/^gils?$/i, "Les gils se gagnent avec les missions aléatoires, les ventes au marché, les servants et les cartes au trésor.", "guide:gils"],
  [/point de célébrité/i, "Ces points se gagnent dans les activités du Gold Saucer.", "guide:goldsaucer"],
  [/devise du gold saucer/i, "Cette monnaie se gagne dans les activités du Gold Saucer.", "guide:goldsaucer"],
  [/PGS|points? du gold saucer/i, "Les PGS se gagnent au Gold Saucer : Mini Cactpot chaque jour, Jumbo Cactpot chaque semaine, JACTA toutes les 20 minutes et défis de la semaine.", "guide:goldsaucer"],
  [/bons? de livraison de gemmes/i, "Ces bons s'achètent avec des gemmes bicolores, gagnées dans les ALÉA à partir de Shadowbringers. Ils se revendent aussi au marché : compare.", "tool:devises"],
  [/gemmes? bicolores?/i, "Les gemmes bicolores se gagnent en finissant des ALÉA en or dans les zones de Shadowbringers, Endwalker et Dawntrail. Tu en portes 1 500 au plus.", "tool:devises"],
  [/crista(l|ux)[- ]troph/i, "Les cristaux-trophées sont des récompenses de la série JcJ en cours : tous les modes JcJ font monter ton niveau de série, même en perdant. Réclame-les ensuite dans ton profil JcJ.", "guide:jcj"],
  [/marques? de loup/i, "Les marques de loup se gagnent dans tous les modes JcJ, même en perdant.", "guide:jcj"],
  [/assignats? d'azurée/i, "Les assignats d'Azurée se gagnent à Azurée (Ishgard) en livrant des objets fabriqués ou récoltés au Diadème, à partir du niveau 20.", "guide:artisan"],
  [/assignats? insulaires?/i, "Les assignats insulaires se gagnent sur ta Félicité insulaire : fabriques, récoltes et élevage.", "tool:isle"],
  [/assignats? \S+ (de récolteur|d'artisan)/i, "Les assignats se gagnent en livrant des objets de collection au Comptoir des collectionnables, dans chaque grande ville.", "guide:commandes"],
  [/avoirs? de (cavalier|cor)/i, "Les avoirs s'achètent avec des assignats orange, gagnés en livrant des objets de collection de niveau 100.", "guide:commandes"],
  [/jetons? de hauts faits/i, "Tu reçois un jeton de hauts faits tous les 50 points de hauts faits.", "guide:hautsfaits"],
  [/insignes? alliés?/i, "Les insignes alliés se gagnent avec la chasse d'A Realm Reborn : contrats du jour à ta grande compagnie, et cibles d'élite.", "tool:hunt"],
  [/insignes? centurio/i, "Les insignes Centurio se gagnent avec la chasse de Heavensward et Stormblood : contrats du jour et cibles d'élite.", "tool:hunt"],
  [/insignes? de chasse/i, "Les insignes de chasse se gagnent avec la chasse à partir de Shadowbringers : contrats du jour et cibles d'élite. Suivre un train de chasse va le plus vite.", "tool:hunt"],
  [/journa(l|ux) de membre/i, "Ces journaux viennent des contrats de chasse d'élite de la semaine, un par contrat fini.", "tool:hunt"],
  [/mémoquartz allagois mathématique/i, "Ces mémoquartz se gagnent dans les missions de niveau 100 et les missions aléatoires.", "guide:routine"],
  [/mémoquartz.*(inhabituel|orthos)/i, /orthos/i, ""],
  [/mémoquartz allagois/i, "Les mémoquartz poétiques se gagnent dans toutes les missions de niveau 50 et plus, surtout les missions aléatoires du jour. Tu en portes 2 000 au plus.", "guide:routine"],
  [/sceaux? de compagnie/i, "Les sceaux se gagnent dans les ALÉA, en donnant de l'équipement à ta grande compagnie (livraison d'expert) et avec les mandats. Il faut un certain grade pour certains achats.", "guide:gils"],
  [/partition(s)? fripée/i, "Ces partitions tombent dans les trois raids en alliance de Vana'diel, une par semaine et par raid.", "guide:donjons"],
  [/crédits? cosmiques?/i, "Les crédits cosmiques se gagnent avec les missions d'exploration cosmique, en artisan ou en récolteur.", "guide:cosmique"],
  [/attestations? d'exploration/i, "Ces attestations se gagnent avec les missions de cette planète en exploration cosmique.", "guide:cosmique"],
  [/folioles? irréelles?/i, "Les folioles irréelles se gagnent avec les Faux Hollows, une fois par semaine : bats le défi irréel du moment, puis joue la grille.", "tool:khloe"],
  [/certificats? de mérite/i, "Ces certificats viennent du carnet des Aventures imaginaires, chaque semaine, chez Khloe Aliapoh, à Idyllée (X : 5,8 Y : 6,1) : plus tu alignes de cachets, meilleur est le certificat proposé.", "tool:khloe"],
  [/fragments? de casque/i, "Ces fragments viennent des grandes batailles de Bozja.", ""],
  [/gemmes? mystiques?|talismans? de la magie/i, "Cette monnaie tombe dans la Tour fourchue de l'île de Lunule.", "tool:lunule"],
  [/pi[eè]ces? .*(douze cités)/i, "Ces pièces tombent sur les ennemis, dans les ALÉA et les affrontements critiques de l'île de Lunule.", "tool:lunule"],
  [/cristaux? bozjiens?|pièces? bozjiennes?/i, "Cette monnaie se gagne dans les escarmouches et les affrontements critiques de Bozja et de Zadnor, et dans leurs raids.", "tool:bozja"],
  [/tessons? de poterie empyr/i, "Ces tessons viennent du Pilier des cieux : tu en gagnes un à chaque fois que tu finis l'étage 30.", "guide:ddpilier"],
  [/tessons? de poterie/i, "Ces tessons viennent du Palais des morts : dans les coffres de bronze, et à la fin des sous-sols 50 et 100.", "guide:ddpalais"],
  [/orthos/i, "Cet objet vient d'Eurêka Orthos : les fragments tombent à la fin du sous-sol 30, les mémoquartz à la fin du 100.", "guide:ddorthos"],
  [/huiles? lumineuses?|gemmes? des pèlerins|substrat magique|bréviaire/i, "Cet objet vient du Sanctuaire des pèlerins : zones 30, 50, 70 et 100, défis de la semaine et trésors lumineux.", "guide:ddpelerins"],
  ...[["corvosien", "vcamelot"], ["aloalo", "valoalo"], ["rokkon|shishû", "vrokkon"], ["sildien", "vsildih"]].map(([r, g]) => [new RegExp(r, "i"), "Les reliques se gagnent dans la version normale du donjon, seul ou à quatre. Les pièces et les écrits viennent de ses versions difficiles.", `guide:${g}`]),
  [/espoilles? d'expédition/i, "Les espoilles viennent des expéditions d'aéronefs et de sous-marins de ta compagnie libre.", "tool:subs"],
  [/essences? bestiales?/i, "Les essences bestiales se gagnent avec le dresseur, en battant des bêtes et dans le Dédale bestial.", "guide:dresseur"],
    [/coupons? de feste/i, "Ces coupons se gagnent pendant les festes d'Azurée, à Ishgard.", ""],
  [/ambre à insecte/i, "L'ambre à insecte est un ancien objet de Heavensward : regarde d'abord au marché.", ""],
  [/demi-matérias? .*obscur/i, "Ces demi-matérias tombent dans la Tour de Ténèbres (chaotique), à 24 joueurs.", "raid:car"],
  [/élixir/i, "L'élixir se trouve au marché, ou chez un alchimiste.", "tool:market"],
  [/pages? de|totems? bleus?/i, "", "guide:magebleu"],
  [/cornes? ardentes?|plumes? resplendissantes?|ludotoniques?|gemmes? du crépuscule/i, "Cet objet tombe dans les derniers coffres des donjons au trésor.", "tool:tresor"],
  [/feux de la mort|prœuf|citrouille|valention|sénéchal|disciples du saint|fête des étoiles|inhabituel|roche meurtrière|biscuit|^pierres? (jaune|bleue|rouge|verte)/i, "Cette monnaie n'existait que pendant l'événement : elle ne se gagne plus en ce moment.", "coll:events"],
];
function hwEarn(name) {
  const duties = howData.cur[name] || howData.cur[Object.keys(howData.cur).find((k) => hwLow(name).includes(hwLow(k)) || hwLow(hwPlural(k, 9)) === hwLow(name))];
  const tm = duties?.map((i) => HW_MAPS[i]).filter(Boolean).pop();
  if (tm) return [hwMapGet(hwMapName(tm[0]), tm[1]).concat(`${name[0].toUpperCase() + name.slice(1)} : ça tombe au fond du donjon qui s'ouvre parfois derrière le coffre.`), "tool:tresor"];
  if (duties) {
    const d = duties.map((i) => howData.inst[i]).filter(Boolean);
    if (d.length) return [[`${name[0].toUpperCase() + name.slice(1)} : ça tombe dans ${d.map((m) => hwQ(m.n)).join(", ")}, à chaque victoire.`, ...(d.length === 1 ? hwOpen(duties[0]) : []), hwEnter(duties[0])], ""];
  }
  const h = HW_CUR.find(([r]) => r.test(name));
  return h && typeof h[1] === "string" ? [h[1] ? [h[1]] : [], h[2]] : null;
}
const HW_LINK = { "guide:gils": "Guide : gagner des gils", "guide:goldsaucer": "Guide : le Gold Saucer", "guide:jcj": "Guide : le JcJ", "guide:artisan": "Guide : l'artisanat", "guide:commandes": "Guide : les collectionnables", "guide:hautsfaits": "Guide : les hauts faits",
  "guide:routine": "Guide : la routine de la semaine", "guide:donjons": "Guide : donjons et rôles", "guide:cosmique": "Guide : l'exploration cosmique", "guide:sansfond": "Guide : les donjons sans fond", "guide:ddpalais": "Guide : le Palais des morts", "guide:ddpilier": "Guide : le Pilier des cieux", "guide:ddorthos": "Guide : Eurêka Orthos", "guide:ddpelerins": "Guide : le Sanctuaire des pèlerins", "guide:vsildih": "Guide : les canalisations sildiennes", "guide:vrokkon": "Guide : le mont Rokkon", "guide:valoalo": "Guide : l'île d'Aloalo", "guide:vcamelot": "Guide : les Contes du Camelot", "guide:variant": "Guide : les donjons à embranchements", "guide:dresseur": "Guide : le dresseur",
  "guide:magebleu": "Guide : le mage bleu", "guide:sortsbleus": "Guide : finir le grimoire", "guide:tribus": "Guide : les peuples alliés", "guide:triade": "Guide : le Triple Triade", "guide:peche": "Guide : la pêche", "guide:recolte": "Guide : la récolte", "guide:extreme": "Guide : passer à l'extrême", "guide:logement": "Guide : le logement",
  "guide:course": "Guide : le chocobo", "guide:compagnie": "Guide : les compagnies libres", "guide:evenements": "Guide : les événements", "guide:niveaux": "Guide : monter ses jobs", "guide:chasse": "Guide : la chasse", "guide:materia": "Guide : les matérias", "guide:bestiaire": "Guide : le bestiaire", "guide:eureka": "Guide : Eurêka", "guide:bozja": "Guide : Bozja", "guide:lunule": "Guide : Lunule", "guide:vol": "Guide : voler", "guide:cartes": "Guide : les cartes au trésor", "guide:ile": "Guide : la félicité insulaire", "guide:servants": "Guide : les servants", "guide:debut": "Guide : bien débuter", "guide:mascottes": "Guide : les mascottes", "guide:montures": "Guide : les montures", "guide:orchestrions": "Guide : les orchestrions", "guide:farmer": "Guide : farmer un objet rare",
  "tool:devises": "Outil Devises", "tool:isle": "Félicité insulaire", "tool:hunt": "Outil Chasse", "tool:khloe": "Carnet de Khloé et Faux Hollows", "tool:lunule": "Suivi Lunule", "tool:bozja": "Suivi Bozja", "tool:eureka": "Suivi Eurêka", "tool:subs": "Outil Sous-marins", "tool:tresor": "Outil Cartes au trésor", "tool:market": "Prix au marché", "tool:sim": "Simulateur d'artisanat", "tool:artisanat": "Outil Artisanat", "tool:clock": "Outil Récolte", "tool:ocean": "Outil Pêche", "tool:retainer": "Outil Servants", "tool:level": "Outil Leveling", "tool:chocobo": "Outil Chocobo",
  "coll:events": "Voir les événements", "raid:car": "Guide du raid", "raid:ft": "Guide de la Tour fourchue", "raid:ba": "Guide de l'Arsenal", "tab:logs": "Voir les stratégies", "coll:cards": "Voir mes cartes" };

// Un vendeur écrit « PNJ - Lieu - prix (Rang N) » dans la source
function hwVendorOf(item, name) {
  const v = (item?.v || []).map((k) => howData.shop[k]);
  return name ? v.find((x) => x[2] && hwLow(name).includes(hwLow(x[0]))) : v.find((x) => x[2]) || v[0];
}
function hwPay(cost) { // "350 gemmes bicolores" -> étapes pour gagner la monnaie
  const s = [], g = new Set();
  for (const part of cost.split(/\s*(?:,| et | \+ )\s*(?=\d)/)) {
    const name = part.replace(/^[\d\s\u202f\u00a0]+/, "").trim(); if (!name) continue;
    const e = hwEarn(name); if (!e && /^1 [A-ZÉ]/.test(part.trim())) s.push(`Obtiens d'abord cette pièce : ${name}. Elle a sa propre fiche, cherche-la par son nom.`); if (e) { s.push(...e[0]); if (e[1]) g.add(e[1]); }
  }
  return { s: [...new Set(s)], g: [...g] };
}
const HW_COST = /^\d[\d\s\u202f\u00a0]*\s*\S/;
const HW_CRAFT = /^(?:Arme|Armure|Tenue|Coiffe|Équipement|Haut|Bas|Mains|Pieds)[^-]* \+ \d|^[^-]+ \+ \d+ \S/; // « Arme de classe + 200 cristaux »
const hwGive = (c) => !c ? "" : /^[\d\s\u202f\u00a0]+gils?$/.test(c) ? `, et achète-le pour ${c}` : `, et échange ${c}`;
function hwBuy(text, item, type) {
  const rank = (text.match(/\((?:Rang(?: de félicité)?) (\d+)\)/i) || [])[1], paren = (text.match(/\(((?:ALÉA|Requiert|Nécessite|Débloqu|Ne peut|obtenu|Camp|Lud|Elp|Cen)[^]*)\)\s*$/i) || [])[1];
  const inP = text.match(/^(.*) \((\d[\d\s\u202f\u00a0]* [^)]+)\)$/); if (inP) text = `${inP[1]} - ${inP[2]}`; // « Coffre (3 000 assignats) »
  let t = text.replace(/\s*\((?:Rang|ALÉA|Requiert|Nécessite|Débloqu|Ne peut|obtenu|Camp|Lud|Elp|Cen)[^]*\)\s*$/i, "").replace(/\s*\(Rang[^)]*\)/i, "").trim();
  const seg = t.split(/ - /).map((x) => x.trim()), ci = seg.findIndex((x) => HW_COST.test(x));
  const cost = ci >= 0 ? seg[ci] : "", who = ci > 0 ? seg[0] : ci < 0 && seg.length > 1 ? seg[0] : "", where = ci > 1 ? seg.slice(1, ci).join(" - ") : "";
  const v = hwVendorOf(item, who), pay = hwPay(cost || (v ? hwCost(v[4]) : "")), s = [...pay.s], g = pay.g;
  if (type === "Peuples alliés") {
    s.unshift(`Débloque ce peuple allié avec sa première quête${/sylphe|ixal|kobold|amalj|sahuagin/i.test(text) ? ", après l'épopée d'A Realm Reborn" : ""}, puis fais ses quêtes du jour : elles donnent la réputation et la monnaie de la tribu.`);
    if (rank) s.push(`Monte ta réputation jusqu'au rang ${rank}. Compte plusieurs jours : tu as 12 quêtes de peuples alliés par jour, trois par peuple.`);
    g.push("guide:tribus");
  } else if (rank && type === "ALEA") s.push(`Atteins le rang ${rank} des ALÉA partagés de cette région : il monte à chaque ALÉA fini sur place. Ton rang se lit dans le menu Déplacement.`);
  else if (rank) s.push(`Il faut le rang ${rank} de félicité sur ton île.`);
  const place = where || (v ? v[1] : ""), pos = v ? hwPos(v[2], v[3]) : "", name = who || (v ? v[0] : "");
  if (paren && !/^(rang|Lud|Elp|Cen)/i.test(paren)) s.push(/^ALÉA/.test(paren) ? `La monnaie d'échange vient de l'${paren.replace("- ", "à ")}. Cet ALÉA spécial apparaît rarement : cherche un groupe ou une annonce de ton centre de données.` : `Condition : ${paren[0].toLowerCase() + paren.slice(1)}.`);
  s.push(`${name ? `Va voir ${name}${place && !name.includes(`(${place}`) && !(where === "" && /\(/.test(name)) ? `, ${place}` : ""}${pos}` : `Va au comptoir d'échange${place ? `, ${place}` : ""}`}${hwGive(cost || (v ? hwCost(v[4]) : ""))}.`);
  return { s, g, v };
}
const HW_EXPL = { eureka: ["eureka", "Eurêka"], bozja: ["bozja", "Bozja"], lunule: ["lunule", "l'île de Lunule"] };
const HW_MAPS = { 179: ["dragon", 60], 268: ["gazelle", 70], 276: ["gazelle", 70], 586: ["gazelle", 70], 688: ["glaucus", 80], 745: ["glaucus", 80], 819: ["kumbhira", 90], 909: ["ophiotauros", 90], 993: ["br'aax", 100], 1060: ["gargantua", 100] };
const hwMapName = (c) => `Vieille carte en peau ${/^[aeiouh]/.test(c) ? "d'" : "de "}${c}`;
const hwMapGet = (name, l) => [`Procure-toi une ${hwQ(name)} : on en récolte une toutes les 18 heures, en mineur, botaniste ou pêcheur${l ? ` de niveau ${l}` : ""}, ou on l'achète au marché.`, "Déchiffre-la, va à l'endroit indiqué, puis utilise « Excavation » pour faire apparaître le coffre.", `Bats les gardiens et ouvre le coffre.${l >= 60 ? " Viens à huit : chacun apporte sa carte et tout le monde profite des portails." : ""}`];

// Un moyen d'obtenir l'objet -> { t: titre, s: étapes, n: remarques, g: boutons }
function hwSource(src, i, coll, item) {
  const T = src.type, x = String(src.text || "").replace(/\s+/g, " ").trim(), rid = +src.related_id || 0, rt = src.related_type;
  const o = { t: `${T} : ${x}`, s: [], n: [], g: [] }, buy = (ty = T) => { const b = hwBuy(x, item, ty); o.s = b.s; o.g = b.g; return o; };
  const has = (r) => r.test(x), dungeonBoss = x.match(/^(.+?) - (.+)$/);
  if (rt === "Quest" && howData.quest[rid]) { o.t = `Quête : ${x}`; o.s = [...hwQuest(rid), "Termine-la : l'objet fait partie des récompenses. Si on te laisse choisir, prends bien celui-ci."]; return o; }
  if (T === "Hauts faits") {
    if (HW_COST.test(x.split(" - ").pop())) return buy();
    const a = howData.ach[rid] || Object.values(howData.ach).find((y) => y[0] === x); o.t = `Haut fait : ${x}`;
    if (a) { o.s = hwAchieve({ id: rid || +Object.keys(howData.ach).find((k) => howData.ach[k] === a), name: a[0], description: a[1] }).s; } else if (/^Kornago/.test(x)) o.s = ["C'est une récompense du Dédale bestial, avec le dresseur : bats ses derniers plateaux.", "Retire-la ensuite auprès du marchand du cornago, au Ranch de Brancharquée."]; else o.s = [`Débloque le haut fait ${hwQ(x)}. Cherche-le dans l'onglet Collections, page Hauts faits, pour voir ce qu'il demande.`];
    if (!/^Kornago/.test(x)) o.s.push("Réclame ta récompense auprès de Jonathas, à Vieille Gridania (X : 10,6 Y : 6,3)."); o.g.push("guide:hautsfaits"); return o;
  }
  if (rt === "NPC" && howData.npc[rid]) {
    const p = howData.npc[rid]; o.t = `Duel contre ${p.n}`;
    if (p.q && howData.quest[p.q]) o.s.push(...hwQuest(p.q, "Pour pouvoir le défier, finis la quête"));
    else o.s.push("Pas encore débloqué ? Fais la quête « Triple Triade en trois mots », au Gold Saucer (X : 4 Y : 7), dès le niveau 15.");
    o.s.push(`Rejoins ${p.n}, ${p.p}${hwPos(p.x, p.y)}, et défie-le.`);
    if (p.r?.length) o.s.push(`Règles de la table : ${p.r.join(", ")}. Prépare un paquet adapté, et regarde les règles régionales du jour.`);
    o.s.push("Gagne : la carte tombe au hasard, seulement sur une victoire. Continue jusqu'à l'avoir.");
    if (p.d) o.n.push(`Difficulté : ${hwNum(p.d)} sur 5.`);
    o.g.push("guide:triade"); return o;
  }
  if (rid && HW_MAPS[rid] && howData.inst[rid]) {
    const [c, l] = HW_MAPS[rid]; o.t = `Chasse aux trésors : ${x}`;
    const map = hwMapName(c);
    o.s = [...hwMapGet(map, l), `Un portail vers ${hwQ(howData.inst[rid].n)} s'ouvre parfois à la place, environ une fois sur deux${rid === 276 ? " pour le donjon courant, plus rarement pour celui-ci" : ""}. Entrez tous ensemble.`, "Avancez de salle en salle. Plus vous allez loin, plus vous avez de chances : l'objet se tire aux dés dans le groupe."];
    o.g.push("tool:tresor", "guide:cartes"); return o;
  }
  if (rt === "Instance" && howData.inst[rid] && T !== "Artisanat") {
    const m = howData.inst[rid], w = item?.l?.[rid] || howData.card[i.id]?.[coll === "cards" ? rid : -1];
    const boss = dungeonBoss && hwLow(x) !== hwLow(m.n) && hwLow(m.n).includes(hwLow(dungeonBoss[2])) ? dungeonBoss[1] : "";
    o.t = `${T} : ${m.n}`; o.s = [...hwOpen(rid), hwEnter(rid)];
    if (coll === "spells") { o.s.push(`${boss ? `Va jusqu'à ${boss} et l` : "L"}aisse la créature lancer ce sort au moins une fois, reste en vie, puis tue-la : tu l'apprends à la fin du combat.`); o.n.push("Avec le niveau ajusté, l'apprentissage est garanti. En « Sans restriction », c'est plus rapide mais au hasard : environ 50 % pour un sort à une étoile, 5 % à cinq étoiles (estimations de joueurs)."); o.g.push("guide:sortsbleus"); return o; }
    if (/à embranchements/.test(m.n) ) { o.s.push("Fais les différents chemins : chaque embranchement cache un boss ou une fin différente, et certains objets ne tombent que sur l'un d'eux."); o.g.push("guide:" + ddGuideOf(m.n)); }
    if (coll === "beasts") return o;
    o.s.push(boss ? `Il peut tomber sur ${boss}.` : hwLoot(w, m) || (m.t === 2 ? "Ouvre tous les coffres et finis le dernier boss : l'objet peut être dans l'un d'eux." : "Bats le boss et ouvre le coffre : l'objet peut s'y trouver."));
    o.s.push(hwRoll(m) + " Recommence jusqu'à l'avoir : la chance exacte n'est pas publiée.");
    const tot = (item?.v || []).map((k) => howData.shop[k]).find((v) => /totem|écaille|corne|ailes|rouage/i.test(v[4][0]?.[0] || ""));
    if (tot && /extrême|Rathalos|Arkveld|Ixion/.test(m.n)) o.n.push(`Pas de chance ? Échange ${hwCost(tot[4])} contre lui${tot[0] ? ` chez ${tot[0]}, ${tot[1]}${hwPos(tot[2], tot[3])}` : ""}. Chaque victoire en donne.`);
    if (/extrême|sadique|fatal|chaotique/.test(m.n)) o.g.push("tab:logs", "guide:extreme");
    return o;
  }
  if (T === "Donjon" || T === "Raid" || T === "Défi" || T === "Raid chaotique" || T === "Donjon à embranchements") {
    if (HW_COST.test(x.split(" - ").pop())) return buy();
    const d = Object.entries(howData.inst).find(([, m]) => hwLow(m.n) === hwLow(dungeonBoss ? dungeonBoss[2] : x) || hwLow(m.n) === hwLow(x));
    if (d) return hwSource({ ...src, related_type: "Instance", related_id: d[0] }, i, coll, item);
    if (T === "Donjon à embranchements") { o.s = ["Débloque ces donjons avec la quête « Requêtes extraordinaires » auprès d'Osmon, à Vieille Sharlayan (X : 11,9 Y : 13,3).", "Entre seul ou jusqu'à quatre : la difficulté s'adapte, et des compagnons peuvent t'aider.", "Fais plusieurs chemins : l'objet peut tomber sur le boss final ou se cacher derrière une fin précise."]; o.g.push("guide:" + ddGuideOf(x)); return o; }
    o.s = [`Débloque la mission ${hwQ(dungeonBoss ? dungeonBoss[2] : x)}, puis inscris-toi dans l'outil de mission.`, dungeonBoss ? `Bats ${dungeonBoss[1]} : c'est lui qui le donne.` : "Bats le boss et ouvre les coffres.", "Recommence jusqu'à l'avoir : la chance n'est pas publiée."]; return o;
  }
  if (T === "Donjon sans fond") {
    if (HW_COST.test(x.split(" - ").pop())) return buy();
    const gr = (x.match(/grade ([IV]+)/) || [])[1], k = { I: 0, II: 1, III: 2, IV: 3 }[gr];
    const after = "Il faut avoir fini l'étage 50 du Palais des morts";
    const D = /Pilier/.test(x) ? ["Le Pilier des cieux", ["1 à 30", "31 à 70", "71 à 100"], `${after} et l'épopée de Stormblood. La quête s'appelle « Le Pilier des Cieux ».`, "à l'expert de L'Entorse, dans la Mer de Rubis"]
      : /Orthos/.test(x) ? ["Eurêka Orthos", ["1 à 30", "31 à 70", "71 à 100"], `${after} et l'épopée d'Endwalker. La quête s'appelle « Le laboratoire secret ».`, "à Valeroine, à Mor Dhona (X : 35 Y : 19,1)"]
        : /Sanctuaire|pèlerin/i.test(x) ? ["Le Sanctuaire des pèlerins", ["1 à 30", "31 à 70", "71 à 100"], `${after} et l'épopée d'Endwalker. La quête s'appelle « Pèlerinage de Lumière ».`, "à Tyr Marn, à Il Mheg (X : 29,9 Y : 5,9)"]
          : ["Le Palais des morts", ["1 à 50", "51 à 100", "101 à 150", "151 à 200"], "Débloque-le avec la quête « Mystères souterrains dans la forêt », dès le niveau 17. L'entrée est au Moulin de la Carrière, en Forêt du sud (X : 25,2 Y : 20,6).", "à l'expert du Moulin de la Carrière (X : 25,1 Y : 20,6)"];
    o.t = `Donjon sans fond : ${D[0]}${gr ? `, trésor de grade ${gr}` : ""}`; o.s = [D[2]];
    o.s.push(k != null && D[1][k] ? `Va aux étages ${D[1][k]} : c'est là qu'on trouve les sacs de ce grade.` : `Les sacs s'améliorent avec la profondeur : étages ${D[1].join(", puis ")}.`,
      "Utilise la poterie qui montre les trésors cachés : une icône sur la carte signale le trésor de l'étage. Va à cet endroit, et le coffre apparaît. L'effet reste actif jusqu'à ce que tu en trouves un.",
      "Finis la série de dix étages : si tu abandonnes ou si le groupe tombe, les trésors de la série sont perdus.",
      `À la sortie, apporte le sac ${D[3]} pour le faire identifier. L'objet est tiré au hasard dedans.`);
    o.g.push("guide:" + ddGuideOf(D[0])); return o;
  }
  if (T === "Chasse aux trésors") {
    if (HW_COST.test(x.split(" - ").pop())) return buy();
    o.s = [...hwMapGet(x, 0), "L'objet peut sortir du coffre lui-même : il se tire aux dés si tu es en groupe."]; o.g.push("tool:tresor", "guide:cartes"); return o;
  }
  if (T === "Bozja" || T === "Eurêka" || T === "L'île de Lunule") {
    const [k, nom] = T === "Bozja" ? HW_EXPL.bozja : T === "Eurêka" ? HW_EXPL.eureka : HW_EXPL.lunule;
    const acc = k === "bozja" ? "Ouvre Bozja : un job niveau 80 et la quête « Opération Aire des aigles », auprès de Marsak, à Gangos (X : 6,4 Y : 5,7)." : k === "eureka" ? "Ouvre Eurêka : niveau 70, épopée de Stormblood finie, puis la quête « Eurêka, l'île mystérieuse » auprès de Galiena, à l'Étendue de Rhalgr (X : 9,8 Y : 12,5)." : "Ouvre l'île de Lunule : un job de combat niveau 100 et la quête « La dernière aventure de Ketenramm », après l'épopée « Le sentier de l'aurore ».";
    if (HW_COST.test(x.split(" - ").pop()) || /\(\d[^)]*\)$/.test(x)) { buy(); o.s.unshift(acc); o.g.push("tool:" + k); return o; }
    if (HW_CRAFT.test(x.split(" - ").pop())) { const sg = x.split(" - "); o.s = [acc, `Réunis : ${sg.pop()}. Les matériaux tombent dans les affrontements de la zone.`, `Porte le tout à ${sg.join(", ")}.`]; o.g.push("tool:" + k, "guide:" + k); return o; }
    o.s = [acc];
    if (/lapins|Pots persistants/i.test(x)) { if (k === "eureka" || !/Pots/i.test(x)) o.s.push(...(k === "eureka" ? ["Finis l'ALÉA des lapins du bonheur de la zone avec une bonne note : un lapin se met à te suivre.", "Utilise la carotte porte-bonheur : il t'indique la direction et la distance du trésor.", "Arrivé tout près, utilise-la encore : un coffre de bronze, d'argent ou d'or apparaît. Évite les combats, le lapin peut mourir."] : ["Ouvre les coffres de la zone : ils donnent parfois une carotte.", "Utilise-la sur une carotte grignotée trouvée au sol : un lapin du bonheur apparaît.", "Suis-le : il te mène à un coffre en or, au contenu tiré au hasard."]));
      else o.s.push("Finis l'un des deux ALÉA des pots persistants : ils apparaissent toutes les 30 minutes, en alternance.", "Un pot te guide ensuite vers un coffre caché de la zone : suis ses indications.", "Ouvre le coffre : le contenu est au hasard."); }
    else if (/verrouillé/i.test(x)) o.s.push(`Tue des ennemis et finis des affrontements ${k === "eureka" ? "de la zone" : "sur place"} : ils laissent des coffres verrouillés.`, k === "eureka" ? "Fais-les ouvrir par l'intendante de l'expédition, au camp de la zone." : "Fais-les ouvrir par le serrurier : à Gangos (X : 5,5 Y : 5,2) ou au camp de la zone.", "Le contenu est au hasard. Ces coffres ne se vendent pas au marché.");
    else if (/coffre/i.test(x) && k === "lunule") o.s.push(`Explore la zone ${/septentrionale/.test(x) ? "nord" : "sud"} et ouvre tous les coffres que tu croises : bronze et argent apparaissent à des endroits fixes.`, "Passe d'un point à l'autre en monture : ils reviennent au bout d'un moment.", "Le contenu est au hasard. Le voleur fantôme aide à les repérer.");
    else if (/roussi|rouillé|glacé/i.test(x)) o.s.push("Bats les monstres notoires et ouvre les coffres qui apparaissent dans la zone.", "Fais-les ouvrir par l'intendante de l'expédition, au camp de la zone. Le contenu est au hasard.");
    else if (/ALÉA/.test(x)) o.s.push(`Attends ${hwQ((x.match(/"([^"]+)"/) || [0, x])[1])} : il apparaît quand assez d'ennemis du bon type ont été tués${/Anemos|Pagos|Pyros|Hydatos/.test(x) ? `, à ${x.split(" - ").pop()}` : ""}.`, "Rejoins le groupe de la zone, participe jusqu'à la fin et vise l'or : l'objet peut tomber sur le boss.");
    else if (/Arsenal/.test(x)) { o.s.push("Monte au niveau élémentaire 60 et prépare tes actions logos.", "Entre à l'Arsenal par les portails d'Hydatos, avec un groupe organisé.", "Finis le raid et ouvre les coffres : tout se tire aux dés."); o.g.push("raid:ba"); }
    else if (/Forked Tower|Tour fourchue/i.test(x)) { o.s.push(`Monte ton niveau de savoir (${/sang|blood/i.test(x) ? "20 pour la Tour du Sang" : "40 pour la Tour de la Magie"}) et tes jobs fantômes.`, "Entre dans la Tour fourchue depuis la zone. Pour les versions difficiles, viens avec un groupe organisé.", "Bats les boss et ouvre les coffres : tout se tire aux dés."); o.g.push("raid:ft"); }
    else if (/Castrum|Delubrum|Dalriada/.test(x)) { const r = (x.match(/Castrum Lacus Litore|Delubrum Reginae(?: \(Sadique\))?|Dalriada/i) || [x])[0]; o.s.push(`Monte ton rang de résistance (${/Castrum/.test(r) ? "10" : /Delubrum/.test(r) ? "15" : "25"}) en faisant les affrontements.`, `Rejoins ${hwQ(r)}${/Castrum|Dalriada/.test(r) ? ", une grande bataille qui s'ouvre toute seule dans la zone quand assez d'affrontements ont été faits" : ", depuis Gangos"}.`, "Finis-le et ouvre les coffres : tout se tire aux dés."); }
    else o.s.push(`Cherche-le à cet endroit : ${x}.`, "Le butin est au hasard : reviens à chaque occasion.");
    o.n.push(`Avant de partir, regarde le suivi de l'appli : il dit ce qui apparaît bientôt dans ${nom}.`); o.g.push("tool:" + k, "guide:" + k); return o;
  }
  if (T === "Événement saisonnier") {
    const y = (x.match(/\((\d{4})\)/) || [])[1], now = String(new Date().getFullYear()), coll2 = /Collaboration/.test(x); o.t = `Événement : ${x}`;
    o.s = y === now ? [`Regarde sur le Lodestone si ${hwQ(x)} est en cours. Si oui, parle au PNJ de l'événement, dans une grande ville, dès le niveau 15.`, "Fais sa quête : elle est courte, et donne la récompense ou la monnaie pour l'échanger.", "L'événement est passé ? L'objet arrive en général sur la boutique en ligne l'année suivante."]
      : coll2 ? ["Cette collaboration revient de temps en temps : surveille les annonces du Lodestone.", "Quand elle est là, parle au PNJ de l'événement et fais ce qu'il demande, souvent des ALÉA.", "Prends tout d'un coup : personne ne sait quand elle reviendra."]
        : ["Cet événement est terminé : l'objet ne se gagne plus en jeu.", item?.p || /mounts|minions|emotes|hairstyles|bardings|fashions/.test(coll) ? "Regarde la boutique en ligne officielle : la plupart des anciens objets d'événement y sont vendus, un an plus tard." : "S'il se vend au marché, c'est ta seule chance. Sinon, attends un éventuel retour.", "Ne rate pas la prochaine édition : chaque année a ses propres objets."];
    o.g.push("coll:events", "guide:evenements"); return o;
  }
  if (T === "Premium") {
    if (/^(Boutique en ligne|Online Store)/i.test(x)) { o.t = `Boutique en ligne${/ - /.test(x) ? " : " + x.split(/ - (.+)/)[1] : ""}`; o.s = ["Ouvre la boutique en ligne officielle de FINAL FANTASY XIV et connecte-toi avec ton compte Square Enix.", `Cherche ${hwQ(/ - /.test(x) ? x.split(/ - (.+)/)[1] : i.name)}. C'est un achat en argent réel, sans autre moyen de l'avoir en jeu.`, "Vérifie s'il vaut pour un seul personnage ou pour tout le compte : c'est écrit sur la page.", "Après l'achat, l'objet arrive par le courrier mog, dans une grande ville."]; o.n.push("Des promotions ont lieu pendant l'année : rien ne presse."); }
    else if (/Code/i.test(x)) o.s = ["C'est un bonus vendu avec un produit réel : " + x.replace(/^Code d'objet bonus inclus dans /i, "") + ".", "Achète le produit neuf, avec son code non utilisé. Méfie-toi des codes revendus seuls.", "Entre le code sur la Mog Station, puis récupère l'objet dans ton courrier mog."];
    else if (/collector|précommande/i.test(x)) o.s = [/^bonus/i.test(x) ? `C'est un ${x[0].toLowerCase()}${x.slice(1)}.` : `C'est un bonus de ${x}.`, "L'édition collector numérique est parfois encore vendue : la mise à niveau depuis la Mog Station donne aussi les bonus.", "Un bonus de précommande, lui, ne s'obtient plus une fois l'extension sortie."];
    else if (/invitation/i.test(x)) { o.s = ["Invite un ami qui n'a jamais eu de compte complet, avec le code de parrainage de la Mog Station.", "Il doit entrer le code au bon moment, puis payer plusieurs mois d'abonnement.", "Les récompenses arrivent par étapes, sous forme d'objets ou de pennes à échanger."]; }
    else o.s = [`Il vient d'une offre spéciale : ${x}.`, "Ces offres sont limitées dans le temps. Regarde le Lodestone pour savoir si celle-ci existe encore, ou si elle revient."];
    return o;
  }
  if (T === "JcJ") {
    const se = x.match(/Série (\d+) du JcJ - Niveau (\d+)/);
    if (se) { o.s = [`C'est une récompense de la série ${se[1]}, au niveau ${se[2]}.`, "Chaque série dure le temps d'une grande mise à jour. Tu montes de niveau en jouant à tous les modes JcJ, même en perdant.", "Réclame la récompense dans ton profil JcJ : tu as jusqu'à la fin de la série suivante.", "La série est passée ? Regarde si l'objet est vendu contre des cristaux-trophées à la Jetée de l'Antre des loups (X : 4,4 Y : 6,1)."]; o.g.push("guide:jcj"); return o; }
    if (/Feast|S\d+|Saison/i.test(x)) { o.s = ["C'était une récompense de classement d'une saison passée : elle ne se gagne plus.", "Les saisons actuelles de Crystalline Conflict ont leurs propres récompenses."]; o.g.push("guide:jcj"); return o; }
    buy(); o.s[o.s.length - 1] = o.s[o.s.length - 1].replace("Va au comptoir d'échange", "Va à la Jetée de l'Antre des loups, chez les intendants (X : 4,4 Y : 6,1)"); o.g.push("guide:jcj"); return o;
  }
  if (T === "Gold Saucer") {
    if (/Pochette/.test(x)) { o.t = `Pochette Triple Triade : ${x.replace(/Pochette Triple Triade /, "")}`; o.s = ["Gagne des PGS au Gold Saucer : Mini Cactpot, JACTA, défis de la semaine, ou duels.", `Achète une ${hwQ(x)} au comptoir du Triple Triade, au Gold Saucer.`, "Ouvre-la : tu reçois une carte au hasard. Répète jusqu'à la bonne, et revends les doubles contre des PGS."]; o.g.push("guide:triade", "guide:goldsaucer"); return o; }
    if (HW_COST.test(x)) { buy(); if (!item?.v) o.s[o.s.length - 1] = `Va au comptoir des lots du Gold Saucer, et échange ${x.replace(/\(.*/, "").trim()}.`; if (/pendant l'évènement/.test(x)) o.n.push("Seulement pendant « Le festival du Gold Saucer », l'événement du lieu."); return o; }
    o.s = [`Au Gold Saucer : ${x}.`, "Joue à cette activité et ouvre ce qu'elle donne : le contenu est au hasard."]; o.g.push("guide:goldsaucer"); return o;
  }
  if (T === "Exploration cosmique") {
    o.s = ["Ouvre l'exploration cosmique : un artisan ou un récolteur de niveau 10 et la quête « Un projet d'envergure cosmique » auprès de Namingway, à Vieille Sharlayan (X : 12,6 Y : 13,6)."];
    const pl = (x.match(/Sinus Ardo\S+|Phaenna|Oizys|Auxesia/) || [])[0]?.replace("Ardonum", "Ardorum");
    if (/Roue/.test(x)) o.s.push(`Fais des missions sur ${pl || "la planète"} : elles donnent les crédits propres à cette planète.`, `Échange-les contre un tour de roue auprès d'Orbitingway, sur place${pl === "Sinus Ardorum" ? " (X : 21,8 Y : 21,1)" : ""}.`, "On te propose deux roues aux lots différents : choisis celle où l'objet est affiché.");
    else if (/Relique/.test(x)) o.s.push(`Fais des missions de classe A sur ${/pionniers/.test(x) ? "Auxesia" : "Oizys"} et enchaîne les résultats en or : elles donnent des fragments de drone.`, `Avec 200 fragments, demande un module de drone à Kaede${/pionniers/.test(x) ? " (X : 27,5 Y : 29,4)" : " (X : 17,3 Y : 24,1)"}.`, `Utilise le module : il montre sur la carte où déterrer les reliques. Il te faut une ${x[0].toLowerCase() + x.slice(1).split(" - ")[0]}.`, "Le contenu est au hasard : recommence jusqu'à l'avoir.");
    else if (/pilote/.test(x)) o.s.push(`Achète une candidature de pilote contre 1 000 crédits de la planète, sur ${pl || "place"}.`, "Une opération méca a lieu toutes les 20 minutes, comme les JACTA : inscris-toi dès l'annonce. Les pilotes sont choisis parmi les inscrits.", "Pilote le méca jusqu'au bout : tu reçois un ticket pour une roue spéciale, ou la récompense.");
    else if (HW_COST.test(x)) { const b = hwBuy(x, item, T); o.s.push(...b.s); }
    else o.s.push(`Il se gagne ainsi : ${x}.`, "Continue les missions de la planète, en visant l'or.");
    o.g.push("guide:cosmique"); return o;
  }
  if (T === "Azurée") {
    if (/Kupo/.test(x)) o.s = ["Ouvre Azurée avec la quête « Un avenir couleur azur », à Ishgard, et un artisan ou un récolteur de niveau 20 ou plus.", "Livre des objets fabriqués à Potkin (X : 12,3 Y : 14,6) : cinq cachets donnent une carte du Kupo de la fortune. Tu en gardes dix au plus.", "Joue la carte auprès de Lizbeth, juste à côté. Regarde la liste des lots avant : elle change à chaque fois.", "Ouvre un seul des quatre coffres. Les trois de droite peuvent donner le premier lot, mais aussi le dernier."];
    else if (/feste/.test(x) && !HW_COST.test(x)) o.s = ["Ouvre Azurée avec la quête « Un avenir couleur azur », à Ishgard, et un artisan ou un récolteur de niveau 20 ou plus.", "Guette les festes : une toutes les deux heures pendant 24 heures, puis une pause d'un ou deux jours. Le temps restant s'affiche sur place.", "Participe aux petites épreuves : chaque réussite donne des coupons ou une boîte à cadeaux.", "Ouvre les boîtes : le contenu est au hasard."];
    else { buy(); o.s.unshift("Ouvre Azurée avec la quête « Un avenir couleur azur », à Ishgard, et un artisan ou un récolteur de niveau 20 ou plus."); }
    if (/émote/.test(x)) o.n.push("Il faut déjà l'émote « Lire un livre »."); return o;
  }
  if (T === "Artisanat") {
    if (HW_COST.test(x.split(" - ").pop())) return buy();
    const c = item?.c, job = (x.match(/Fabriqué par un (\S+)/) || [])[1], from = x.split(" - ").slice(1).join(" - "); o.t = `Artisanat : ${job || x}`;
    if (c) { o.s.push(`Monte ${job || "l'artisan demandé"} au niveau ${c.l}${c.s ? ` (recette ${"★".repeat(c.s)}, difficile)` : ""}.`); if (c.b) o.s.push(`Apprends la recette avec ${hwQ(c.b)}.`); o.s.push(`Réunis les ingrédients : ${c.g.map(([n, q]) => `${q} × ${n}`).join(", ")}.`); }
    if (from) { const rare = /^(.*?)(?: \+ (.*))?$/.exec(from); o.s.push(`L'ingrédient rare vient de ${rare[1]}${rare[2] ? ` et de ${rare[2]}` : ""}. On le trouve aussi au marché.`); }
    o.s.push("Fabrique-le, ou demande à un artisan de ta compagnie en lui donnant les ingrédients."); o.g.push("tool:sim"); return o;
  }
  if (T === "Récolte") {
    if (HW_COST.test(x.split(" - ").pop())) return buy();
    const f = item?.f;
    if (/Recycler/.test(x)) { o.s = [`Pêche ou achète ${hwQ(x.replace(/^Recycler (un |une )?/, ""))}.`, "Recycle-le avec un cuisinier niveau 30 ou plus. La quête « Des avantages du recyclage » ouvre cette commande.", "L'objet sort au hasard : prévois plusieurs exemplaires."]; return o; }
    if (/pêcheur/.test(x)) { o.s = [f ? `Va pêcher à ${f.p}${hwPos(f.x, f.y)}, en pêcheur.` : "Monte pêcheur : cette prise demande un spot et une heure précis."]; if (f?.b?.length) o.s.push(`Appâts : ${f.b.join(", puis ")}. Quand il y en a plusieurs, on utilise les petites prises comme appât vivant.`); if (f?.sp?.length) o.s.push(`Elle mord ${f.du >= 60 ? `pendant ${Math.round(f.du / 60)} heures d'Éorzéa ` : ""}à partir de ${f.sp.map((h) => h + " h").join(" et ")} (heure d'Éorzéa).`); o.s.push("Vérifie la météo et l'heure dans l'outil de l'appli avant de partir."); o.g.push("tool:clock", "guide:peche"); return o; }
    o.s = [f ? `Récolte à ${f.p}${hwPos(f.x, f.y)}.` : `Monte ${(x.match(/par un (\S+)/) || [0, "récolteur"])[1]} : l'objet sort au hasard sur certains points.`, "Répète : ce type de trouvaille est rare."]; o.g.push("tool:clock", "guide:recolte"); return o;
  }
  if (T === "ALEA") {
    if (/ - \d/.test(x) || HW_COST.test(x)) return buy();
    const a = item?.a?.[0]; o.s = [`Surveille ${a ? `${hwQ(a.n)} (niveau ${a.l}), ${a.p}${hwPos(a.x, a.y)}` : x.replace(/^ALÉAs? /, "l'ALÉA ")}.`, "S'il n'est pas là, attends sur place ou visite un autre monde de ton centre de données.", "Finis-le avec la médaille d'or : la récompense est au hasard ou directe selon l'ALÉA. Viens tôt pour contribuer assez."]; return o;
  }
  if (T === "Félicité insulaire") {
    o.s = ["Ouvre ta Félicité insulaire : épopée « Arpenteur des finitudes » finie, puis la quête « Départ pour une vie de rêve ! », à Vieille Sharlayan (X : 11,9 Y : 11)."];
    if (/Malle/.test(x)) o.s.push("Monte ton île au rang 19 : les demandes de la semaine se débloquent.", "Fabrique dans tes ateliers les objets demandés : chaque demande remplie donne des jetons.", "Échange les jetons contre des malles-surprises, et ouvre-les : le contenu est au hasard.");
    else o.s.push(...hwBuy(x, item, T).s.map((l) => l.replace("Va au comptoir d'échange", "Va voir la marchande de l'île")));
    o.g.push("tool:isle", "guide:ile"); return o;
  }
  if (T === "Expéditions") {
    if (HW_COST.test(x.split(" - ")[1] || "")) return buy();
    o.s = ["Rejoins une compagnie libre qui a une maison et un atelier avec sous-marin ou aéronef.", `Envoie-le dans ce secteur : ${item?.s ? item.s.join(", ") : x.replace(/^(Expédition sous-marine|[^-]+) - /, "")}.`, "Il faut avoir débloqué le secteur en explorant ceux d'avant, et un bâtiment d'un rang suffisant.", "Le butin est au hasard : relance le même trajet. Tu peux aussi l'acheter au marché."]; o.g.push("tool:subs", "guide:compagnie"); return o;
  }
  if (T === "Tâches de servant") { o.t = `Servant : ${x}`; const job = /montagne/.test(x) ? "mineur" : /forêt/.test(x) ? "botaniste" : /rivage/.test(x) ? "pêcheur" : "de combat"; o.s = [`Prends un servant ${job}, et monte-le au niveau de l'expédition.`, `Envoie-le en ${hwQ(x)}. C'est une exploration : elle dure 18 heures et coûte 2 jetons de tâche.`, "Équipe-le au mieux : de bonnes statistiques donnent plus de récompenses.", "L'objet est au hasard : relance chaque jour, et regarde aussi le marché."]; o.g.push("tool:retainer", "guide:servants"); return o; }
  if (T === "Mage bleu") {
    const st = x.match(/Mascarade n°(\d+)(?: et n°(\d+))?/), pos = x.match(/^(.+?) - (.+?) \(([\d.,]+), ?([\d.,]+)\)$/), tot = /Totem bleu/.test(x);
    o.t = `Mage bleu : ${x}`; o.g.push("guide:sortsbleus", "guide:magebleu");
    if (tot) { o.s = [`Remplis la condition : ${x.replace(/ - Totem bleu/, "").toLowerCase()}.`, "Va voir Wayward Gaheel Ja, à Ul'dah - Faubourg de Thal (X : 12,5 Y : 12,9) : il te donne le totem.", "Utilise le totem depuis ton inventaire : le sort s'apprend tout de suite, sans hasard."]; return o; }
    if (st) { o.s = ["Ouvre la Grande Mascarade, à Ul'dah, avec la quête « Combat d'idées et combat de coqs », au niveau 50 de mage bleu.", `Avance jusqu'à l'étape n°${st[1]}${st[2] ? ` (ou n°${st[2]})` : ""}.`, coll === "spells" ? `${/ - /.test(x) ? `Laisse ${x.split(" - ")[0]} lancer le sort` : "Laisse l'ennemi lancer le sort"}, survis, puis gagne : tu l'apprends à la fin.` : "Gagne : la récompense arrive à la première victoire."]; return o; }
    if (pos) { o.s = [`Va à ${pos[2]}${hwPos(pos[3], pos[4])} et trouve : ${pos[1]}.`, "Attaque-le et attends qu'il lance le sort. Ne le tue pas trop vite : il doit finir l'incantation.", "Survis, puis tue-le : le sort s'apprend au hasard. Recommence sur le suivant si ça rate."]; return o; }
    o.s = [`À faire avec le mage bleu : ${x}.`]; return o;
  }
  if (T === "Dresseur") { if (HW_COST.test(x)) return buy(); o.s = [`À faire avec le dresseur : ${/Crucible/.test(x) ? "le Dédale bestial, avec le meilleur rang" : x}.`]; o.g.push("guide:dresseur"); return o; }
  if (T === "Autre") {
    if (/Jardinage/.test(x)) { const g = item?.g; o.s = ["Il faut un potager : un jardin de maison, ou un pot dans une chambre ou un appartement."]; if (g?.s) o.s.push(`Plante ${hwQ(g.s)}.`); if (g?.x?.length) o.s.push(`Pour obtenir ces graines, croise côte à côte : ${g.x.map((c) => c.join(" + ")).join(", ou ")}.`); if (g?.h) o.s.push(`Arrose au moins une fois par jour. La pousse prend ${Math.round(g.h / 24)} jours.`); o.s.push("Récolte : l'objet sort de la plante."); o.g.push("guide:logement"); return o; }
    if (/chocobo/i.test(x)) { o.s = ["Monte le rang de ton chocobo de compagnie en le laissant se battre à tes côtés.", `Dépense ses points dans l'arbre jusqu'à : ${x.replace(/^Aptitude de chocobo - /, "")}.`, "La dernière aptitude d'un arbre débloque la barde."]; o.g.push("tool:chocobo", "guide:course"); return o; }
    if (/allégeance/.test(x)) { o.s = ["Avance dans l'épopée jusqu'au choix de ta grande compagnie, vers le niveau 20.", `${x}. Tu peux changer de compagnie plus tard, contre des gils.`]; return o; }
    if (HW_COST.test(x.split(" - ").pop())) return buy();
    if (/Companion/.test(x)) { o.s = ["Installe l'application gratuite FFXIV Companion sur ton téléphone.", "Connecte-toi avec ton compte et choisis ton personnage.", "L'objet arrive dans ton courrier mog."]; return o; }
    o.s = [`Il vient de : ${x}.`, "C'était une opération spéciale : regarde le Lodestone pour savoir si elle revient."]; return o;
  }
  if (T === "Chasse") { if (/Rang B/.test(x)) { o.s = [`Trouve ${x}.`]; o.g.push("tool:hunt"); return o; } return buy(); }
  if (HW_COST.test(x.split(" - ").pop()) || HW_COST.test(x)) return buy();
  if (/^Achetable/.test(T)) return buy();
  if (T === "Quête") { const id = Object.keys(howData.quest).find((k) => howData.quest[k].n === x); o.s = id ? hwQuest(id) : [`Fais la quête ${hwQ(x)}. C'est souvent une quête de métier ou de job : parle au maître de ta guilde.`]; o.s.push("Elle donne l'objet en récompense."); return o; }
  o.s = [`${T} : ${x}.`]; return o;
}

// Les hauts faits : ce qu'on demande, où le faire, et comment aller vite
const HW_ACH = [
  [/découvrir (toute )?la carte|pour en découvrir/i, ["Ouvre la carte du lieu : les parties grises sont celles où tu n'es jamais passé.", "En zone ouverte, fais le tour en volant ou en monture : le brouillard s'efface quand tu passes.", "Dans un donjon ou un raid ancien, entre en « Sans restriction » et visite toutes les salles, même les culs-de-sac. Plusieurs visites comptent ensemble."], "guide:vol"],
  [/vieilles? cartes?|déchiffrer/i, ["Récolte la carte demandée sur un point de récolte du bon niveau, une toutes les 18 heures, ou achète-la au marché.", "Déchiffre-la, compare le dessin avec la carte de la zone, puis utilise « Excavation » sur place.", "Bats les gardiens et ouvre le coffre. Une carte récente se fait mieux en groupe, une ancienne se fait seul."], "guide:cartes"],
  [/magie bleue du mage bleu fantôme/i, ["Ça se passe sur l'île de Lunule, avec le job de soutien mage bleu. Monte-le dans les affrontements et apprends chaque action sur les ennemis qui l'utilisent."], "tool:lunule"],
  [/niveau \d+ avec le job mage bleu/i, ["Le mage bleu gagne ses niveaux en zone ouverte : bats des ennemis un peu plus hauts que toi, avec un ami de haut niveau pour les affaiblir.", "Il ne peut pas s'inscrire aux missions aléatoires : les ennemis et les ALÉA font tout le travail."], "guide:magebleu"],
  [/^Finir [\d\s]+donjons \(/i, ["Choisis un job de la catégorie demandée et garde-le : seules les missions faites avec elle comptent.", "Fais chaque jour les missions aléatoires Gain de niveaux et Donjons avancés, puis enchaîne les donjons de niveau 61 ou plus."], "guide:donjons"],
  [/Revue de mode/i, ["Parle à l'arbitre de la Revue de mode, au Gold Saucer, entre le vendredi et le mardi matin.", "Porte des pièces qui collent aux quatre indices de la semaine, et teins-les de la bonne couleur. Les joueurs partagent la solution chaque vendredi."], "guide:goldsaucer"],
  [/Khloe/i, ["Prends chaque semaine le journal de Khloe, à Idyllée, et colle neuf cachets en faisant les missions indiquées.", "Rends-le avant la date limite : un journal rendu compte pour une récompense."], "tool:khloe"],
  [/un sifflet chocobo/i, ["Atteins le niveau 20 et entre dans une grande compagnie, par l'épopée.", "Achète la licence de chocobo à ta compagnie : 200 sceaux de compagnie. La quête qui suit te donne ta monture."], "guide:debut"],
  [/étape.*Mascarade|Grande Mascarade/i, ["Ça se passe à la Grande Mascarade, à Ul'dah, avec le mage bleu niveau 50 ou plus."], "guide:magebleu"],
  [/mages? bleus?/i, ["Forme un groupe de mages bleus, ou rejoins-en un par la recherche d'équipe. Il faut les bons sorts à l'avance."], "guide:sortsbleus"],
  [/dédale bestial|dresseur|bestia/i, ["Ça se passe avec le dresseur. Garde plusieurs bêtes bien montées, de types différents."], "guide:dresseur"],
  [/triple triade/i, ["Ouvre le Triple Triade au Gold Saucer, puis enchaîne les duels contre les PNJ faciles. Les tournois comptent aussi."], "guide:triade"],
  [/choc des mascottes/i, ["Ça se passe au Gold Saucer, au coin Choc des mascottes. L'entraînement contre l'ordinateur suffit souvent."], "guide:goldsaucer"],
  [/course de chocobos?|chocobos? de course|chocobo-course/i, ["Ça se passe à la place des chocobos du Gold Saucer. Fais les courses par l'outil de mission."], "tool:chocobo"],
  [/JACTA|Frappe fatale|Gold Saucer|cactpot|PGS|roulette/i, ["Ça se passe au Gold Saucer. Passe quand un JACTA est annoncé : un toutes les 20 minutes."], "guide:goldsaucer"],
  [/Entraîner .*chocobos|chocobos d'autres/i, ["Ça se passe dans les écuries des quartiers résidentiels : ouvre l'écurie d'une compagnie ou d'un voisin, et entraîne leurs chocobos.", "Chaque écurie remet le compteur à zéro au bout d'une heure : fais le tour du quartier."], "tool:chocobo"],
  [/Crystalline Conflict|The Feast|Front\b|Ailes rivales|Worqor Chirteh|Champs de la Gloire|JcJ|Fouler|ennemis? .*soldats?|soldats ennemis|Gorge dérobée|Ruines frontalières|Hidden Gorge|Onsal|Seize/i, ["Ça se passe en JcJ. Inscris-toi chaque jour à la mission aléatoire JcJ : elle rapporte aussi de l'expérience."], "guide:jcj"],
  [/satisfaction|objets collectionnables à/i, ["C'est une commande spéciale : débloque ce client avec sa quête, puis livre-lui des objets chaque semaine.", "Tu as 12 livraisons par semaine en tout, 6 au plus par client. Vise la meilleure qualité."], "guide:commandes"],
  [/rang \d+ .*réputation|réputation auprès/i, ["C'est un peuple allié : fais ses trois quêtes chaque jour, et la quête de rang quand elle apparaît."], "guide:tribus"],
  [/Félicité insulaire|île-refuge|insulaires?\b.*(culture|animal|atelier)|cultures? sur/i, ["Ça se passe sur ta Félicité insulaire. Le compteur monte tout seul si tu t'en occupes régulièrement."], "tool:isle"],
  [/lunule/i, ["Ça se passe sur l'île de Lunule, au niveau 100. Joue en groupe, les affrontements critiques vont plus vite."], "tool:lunule"],
  [/Bozja|Zadnor|Delubrum|Dalriada|Castrum Lacus|bozjien/i, ["Ça se passe à Bozja ou à Zadnor, au niveau 80. Passe par la recherche d'équipe ou un groupe organisé."], "tool:bozja"],
  ...DD_GUIDES.slice(0, 4).map(([r, g]) => [r, ["Ça se passe dans ce donjon sans fond. Son guide explique chaque boss et comment te préparer."], `guide:${g}`]),
  [/Eurêka Orthos|sans fond|Palais des morts|Pilier des cieux|Sanctuaire des pèlerins|sous-sol|étage/i, ["Ça se passe dans les donjons sans fond. En groupe fixe pour les derniers étages, seul si on te le demande : une seule vie, prépare tes poteries."], "guide:sansfond"],
  [/Eurêka|Anemos|Pagos|Pyros|Hydatos|Arsenal|logos/i, ["Ça se passe à Eurêka, au niveau 70. Suis un groupe qui enchaîne les monstres notoires."], "tool:eureka"],
  [/cosmique|maîtrise en tant|Phaenna|Oizys|Auxesia|Sinus/i, ["Ça se passe en exploration cosmique, avec un artisan ou un récolteur. Vise l'or à chaque mission."], "guide:cosmique"],
  [/Azurée|Kupo de la fortune|recon.?struc|Diadème|Tombeplume|chantier/i, ["Ça se passe à Azurée, à Ishgard, et au Diadème pour la récolte."], "guide:artisan"],
  [/cibles? d'élite|contrats? de chasse|Chasse/i, ["C'est la chasse : suis un train de chasse sur ton centre de données, les cibles s'enchaînent vite."], "tool:hunt"],
  [/coffre d'Oneiron|Uznair|Aquapole|Lyhe Ghiah|Ludodrome|Gymnasion|Ja Ja Gural|cartes? au trésor|vieille carte/i, ["Ça se passe avec les cartes au trésor. Forme un groupe de huit où chacun apporte sa carte."], "tool:tresor"],
  [/pêche en mer|expédition de pêche|bonus .* pêche/i, ["Le bateau part toutes les deux heures de Limsa Lominsa. Le bonus dépend du trajet et des poissons du moment."], "tool:ocean"],
  [/pêcher|poisson|prises? légendaires?|harponn/i, ["Monte pêcheur, et regarde les heures et la météo de chaque prise avant de partir."], "tool:clock"],
  [/filons?|carrières?|extraire|arbres? matures?|végétation|récolter/i, ["Le compteur monte à chaque coup donné sur un point. Choisis un point avec beaucoup d'essais, et enchaîne en écoutant autre chose."], "tool:clock"],
  [/synthèses?|fabriqu|carnet d'artisanat|carnet de notes/i, ["Chaque recette différente ne compte qu'une fois : remplis ton carnet d'artisanat page par page, en synthèse rapide.", "Achète au marché les ingrédients pénibles, et saute les recettes chères."], "tool:artisanat"],
  [/mandats?/i, ["Les autorisations de mandat reviennent toutes les douze heures : trois à la fois, cent au plus. Pour les métiers, un gros mandat compte autant qu'un petit."], "tool:level"],
  [/matérias?|transmatérial|sertir|matérialis/i, ["Ouvre la matérialisation et le sertissage avec les quêtes « Matérialisation spirituelle » et « Attachement spirituel », au feu de joie du Thanalan central (X : 23,9 Y : 13,7). Sertis des matérias bon marché : seul le nombre compte."], "guide:materia"],
  [/recyclage/i, ["Le recyclage s'ouvre au niveau 30 d'un artisan, avec la quête « Des avantages du recyclage ». Recycle ce que tu ramasses en donjon, ou des poissons bon marché."], "guide:artisan"],
  [/orchestrion|rouleaux?/i, ["Chaque rouleau différent compte. Commence par ceux du marché et des vendeurs."], "guide:orchestrions"],
  [/mascottes?/i, ["Regarde la page Mascottes : les plus faciles à avoir sont celles des vendeurs, des quêtes et du marché."], "guide:mascottes"],
  [/montures?/i, ["Regarde la page Montures de l'appli : elle dit comment avoir chacune."], "guide:montures"],
  [/niveau \d+ avec/i, ["Alterne missions aléatoires du jour, donjons de ton niveau et carnet de chasse. Les jobs de combat vont vite avec la mission aléatoire : Gain d'expérience."], "guide:niveaux"],
  [/vents éthérés/i, ["Ouvre la boussole éthérée : elle montre les vents de la zone. Certains viennent de quêtes marquées d'un plus bleu.", "Quand tous les vents sont pris, tu peux voler dans la zone."], "guide:vol"],
  [/carnet d'exploration|lieux notoires/i, ["Ouvre le carnet d'exploration. Chaque lieu demande souvent une heure, une météo et une émote précises.", "Fais d'abord ceux qui ne demandent rien, puis regarde la météo pour les autres."], "tool:clock"],
  [/ressuscit/i, ["Joue un soigneur, un invocateur ou un mage rouge dans les gros affrontements : les zones d'exploration vont le plus vite."], ""],
  [/escouade|incursion/i, ["C'est l'escouade de ta grande compagnie : elle s'ouvre au grade de sous-lieutenant."], ""],
  [/ALÉA/i, ["Enchaîne les ALÉA dans la bonne zone, avec un groupe trouvé par la recherche d'équipe."], "tool:level"],
  [/hauts faits de la série/i, ["Il arrive tout seul quand toute la série est finie. Cherche le nom de la série dans la page Hauts faits pour voir ce qui te manque."], ""],
  [/points d'azur/i, ["Ces points se gagnaient en participant à la reconstruction d'Azurée, à Ishgard. Livre des objets fabriqués à Potkin, ou des récoltes du Diadème."], "guide:artisan"],
  [/points de maîtrise|perforateur/i, ["Ça se passe en exploration cosmique, avec un artisan ou un récolteur."], "guide:cosmique"],
  [/\bbêtes\b/i, ["Ça se passe avec le dresseur : fais combattre plusieurs bêtes à tour de rôle pour les faire monter."], "guide:bestiaire"],
  [/jobs de soutien|Tour fourchue/i, ["Ça se passe sur l'île de Lunule. Les jobs de soutien montent en jouant avec eux dans les affrontements."], "tool:lunule"],
  [/actions de magie bleue/i, ["Apprends les sorts un par un : la page Magie bleue de l'appli dit où trouver chacun."], "guide:sortsbleus"],
  [/objets collectionnables/i, ["Fabrique ou récolte des objets de collection, et livre-les au comptoir des collectionnables d'une grande ville."], "guide:commandes"],
  [/adjuration|alter ego/i, ["Fais tes donjons de l'épopée avec les compagnons de l'histoire au lieu de joueurs : eux aussi gagnent de l'expérience.", "Choisis le donjon le plus haut permis, et change de compagnons quand l'un est au maximum."], "guide:donjons"],
  [/missions de ravitaillement/i, ["Livre chaque jour des objets fabriqués ou récoltés à l'officier du personnel de ta grande compagnie. Une demande par métier et par jour."], "guide:artisan"],
  [/sceaux de compagnie/i, ["Le compteur monte avec les ALÉA et surtout en donnant l'équipement ramassé en donjon à ta grande compagnie."], "guide:gils"],
  [/opérations? de guilde/i, ["Ce sont de petits combats à quatre, du niveau 10 au niveau 40, dans l'outil de mission. Fais-les en « Sans restriction », seul : une minute chacun."], "guide:donjons"],
  [/trésors? cachés?/i, ["Ça se passe dans les donjons sans fond : utilise une poterie d'intuition à chaque étage."], "guide:sansfond"],
  [/missions de haut niveau|palmarès|donjons ou défis|donjons différents/i, ["Les missions aléatoires du jour comptent. En « Sans restriction », les vieux donjons se finissent en quelques minutes."], "guide:donjons"],
  ...DD_GUIDES.slice(4).map(([r, g]) => [r, ["C'est un donjon à embranchements : seul ou à quatre, refais-le en prenant un chemin différent. Son guide décrit chaque fin."], `guide:${g}`]),
  [/journal d'exploration/i, ["C'est un donjon à embranchements : seul ou à quatre, refais-le en prenant un chemin différent à chaque fois."], "guide:variant"],
  [/resplendissante?s?/i, ["C'est un outil légendaire : le guide des outils détaille chaque étape."], "guide:routils"],
  [/^(Finir|Vaincre|Survivre)/i, ["Trouve la mission dans l'outil de mission. Si elle est ancienne, coche « Sans restriction » et viens à quelques-uns."], "guide:extreme"],
  [/quêtes différentes|quêtes de classe/i, ["Suis les quêtes de l'épopée, de job et annexes : elles comptent toutes. Celles marquées d'un plus bleu ouvrent du contenu."], "guide:debut"],
  [/^(Obtenir|Parler)/i, ["Réunis les pièces demandées, puis équipe-les si on te le demande. Chaque pièce a sa fiche dans l'appli : cherche-la par son nom."], ""],
];
function hwAchieve(a) {
  const d = String(a.description || "").replace(/\u00ad/g, "").replace(/\s+/g, " ").trim(), k = howData.achx[a.id] || {}, o = { t: "Comment le faire", s: [`Ce qu'on te demande : ${d}`], n: [], g: [] };
  if (!d) o.s = [];
  if (a.type?.name === "Legacy") return { ...o, s: [...o.s, "Ce haut fait date de la toute première version du jeu, avant 2013 : il ne peut plus s'obtenir."] };
  if (/Yo-kai|spectre|chat métallique/i.test(d) && /saisonnier/.test(a.category?.name || "")) return { ...o, s: [...o.s, "C'est la collaboration Yo-kai Watch : elle revient de temps en temps. Le Lodestone l'annonce.", "Pendant l'événement, sors la bonne mascotte et enchaîne les ALÉA de sa région pour gagner ses médailles, puis échange-les au Gold Saucer."], g: ["coll:events"] };
  for (const q of k.q || []) o.s.push(...hwQuest(q));
  if (k.i) for (const id of k.i.slice(0, 3)) { o.s.push(...hwOpen(id), hwEnter(id)); if (/extrême|sadique|fatal|chaotique/.test(howData.inst[id]?.n)) o.g.push("tab:logs"); }
  if (k.h) o.s.push(`Fais d'abord ces hauts faits : ${(d.match(/“[^”]+”/g) || []).join(" ")}. Cherche-les par leur nom dans la page Hauts faits.`);
  if (!k.q && !k.i?.length || HW_ACH.slice(0, 2).some(([r]) => r.test(d))) {
    const line = RELIC_LINE_GUIDE[a.category?.name] || (/Armes du zodiaque/.test(a.category?.name) ? "rantique" : /Outils/.test(a.category?.name) ? "routils" : /^Objets$/.test(a.type?.name) && /Donjons sans fond/.test(a.category?.name) ? "sansfond" : "");
    if (line) { o.s.push("C'est une étape d'une relique : le guide de la lignée détaille tout, dans l'ordre."); o.g.push("guide:" + line); }
    else if (/classement|place|rang.*saison|saison/i.test(d) && /JcJ/.test(a.type?.name || "")) { o.s.push("C'est un classement de saison : il se joue en partie classée, et se compte à la fin de la saison.", "Une saison passée ne revient pas : vise celle en cours."); o.g.push("guide:jcj"); }
    else { const h = HW_ACH.find(([r]) => r.test(`${d} ${a.category?.name || ""}`)); if (h) { o.s.push(...h[1]); if (h[2]) o.g.push(h[2]); } }
  }
  const n = (d.match(/(\d[\d \u202f\u00a0]*)\s*(?:fois|victoires|mandats|ennemis|objets|cibles|parties|duels|batailles|coffres|confrontations|synthèses|cultures|soldats)/) || [])[1];
  if (n && +n.replace(/\D/g, "") >= 20) o.n.push(`Compte dans la durée : ${n.trim()}, à répartir sur plusieurs semaines. Un peu chaque jour suffit.`);
  if (/événements? saisonnier/i.test(a.category?.name || "")) o.n.push("L'événement de cette quête est peut-être terminé : dans ce cas, le haut fait n'est plus faisable.");
  o.s.push("Suis ta progression en jeu : menu Personnage, Hauts faits. Le compteur y est affiché pour la plupart.");
  const rw = a.reward?.name; if (rw) o.n.push(`Récompense : ${a.reward.type === "Title" ? `le titre ${hwQ(typeof rw === "string" ? rw : rw.male || Object.values(rw)[0])}` : rw}.`);
  return o;
}
// Les bêtes du dresseur : les sources sont en anglais, on les traduit
function hwBeast(i) {
  const all = (i.sources || []).map((s) => howData.beast[s.text]).filter(Boolean), wild = all.filter((b) => b.lv).sort((a, b) => (a.k === "hunt") - (b.k === "hunt") || a.lv - b.lv), shop = all.find((b) => b.k === "shop"), out = [];
  const where = (b) => b.k === "duty" ? `dans ${hwQ(howData.inst[b.i]?.n || howData.cfcn?.[b.i] || "la mission")}` : `${b.z}${hwPos(b.x, b.y)}`;
  const line = (b) => `${b.n}, niveau ${b.lv} : ${where(b)}${b.k === "hunt" ? `, cible de chasse de rang ${b.e}. Elle n'est pas toujours là` : b.k === "fate" ? `, pendant l'ALÉA ${hwQ(b.e)}` : ""}.`;
  if (wild.length) {
    const g = ["guide:bestiaire"]; if (wild.some((b) => b.k === "hunt")) g.push("tool:hunt");
    out.push({ t: "La capturer", s: [`Monte ton dresseur au niveau ${wild[0].lv} environ.`, `Trouve la bête. ${line(wild[0])}`, ...(wild[0].k === "duty" && howData.inst[wild[0].i] ? hwOpen(wild[0].i) : []),
      "Baisse ses points de vie, lance « Capture » quand il en reste peu, puis achève-la.", "Tu la tues d'un coup ? Commence par « Capture » : le coup la laisse en vie. Relance-la, puis achève.", "Raté ? Attends qu'elle réapparaisse et recommence."],
      n: wild.length > 1 ? [`On la trouve aussi ici : ${wild.slice(1, 7).map(line).join(" ")}`] : [], g });
  }
  if (shop) out.push({ t: "L'échanger", s: ["Gagne des essences bestiales avec le dresseur, surtout dans le Dédale bestial.", `Va voir le marchand du cornago, au Ranch de Brancharquée, et échange ${shop.c} essences bestiales de ${shop.e === "Bright" ? "haute" : "basse"} qualité.`], n: [], g: ["guide:dresseur"] });
  for (const s of i.sources || []) if (!howData.beast[s.text]) out.push(hwSource(s, i, "beasts"));
  return out;
}
// Ce qu'on fait de l'objet une fois en poche
const HW_USE = { mounts: "Utilise l'objet depuis ton inventaire : la monture rejoint ton répertoire.", minions: "Utilise l'objet depuis ton inventaire : la mascotte rejoint ton répertoire.", orchestrions: "Utilise le rouleau depuis ton inventaire, puis écoute-le sur l'orchestrion d'une auberge ou d'une maison.",
  emotes: "Si c'est un objet, utilise-le depuis ton inventaire : l'émote s'ajoute à ta liste.", hairstyles: "Utilise l'objet, puis passe chez l'esthéticien, avec la sonnette de ta chambre d'auberge.", bardings: "Utilise l'objet, puis choisis la barde dans la fenêtre Compagnon.", facewear: "Utilise l'objet, puis choisis les lunettes dans la fenêtre Personnage.",
  fashions: "Utilise l'objet, puis sors l'accessoire depuis le menu Personnage.", cards: "Utilise la carte depuis ton inventaire : elle rejoint ta liste.", frames: "Utilise l'objet, puis choisis le décor dans l'éditeur de portraits." };

// Cadres : FFXIV Collect ne donne pas de source, on part des vendeurs et du nom
function hwFrame(i, item) {
  const n = i.name || "", s = n.match(/S(\d+)$/), o = { t: "Comment l'obtenir", s: [], n: [], g: [] };
  if (/du conflit|Crystalline Conflict/.test(n)) { o.s = [s ? `C'est une récompense de la saison ${s[1]} de Crystalline Conflict.` : "C'est une récompense de Crystalline Conflict.", "Joue des parties classées pendant la saison et atteins le rang ou la place indiqués par le nom du cadre.", "Une fois la saison finie, ce cadre ne se gagne plus : vise ceux de la saison en cours."]; o.g.push("guide:jcj"); return o; }
  const d = Object.values(howData.inst).find((m) => m.n.length > 5 && hwLow(n).includes(hwLow(m.n).replace(/^(l'|le |la |les )/, "")));
  if (d) { const id = Object.keys(howData.inst).find((k) => howData.inst[k] === d); o.s = [...hwOpen(id), hwEnter(id), "Bats le boss : le cadre est donné par le combat, un haut fait ou un coffre selon le cas."]; return o; }
  if (/Front|Ailes|Loup|JcJ/i.test(n)) { o.s = ["C'est un cadre de JcJ : il se gagne avec les victoires, les hauts faits ou les séries JcJ.", "Joue la mission aléatoire JcJ du jour, puis regarde les boutiques de la Jetée de l'Antre des loups."]; o.g.push("guide:jcj"); return o; }
  o.s = [`Regarde dans l'éditeur de portraits, en jeu : pointe le cadre ${hwQ(n)}, le jeu dit comment le débloquer.`, `Il est arrivé avec la mise à jour ${i.patch} : il est souvent lié à un contenu de cette période${i.item_name ? `, et se présente sous la forme de l'objet ${hwQ(i.item_name)}` : ""}.`]; return o;
}
// Reliques : la bonne étape de la lignée, lue dans le guide
// Étape d'une relique : l'ordre du répertoire quand la lignée est complète, sinon le nom
const HW_RELIC = {
  "Armes antiques": (i) => [Math.ceil(i.order / 10)],
  "Armes anima": (i) => [Math.ceil(i.order / 13)],
  "Armes Eurêka": (i) => { const t = Math.ceil(i.order / 15) - 1; return t < 4 ? [1, t] : t < 7 ? [2, t - 4] : t < 10 ? [3, t - 7] : t < 14 ? [4, t - 10] : [5]; },
  "Armes de la résistance": (i) => hwByName(i, [[/Gunnhildr/, 6], [/verdict des Juges amélior/, 5], [/verdict des Juges/, 4], [/in memoriam/, 3], [/amélior/, 2], [/./, 1]]),
  "Armes des Manderville": (i) => hwByName(i, [[/manderveill/, 4], [/majestu/, 3], [/éblouiss/, 2], [/./, 1]]),
  "Armes fantômes": (i) => hwByName(i, [[/occultum/, 5], [/eclipticum/, 4], [/obscurum/, 3], [/penumbra/, 1], [/umbra/, 2], [/./, 1]]),
};
const hwByName = (i, list) => [list.find(([r]) => r.test(i.name))[1]];
// Outils : la section de la lignée, et la ligne du tableau à mettre en avant
const HW_TOOL_ROW = {
  "Outils cosmiques": (i) => hwByName(i, [[/constellations/, 3], [/hyperspati/, 2], [/spatia/, 1], [/./, 0]])[0],
  "Outils des merveilles": (i) => Math.ceil(i.order / 11) - 2,
  "Outils de Cielacier": (i) => Math.ceil(i.order / 11) - 2,
  "Armure de classe d'Eurêka": () => 0, "Armure de classe d'Eurêka +1": () => 1, "Armure de classe d'Eurêka +2": () => 2, "Armure Eurêka Anemos": () => 3,
  "Armure élémentaire": () => 0, "Armure élémentaire +1": () => 1, "Armure élémentaire +2": () => 2,
};
function hwRelic(i) {
  const line = i.type?.name || "", id = RELIC_LINE_GUIDE[line] || RELIC_CAT_GUIDE[i.type?.category] || "reliques", g = guideById(id), o = { t: "Comment l'obtenir", s: [], n: [], g: ["guide:" + id], body: "" };
  const v = (howData.relic[i.id] || []).map((k) => howData.shop[k]).filter((x) => x[4]?.length), rule = HW_RELIC[line]?.(i);
  const sec = rule ? `Étape ${rule[0]}` : hwRelicSec(i), row = rule ? rule[1] : HW_TOOL_ROW[line]?.(i);
  const at = g?.body.findIndex(([k, x]) => k === "h" && (x === sec || /^[\s\u00a0:—]/.test(x.slice(sec.length)) && x.startsWith(sec))) ?? -1;
  if (sec && at >= 0) {
    let end = g.body.findIndex(([k], j) => j > at && k === "h"); if (end < 0) end = g.body.length;
    const steps = g.body.filter(([k, x]) => k === "h" && /^Étape \d/.test(x)), n = rule?.[0];
    o.t = g.body[at][1].replace(/^Étape (\d+)/, (m) => n ? `${m} sur ${steps.length}` : m);
    o.body = guideBodyHtml(g.body.slice(at + 1, end), row);
    if (n > 1) o.n.push(`Il faut d'abord avoir fini l'étape ${n - 1} avec la même arme : « ${steps[n - 2][1].replace(/^Étape \d+[\s\u00a0]*[—:][\s\u00a0]*/, "")} ».`);
    if (row === -1) o.n.push("Cet outil est le premier de la lignée : il ne demande aucune étape du tableau.");
    else if (row >= 0) o.n.push("La ligne en couleur du tableau est celle de cette pièce.");
  } else o.s.push("Le guide de la lignée explique tout, étape par étape.");
  if (v.length) o.n.push(`Échange exact pour cette pièce : ${v.slice(0, 2).map((x) => `${hwCost(x[4])}${x[0] ? ` chez ${x[0]}${x[1] ? `, ${x[1]}${hwPos(x[2], x[3])}` : ""}` : ""}`).join(" ; ou ")}.`);
  return o;
}
function hwRelicSec(i) {
  const l = i.type?.name || "", n = i.name || "", c = i.type?.category;
  if (c === "armor") return /élémentaire/i.test(l) ? "Eurêka : la tenue élémentaire" : /Eurêka/i.test(l) ? "Eurêka : la tenue Anemos" : /Bozjan/.test(l) ? "Bozja : la tenue bozjienne" : /Juges/.test(l) ? "Bozja : la tenue du verdict des Juges" : /Gunnhildr/.test(l) ? "Bozja : la tenue de Gunnhildr" : /idéaliste/i.test(l) ? "Bozja : les tenues des idéalistes" : /naufragé/.test(l) ? "Lunule : la tenue de naufragé du croissant" : /vision/.test(l) ? "Lunule : la tenue de vision fantomatique" : l;
  if (/GARO/.test(l)) return "Les tenues et armes GARO";
  if (l === "Armes des donjons sans fond") return /padja|kinna/i.test(n) ? "Les armes du Palais des morts" : /empyré/i.test(n) ? "Les armes du Pilier des cieux" : /Orthos|enaretos/i.test(n) ? "Les armes d'Eurêka Orthos" : "Les armes du Sanctuaire des pèlerins";
  return l;
}
const guideTableHtml = ([head, ...rows], on) => `<div class="gd-table"><table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r, n) => `<tr${n === on ? ' class="on"' : ""}>${r.map((c, k) => `<td data-l="${esc(head[k] || "")}">${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
// Texte d'un guide : « Nom : explication » met le nom en gras, les coordonnées et les commandes ressortent
const gdTxt = (t) => esc(t).replace(/^([^:.(«]{2,44}) : (?=\S)/, "<b>$1</b> : ").replace(/\(X : [\d,]+ Y : [\d,]+\)/g, `<span class="gd-xy">$&</span>`).replace(/(^|\s)(\/[a-z]{2,}(?: atk)?)(?=[\s.,)]|$)/g, "$1<code>$2</code>");
const guideBodyHtml = (body, on) => body.map(([k, x]) => k === "h" ? `<h3>${esc(x)}</h3>` : k === "p" ? `<p>${gdTxt(x)}</p>` : k === "tip" ? `<p class="gd-tip">${gdTxt(x)}</p>` : k === "table" ? guideTableHtml(x, on) : k === "pics" ? ddPicsHtml(x) : k === "arch" ? ddArchHtml(x) : k === "rec" ? `<div data-dd-rec="${x}"><p class="loading">Chargement des récompenses…</p></div>` : k === "fold" ? `<details class="gd-fold"><summary>${esc(x[0])}</summary>${guideBodyHtml(x[1])}</details>` : `<${k} class="jg-list">${x.map((t) => `<li>${gdTxt(t)}</li>`).join("")}</${k}>`).join("");

// Toute la fiche
function howtoBlocks(i, coll) {
  const item = howData.item[i.item_id], out = [], relic = coll === "relics" || !!i.type?.category;
  if (coll === "achievements") return { out: [hwAchieve(i)], tips: [] };
  if (relic) return { out: [hwRelic(i)], tips: [] };
  if (coll === "beasts") return { out: hwBeast(i), tips: [] };
  const seen = new Set;
  for (const s of i.sources || []) { const b = hwSource(s, i, coll, item); const k = b.t + b.s.join(); if (!seen.has(k)) { seen.add(k); out.push(b); } }
  // Vendeurs connus que la source ne cite pas
  const text = hwLow((i.sources || []).map((s) => s.text).join(" ") + out.map((b) => b.s.concat(b.n).join(" ")).join(" "));
  const left = (item?.v || []).map((k) => howData.shop[k]).filter((v) => v[0] && !text.includes(hwLow(v[0])) && !text.includes(hwLow(hwCost(v[4]))));
  if (left.length && (coll === "frames" || !/Premium|Événement/.test((i.sources || []).map((s) => s.type).join()))) {
    const pay = hwPay(hwCost(left[0][4]));
    out.push({ t: "Échange auprès d'un vendeur", s: [...pay.s, ...left.slice(0, 3).map((v, k) => `${k ? "Ou bien va" : "Va"} voir ${v[0]}${v[1] ? `, ${v[1]}${hwPos(v[2], v[3])}` : ""}, et échange ${hwCost(v[4])}.`.replace(/et échange ([\d\s\u202f\u00a0]+gils)\.$/, "et achète-le pour $1."))], n: [], g: pay.g });
  }
  if (coll === "frames" && item?.q) for (const q of item.q) out.push({ t: "Par une quête", s: [...hwQuest(q), "Le cadre fait partie des récompenses."], n: [], g: [] });
  if (!out.length) out.push(coll === "frames" ? hwFrame(i, item) : { t: "Comment l'obtenir", s: ["Aucune source connue pour l'instant : l'objet est peut-être trop récent, ou retiré du jeu.", "Regarde sa description en jeu, dans ton répertoire : elle donne souvent un indice."], n: [], g: [] });
  const tips = [];
  if (item?.m) tips.push(["Il se vend au marché : compare son prix avec le temps que tu passerais à le chercher.", "tool:market"]);
  if (item?.d?.length && !(i.sources || []).some((s) => /Recycl/.test(s.text))) tips.push([`Il peut aussi sortir du recyclage de : ${item.d.join(", ")}.`]);
  if (item?.z) tips.push(["Tu l'as déjà eu puis jeté ? Le Consigneur, dans les grandes villes, peut le rendre."]);
  if (HW_USE[coll]) tips.push([`Une fois obtenu : ${HW_USE[coll][0].toLowerCase()}${HW_USE[coll].slice(1)}`]);
  return { out, tips };
}
function howtoHtml(i, coll) {
  const { out, tips } = howtoBlocks(i, coll), many = out.length > 1;
  const link = (g) => { const [t, k] = g.split(":"); return `<button class="ghost small" ${t === "guide" ? `data-open-guide="${k}"` : `data-guide-go="${esc(g)}"`}>${esc(HW_LINK[g] || (t === "guide" ? "Guide complet : " + (guideById(k)?.title || k) : "Ouvrir"))} →</button>`; };
  const li = (a) => a.length ? `<ol class="jg-list">${a.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>` : "";
  const block = (b) => `${li(b.s.filter(Boolean))}${b.body || ""}${b.n.map((x) => `<p class="jg-goal">${esc(x)}</p>`).join("")}${b.g.length ? `<div class="gd-links hw-links">${[...new Set(b.g)].slice(0, 3).map(link).join("")}</div>` : ""}`;
  return `<section class="hw"><h2>Comment l'obtenir</h2>${many ? `<p class="muted small">${out.length} moyens. Un seul suffit, sauf si l'objet a plusieurs formes.</p>` : ""}
    ${out.map((b, k) => many && k > 0 ? `<details><summary>${esc(b.t)}</summary>${block(b)}</details>` : `<h3>${esc(b.t)}</h3>${block(b)}`).join("")}
    ${tips.length ? `<h3>Bon à savoir</h3><ul class="jg-list">${tips.map(([t]) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}</section>`;
}
// Remplit la fiche ouverte ; les données ne se chargent qu'une fois
function fillHowto(i, coll) {
  const $b = document.getElementById("howBox");
  if (!$b) return;
  Promise.all([loadHow(), loadGuides()]).then(() => {
    if (!$b.isConnected) return;
    $b.innerHTML = howtoHtml(i, coll);
    bindGuideOpen($b);
    $b.querySelectorAll("[data-open-guide],[data-guide-go]").forEach((x) => x.addEventListener("click", () => $modal.classList.add("hidden")));
  }).catch((e) => { if ($b.isConnected) $b.insertAdjacentHTML("afterbegin", `<p class="error small">Mode d'emploi illisible : ${esc(e.message)}</p>`); });
}
