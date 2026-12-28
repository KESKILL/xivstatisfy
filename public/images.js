/* ---------- Images des catégories ----------
   Illustrations officielles du jeu, servies par xivapi (numéros d'icônes) : bandeaux des missions (112xxx), des quêtes (100xxx-101xxx),
   images des tutoriels (15xxxx, en français) et cartes Triple Triade (87xxx). */
const picUrl = (id, hd = id < 100000) => { if (typeof id === "string") return id; const n = String(id).padStart(6, "0"), d = n.slice(0, 3) + "000/"; return `${XIV}/asset?path=ui/icon/${d}${id >= 150000 && id < 153000 ? "fr/" : ""}${n}${hd ? "_hr1" : ""}.tex&format=webp`; };
const picImg = (id, cls = "", hd) => id ? `<img class="${cls}" src="${picUrl(id, hd)}" alt="" loading="lazy">` : "";
// Rangée de cartes à cliquer : [valeur, nom, image, petite ligne]. attr = attribut data-… lu par la page ; off = raison si la carte est bloquée
const picCards = (items, attr, cur, { label = "Catégories", cls = "", off = "" } = {}) => `<div class="pcs ${cls}" role="group" aria-label="${label}">${items.map(([v, name, img, sub]) =>
  `<button class="pc${String(v) === String(cur) ? " active" : ""}" data-${attr}="${v}" aria-pressed="${String(v) === String(cur)}"${off && String(v) !== String(cur) ? ` disabled title="${off}"` : ""}>${picImg(img)}<span><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}</span></button>`).join("")}</div>`;
// « 🗺️ Eureka » -> « Eureka » : l'image remplace le petit dessin
const noEmoji = (l) => l.slice(l.indexOf(" ") + 1);

const PIC_GUIDE = { debut: 100004, niveaux: 112034, equip100: 112057, materia: 100286, donjons: 112001, routine: 100009, vol: 152171, gils: 150471, extreme: 112056,
  eureka: 112275, bozja: 112432, lunule: 112593, sansfond: 112620, variant: 112494, ddpalais: 112175, ddpilier: 112298, ddorthos: 112507, ddpelerins: 112615, vsildih: 112495, vrokkon: 112533, valoalo: 112549, vcamelot: 112645, chasse: 100463, cartes: 100814, cosmique: 101444, magebleu: 100830, dresseur: 101486,
  artisan: 100050, recolte: 100056, peche: 100101, servants: 150511, commandes: 100957, tribus: 100603, goldsaucer: 152131, triade: 152121, course: 112084, logement: 151551,
  compagnie: 150961, mirage: 152581, jcj: 112471, ile: 101184, montures: 152081, mascottes: 150461, hautsfaits: 151491, orchestrions: 152411, emotes: 100537, coiffures: 151691,
  lunettes: 152951, accessoires: 100207, bardes: 152101, portraits: 152571, sortsbleus: 152771, bestiaire: 150781, cartestt: 112197, evenements: 100738, farmer: 112563,
  reliques: 100166, fatales: 112469, rantique: 100165, ranima: 100500, reureka: 100764, rresistance: 101022, rmanderville: 101205, relique: 101472, routils: 101237, rarmures: 100990 };
const PIC_GROUP = { explo: 112323, craft: 100050, gils: 151451, jeux: 100634, sites: 150801 };
const PIC_TOOL = { eureka: 112275, bozja: 112432, lunule: 112593, tresor: 100814, hunt: 100463, ocean: 112383, clock: 100056, sim: 100050, artisanat: 100052, level: 112034,
  market: 150471, devises: 151451, retainer: 150511, housing: 151551, subs: 100699, chocobo: 152081, isle: 101184, khloe: 100545, faux: 112670, cactpot: 100790, pano: 81005, quetes: 150021, modeles: 152571, objets: 26557 };
const picColl = (k) => PIC_GUIDE[k === "relics" ? "reliques" : COLL_GUIDE[k]];
const PIC_EUREKA = { 1: 112275, 2: 112308, 3: 112323, 4: 112338 }, PIC_LUNULE = { sud: 112593, nord: 112662 }, PIC_BOZJA = { sud: 112401, zad: 112432 };
// Guides de raid : images des parties. Sans image officielle du boss, on prend le premier schéma de la page
const PIC_RAID = { ba: { prep: 100764, path: 112338, ozma: 68146 }, drs: { prep: 100988, memento: 100990, soudee: 87307, avowed: 87308 },
  ft: { prep: 101417, jobs: 152981, halls: 101418, mag: 87440 }, ftm: { prep: 101503, jobs: 152981, halls: 101502 }, car: { prep: 112586, dark: 87140, loot: 151091 } };
