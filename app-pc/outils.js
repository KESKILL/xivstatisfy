// Morceaux communs : l'icône et la compilation des petits programmes Windows, avec le compilateur fourni par Windows
const path = require("path"), { execFileSync } = require("child_process");
const ps = (c) => execFileSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", c], { encoding: "utf8" });
const q = (s) => `'${s.replace(/'/g, "''")}'`;
const CSC = path.join(process.env.WINDIR || "C:\\Windows", "Microsoft.NET\\Framework64\\v4.0.30319\\csc.exe");
// L'icône : le même dessin que public/icon.svg
function icone(ico) {
ps(`Add-Type -AssemblyName System.Drawing
$sizes = 16,24,32,48,64,256; $imgs = @()
foreach ($n in $sizes) { $b = New-Object Drawing.Bitmap $n,$n; $g = [Drawing.Graphics]::FromImage($b); $g.SmoothingMode = 'AntiAlias'; $g.ScaleTransform($n/512, $n/512)
  $p = New-Object Drawing.Drawing2D.GraphicsPath; $p.AddArc(0,0,224,224,180,90); $p.AddArc(288,0,224,224,270,90); $p.AddArc(288,288,224,224,0,90); $p.AddArc(0,288,224,224,90,90); $p.CloseFigure()
  $dark = New-Object Drawing.SolidBrush ([Drawing.ColorTranslator]::FromHtml('#0f1420')); $gold = New-Object Drawing.SolidBrush ([Drawing.ColorTranslator]::FromHtml('#d9b25f')); $blue = New-Object Drawing.SolidBrush ([Drawing.ColorTranslator]::FromHtml('#7fc4ff'))
  $g.FillPath($dark, $p); $pts = [Drawing.PointF[]]@('256,70','300,220','442,256','300,292','256,442','212,292','70,256','212,220' | ForEach-Object { $c = $_ -split ','; New-Object Drawing.PointF ([single]$c[0]), ([single]$c[1]) })
  $g.FillPolygon($gold, $pts); $g.FillEllipse($dark,210,210,92,92); $g.FillEllipse($blue,232,232,48,48); $g.Dispose()
  $m = New-Object IO.MemoryStream; $b.Save($m, [Drawing.Imaging.ImageFormat]::Png); $imgs += ,$m.ToArray() }
$o = New-Object IO.MemoryStream; $w = New-Object IO.BinaryWriter $o; $w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]$sizes.Count); $off = 6 + 16*$sizes.Count
for ($i=0; $i -lt $sizes.Count; $i++) { $s = [byte]($sizes[$i] % 256); $w.Write($s); $w.Write($s); $w.Write([byte]0); $w.Write([byte]0); $w.Write([uint16]1); $w.Write([uint16]32); $w.Write([uint32]$imgs[$i].Length); $w.Write([uint32]$off); $off += $imgs[$i].Length }
foreach ($d in $imgs) { $w.Write([byte[]]$d) }; $w.Flush(); [IO.File]::WriteAllBytes(${q(ico)}, $o.ToArray())`);
}
const compiler = (src, exe, ico, plus = []) => execFileSync(CSC, ["/nologo", "/codepage:65001", "/target:winexe", "/optimize", `/win32icon:${ico}`, "/r:System.Windows.Forms.dll", "/r:System.Drawing.dll", "/r:System.Web.Extensions.dll", `/out:${exe}`, path.join(__dirname, src), ...plus], { stdio: ["ignore", "inherit", "inherit"] });
// Les fichiers de l'appli elle-même, sans clé, sans données et sans réglages
const APPLI = ["server.js", "niveau.js", "social.js", "serveur-langue.js", "jeu3d.js", "package.json", "update-strats.js"];
module.exports = { ps, q, icone, compiler, APPLI };
