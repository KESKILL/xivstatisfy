// Signe l'appli Android avec la clé gardée sur le PC (signature « v2 » d'Android) :
//   node android/signer.js entree.apk sortie.apk cle.pem certificat.pem     (mot de passe de la clé dans CLE_MOT_DE_PASSE)
// La clé ne va jamais sur GitHub : l'appli y est fabriquée, puis signée ici.
const fs = require("fs"), c = require("crypto");
const [entree, sortie, cle, certificat] = process.argv.slice(2);
const u32 = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; }, u64 = (n) => { const b = Buffer.alloc(8); b.writeBigUInt64LE(BigInt(n)); return b; };
const lp = (...l) => { const b = Buffer.concat(l); return Buffer.concat([u32(b.length), b]); }; // longueur, puis contenu
const apk = fs.readFileSync(entree);
let fin = apk.length - 22; while (fin >= 0 && apk.readUInt32LE(fin) !== 0x06054b50) fin--; if (fin < 0) throw new Error("Ce n'est pas un APK");
const dir = apk.readUInt32LE(fin + 16); let bout = dir;
if (apk.toString("latin1", dir - 16, dir) === "APK Sig Block 42") bout = dir - Number(apk.readBigUInt64LE(dir - 24)) - 8; // on retire la signature d'essai
const contenu = apk.subarray(0, bout), table = apk.subarray(dir, fin), eocd = Buffer.from(apk.subarray(fin)); eocd.writeUInt32LE(bout, 16);
// Empreinte : morceaux de 1 Mo, chacun marqué 0xa5, puis l'ensemble marqué 0x5a
const morceaux = []; for (const p of [contenu, table, eocd]) for (let i = 0; i < p.length; i += 1 << 20) { const m = p.subarray(i, i + (1 << 20)); morceaux.push(c.createHash("sha256").update(Buffer.concat([Buffer.from([0xa5]), u32(m.length)])).update(m).digest()); }
const empreinte = c.createHash("sha256").update(Buffer.concat([Buffer.from([0x5a]), u32(morceaux.length), ...morceaux])).digest();
const x = new c.X509Certificate(fs.readFileSync(certificat)), cert = x.raw, publique = x.publicKey.export({ type: "spki", format: "der" });
const ALGO = u32(0x0103); // RSA PKCS#1 v1.5 avec SHA-256
const signe = Buffer.concat([lp(lp(ALGO, lp(empreinte))), lp(lp(cert)), lp()]);
const signature = c.sign("sha256", signe, { key: fs.readFileSync(cle), passphrase: process.env.CLE_MOT_DE_PASSE });
if (!c.verify("sha256", signe, x.publicKey, signature)) throw new Error("La clé et le certificat ne vont pas ensemble");
const v2 = lp(lp(lp(signe), lp(lp(ALGO, lp(signature))), lp(publique)));
const paire = (id, v) => Buffer.concat([u64(v.length + 4), u32(id), v]);
let paires = paire(0x7109871a, v2); const reste = (4096 - ((8 + paires.length + 12 + 24) % 4096)) % 4096; paires = Buffer.concat([paires, paire(0x42726577, Buffer.alloc(reste))]);
const taille = paires.length + 24, bloc = Buffer.concat([u64(taille), paires, u64(taille), Buffer.from("APK Sig Block 42", "latin1")]);
const eocd2 = Buffer.from(eocd); eocd2.writeUInt32LE(bout + bloc.length, 16);
fs.writeFileSync(sortie, Buffer.concat([contenu, bloc, table, eocd2]));
console.log("Signé :", sortie, "- empreinte du certificat", c.createHash("sha256").update(cert).digest("hex"));