const PIC_RAID_DEF = { ba: 112338, drs: 112417, ft: 112593, ftm: 112662, car: 112586 };
const picRaid = (g, key, part) => PIC_RAID[key][part] || g.pages[part]().match(/<img src="(data:image[^"]+)"/)?.[1] || PIC_RAID_DEF[key];

// Combats FF Logs -> image de la mission
const PIC_ENC = (() => {
  const m = {}, put = (first, ...ids) => ids.forEach((id, i) => { if (id) m[first + i] = 112000 + id; });
  put(101, 638, 640, 642, 644, 644); put(93, 568, 570, 572, 574, 598, 600, 602, 604); // AAC
  put(1071, 563, 565, 261, 296, 374, 469, 518, 588, 587, 596, 613, 628, 636, 660, 658); put(3009, 274, 322, 340, 292, 670); put(4550, 647, 657);
  put(4539, 559, 560, 561, 494, 534, 550, 584, 592, 611, 625, 634); put(78, 449, 451, 453, 455, 455, 485, 487, 489, 491, 491, 525, 527, 529, 531, 531);
  put(1058, 444, 446, 261, 296, 374, 467, 0, 469, 483, 504, 518, 523, 545); put(3001, 74, 29, 52, 32, 127, 202, 213, 122);
  put(4520, 347, 348, 349, 373, 378, 399, 406, 428, 440, 441, 442, 465, 481, 494, 502, 521, 534, 543, 550);
  put(65, 351, 353, 355, 357, 386, 388, 390, 392, 408, 410, 412, 414, 414); put(1045, 359, 361, 261, 296, 372, 374, 380, 380, 381, 403, 420, 420, 430);
  put(4510, 231, 232, 233, 255, 264, 263, 283, 311, 310, 333); put(1036, 245, 246, 258, 261, 274, 292, 296, 322, 340);
  put(38, 234, 235, 236, 237, 238, 239, 240, 241, 241, 265, 267, 269, 271, 266, 268, 270, 272, 272, 312, 313, 314, 315, 316, 317, 318, 319, 319);
  put(14, 95, 96, 97, 98, 99, 100, 101, 102, 128, 129, 130, 131, 132, 133, 134, 135, 188, 189, 190, 191, 192, 193, 194, 195);
  put(1027, 105, 107, 122, 0, 127, 0, 161, 202, 213); put(4500, 93, 94, 116, 117, 125, 124, 163, 164, 186, 187);
  return m;
})();
// Raids à plusieurs boss dans la même mission : une seule image pour toute la zone
const PIC_ZONE = { 77: 112662, 75: 112661, 70: 112614, 66: 112586, 63: 112585, 69: 112593, 60: 112418, 48: 112418, 39: 112418, 56: 112546, 52: 112505, 47: 112466, 40: 112431, 35: 112400, 31: 112375,
  26: 112334, 22: 112286, 18: 112256, 8: 112162, 5: 112118 };
const picZone = (z) => PIC_ZONE[z?.id] || z?.encounters.map((e) => PIC_ENC[e.id]).filter(Boolean).at(-1);
const picEnc = (e) => picImg(PIC_ENC[e.id], "enc-pic");
// Liste des collections : les icônes du menu du jeu (ou d'un objet du jeu). Le jeu n'en a pas pour les coiffures : ciseaux dessinés dans le même style
const ICO_HAIR = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><defs><linearGradient id="r" x2="0" y2="1"><stop stop-color="#b8413f"/><stop offset="1" stop-color="#7d2024"/></linearGradient><linearGradient id="g" x2="0" y2="1"><stop stop-color="#fbeab0"/><stop offset="1" stop-color="#c39a4c"/></linearGradient></defs><rect width="40" height="40" fill="url(#r)"/><g fill="none" stroke="url(#g)" stroke-width="3"><circle cx="13" cy="29" r="4.6"/><circle cx="27" cy="29" r="4.6"/></g><path d="M15 25.5L25.5 6.5C28 10 27 13 25.500 15.500L18 27ZM25 25.500L14.500 6.500C12 10 13 13 14.500 15.500L22 27Z" fill="url(#g)"/><circle cx="20" cy="19" r="1.400" fill="#7d2024"/></svg>`);
const ICO_COLL = { mounts: 4001, minions: 4403, achievements: 6, relics: 30446, hairstyles: ICO_HAIR, facewear: 92, fashions: 58038, frames: 88, bardings: 58633, emotes: 9, orchestrions: 67, cards: 27661, spells: 78, beasts: 96, events: 26107, farms: 47 };
