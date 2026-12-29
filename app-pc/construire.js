// Fabrique, dans sortie/ : le dossier propre à mettre sur GitHub, et l'installateur Windows.   node app-pc/construire.js
// Liste blanche : seul ce qui est nommé ici part. Clés, données, photos, profils et journaux ne peuvent donc pas s'y glisser.
const fs = require("fs"), path = require("path");
const { ps, q, icone, compiler, APPLI } = require("./outils");
const SRC = path.join(__dirname, ".."), OUT = path.join(SRC, "sortie"), DEPOT = path.join(OUT, "xivstatisfy"), TMP = path.join(OUT, "contenu");
// La version anglaise (public/en) est refaite à partir de la française
if (fs.existsSync(path.join(SRC, "langue/construire-en.js"))) require("child_process").execFileSync(process.execPath, [path.join(SRC, "langue/construire-en.js")], { stdio: ["ignore", "ignore", "inherit"] });
const version = require("../package.json").version, num = version.split("-")[0], EXT = /\.(js|json|css|html|svg|webmanifest)$/;
const copie = (de, a, l) => { for (const f of l) { fs.mkdirSync(path.dirname(path.join(a, f)), { recursive: true }); fs.copyFileSync(path.join(de, f), path.join(a, f)); } };
const pages = (de, a) => fs.cpSync(path.join(de, "public"), path.join(a, "public"), { recursive: true, filter: (f) => { if (fs.statSync(f).isDirectory() || EXT.test(f)) return true; console.log("Laissé de côté :", f); return false; } });
// Le dossier du dépôt garde son .git d'une fois sur l'autre
if (fs.existsSync(DEPOT)) for (const f of fs.readdirSync(DEPOT)) if (f !== ".git") fs.rmSync(path.join(DEPOT, f), { recursive: true });
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
copie(SRC, DEPOT, [...APPLI, ".gitignore", "README.md", "CREDITS.md", "render.yaml", ...["Lanceur.cs", "Installateur.cs", "Desinstaller.cs", "outils.js", "installer.js", "construire.js", "LICENCE-node.txt"].map((f) => "app-pc/" + f)]);
pages(SRC, DEPOT);
for (const d of ["android", ".github"]) fs.cpSync(path.join(SRC, d), path.join(DEPOT, d), { recursive: true, filter: (f) => !/[\\/](build|\.gradle|libnode)$/.test(f) }); // appli Android, fabriquée par GitHub
fs.cpSync(path.join(SRC, "docs"), path.join(DEPOT, "docs"), { recursive: true }); // la page de présentation et ses images
// L'installateur est fait à partir du dépôt propre, jamais du dossier de travail
copie(DEPOT, TMP, [...APPLI, "CREDITS.md"]); pages(DEPOT, TMP); fs.copyFileSync(path.join(DEPOT, "app-pc/LICENCE-node.txt"), path.join(TMP, "LICENCE-node.txt")); fs.copyFileSync(process.execPath, path.join(TMP, "node.exe"));
const ico = path.join(TMP, "icone.ico"); icone(ico);
const ver = path.join(OUT, "version.cs"); fs.writeFileSync(ver, `[assembly: System.Reflection.AssemblyVersion("${num}.0")] [assembly: System.Reflection.AssemblyFileVersion("${num}.0")] [assembly: System.Reflection.AssemblyInformationalVersion("${version}")] [assembly: System.Reflection.AssemblyProduct("XIVStatisfy")] [assembly: System.Reflection.AssemblyTitle("XIVStatisfy")]`);
const dyn = ["/r:Microsoft.CSharp.dll", "/r:System.Core.dll", ver];
compiler("Lanceur.cs", path.join(TMP, "XIVStatisfy.exe"), ico, [ver]); compiler("Desinstaller.cs", path.join(TMP, "Desinstaller.exe"), ico, dyn);
const zip = path.join(OUT, "contenu.zip"), setup = path.join(OUT, "XIVStatisfy-Installation.exe"); fs.rmSync(zip, { force: true });
ps(`Add-Type -AssemblyName System.IO.Compression.FileSystem; [IO.Compression.ZipFile]::CreateFromDirectory(${q(TMP)}, ${q(zip)})`);
compiler("Installateur.cs", setup, ico, [...dyn, "/r:System.IO.Compression.dll", "/r:System.IO.Compression.FileSystem.dll", `/resource:${zip},contenu.zip`]);
fs.rmSync(TMP, { recursive: true }); fs.rmSync(zip); fs.rmSync(ver);
console.log(`Prêt : ${setup} (${Math.round(fs.statSync(setup).size / 1e6)} Mo)`);
