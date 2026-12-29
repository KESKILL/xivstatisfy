// Installe ou met à jour l'appli directement depuis le code, sans passer par l'installateur :  node app-pc/installer.js "C:\chemin\XIVStatisfy"
// Une mise à jour ne touche ni à la clé FF Logs, ni aux données, ni au profil déjà installés.
const fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, ".."), DST = path.resolve(process.argv[2] || path.join(require("os").homedir(), "XIVStatisfy"));
const { ps, q, icone, compiler, APPLI } = require("./outils");
// La version anglaise (public/en) est refaite à partir de la française
if (fs.existsSync(path.join(SRC, "langue/construire-en.js"))) require("child_process").execFileSync(process.execPath, [path.join(SRC, "langue/construire-en.js")], { stdio: ["ignore", "ignore", "inherit"] });
fs.mkdirSync(DST, { recursive: true });
for (const f of APPLI) fs.copyFileSync(path.join(SRC, f), path.join(DST, f));
fs.cpSync(path.join(SRC, "public"), path.join(DST, "public"), { recursive: true, force: true });
for (const f of ["occult.txt", "config.json", "data", ".quetes-act.json"]) if (fs.existsSync(path.join(SRC, f)) && !fs.existsSync(path.join(DST, f))) fs.cpSync(path.join(SRC, f), path.join(DST, f), { recursive: true });
if (!fs.existsSync(path.join(DST, "node.exe"))) fs.copyFileSync(process.execPath, path.join(DST, "node.exe"));
const ico = path.join(DST, "icone.ico"), exe = path.join(DST, "XIVStatisfy.exe");
icone(ico); compiler("Lanceur.cs", exe, ico);
ps(`$l = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'XIVStatisfy.lnk')); $l.TargetPath = ${q(exe)}; $l.WorkingDirectory = ${q(DST)}; $l.IconLocation = ${q(exe + ",0")}; $l.Description = 'XIVStatisfy'; $l.Save()`);
console.log("Installé dans " + DST);
